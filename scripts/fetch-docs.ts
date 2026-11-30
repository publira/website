import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import { imageSize } from "image-size";

import { docsBranch, docsRepository, nextVersion } from "#lib/docs-path";
import {
  docsDirectory,
  docsImageExtensions,
  docsSnapshotPath,
} from "#lib/docs-snapshot";
import type {
  DocsImageSize,
  DocsSnapshot,
  DocsSnapshotEntry,
  DocsSnapshotVersion,
} from "#lib/docs-snapshot";

// Reads publira/publira's documentation from a partial clone into the
// snapshot that `lib/docs.ts` serves, so a build asks GitHub's API nothing.
// `git` over HTTPS does not count against the API's rate limit.

/** The locale a release is documented in when its tree has it. */
const sourceLocale = "en";

const repository = path.join(docsDirectory, "publira.git");

const releaseTag = /^v(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/u;

/** Fetches no blob until it is asked for by name. */
const blobFilter = "--filter=blob:none";

/** Runs `git`, with `input` on its standard input, and returns its output. */
const git = (args: readonly string[], input?: string) => {
  const { promise, reject, resolve } = Promise.withResolvers<Buffer>();

  // Whichever `git` the build image has.
  // oxlint-disable-next-line sonarjs/no-os-command-from-path
  const child = spawn("git", args, {
    // A blob that was not fetched is an error rather than a request apiece,
    // where `git` is 2.44 or later.
    env: { ...process.env, GIT_NO_LAZY_FETCH: "1" },
    // A command that reads no input gets none, so it can exit before a write.
    stdio: [input === undefined ? "ignore" : "pipe", "pipe", "pipe"],
  });

  const chunks: Buffer[] = [];
  const errors: Buffer[] = [];
  child.stdout?.on("data", (chunk: Buffer) => chunks.push(chunk));
  // Shown only on failure: `--batch-all-objects` warns of the partial clone.
  child.stderr?.on("data", (chunk: Buffer) => errors.push(chunk));
  child.on("error", reject);

  child.on("close", (code) => {
    if (code === 0) {
      resolve(Buffer.concat(chunks));
    } else {
      reject(
        new Error(
          `git ${args.join(" ")} exited with ${code}: ${Buffer.concat(errors).toString("utf-8")}`
        )
      );
    }
  });

  // A git that fails before reading closes the pipe; its exit code says why.
  child.stdin?.on("error", () => null);
  child.stdin?.end(input);

  return promise;
};

const gitText = async (args: readonly string[], input?: string) => {
  const output = await git(["-C", repository, ...args], input);

  return output.toString("utf-8");
};

/** Clones the commits and trees of the branch and the tags, without blobs. */
const updateRepository = async () => {
  if (!existsSync(repository)) {
    await git([
      "clone",
      "--bare",
      blobFilter,
      "--quiet",
      `https://github.com/${docsRepository}.git`,
      repository,
    ]);
  }

  await gitText([
    "fetch",
    blobFilter,
    "--prune",
    "--quiet",
    "origin",
    `+refs/heads/${docsBranch}:refs/heads/${docsBranch}`,
    "+refs/tags/v*:refs/tags/v*",
  ]);
};

/** The files under `docs/` at a commit. */
const listEntries = async (commit: string): Promise<DocsSnapshotEntry[]> => {
  const output = await gitText(["ls-tree", "-r", "-z", commit, "--", "docs/"]);

  return output.split("\0").flatMap((line) => {
    // `<mode> <type> <sha>\t<path>`
    const [info = "", entry = ""] = line.split("\t");
    const [, type, sha = ""] = info.split(" ");

    return type === "blob" ? [{ path: entry.slice("docs/".length), sha }] : [];
  });
};

const hasSourceLocale = (entries: readonly DocsSnapshotEntry[]) =>
  entries.some((entry) => entry.path.startsWith(`${sourceLocale}/`));

/** Orders version numbers highest first. */
const compareDescending = (a: readonly number[], b: readonly number[]) => {
  for (const [index, number] of a.entries()) {
    const other = b[index] ?? 0;

    if (number !== other) {
      return other - number;
    }
  }

  return 0;
};

/**
 * The releases, newest first: the highest `vX.Y.Z` tag of each `X.Y` whose
 * tree has the source locale's docs. A pre-release tag is not a release.
 */
const listReleases = async () => {
  const output = await gitText([
    "for-each-ref",
    // A lightweight tag has no peeled commit, and names it itself.
    "--format=%(refname:short) %(objectname) %(*objectname)",
    "refs/tags/v*",
  ]);

  const tags = output
    .split("\n")
    .flatMap((line) => {
      const [tag = "", object = "", peeled] = line.split(" ");

      return releaseTag.test(tag)
        ? [
            {
              commit: peeled || object,
              numbers: tag.slice(1).split(".").map(Number),
              tag,
            },
          ]
        : [];
    })
    .toSorted((a, b) => compareDescending(a.numbers, b.numbers));

  const minors = Map.groupBy(
    tags,
    ({ numbers }) => `v${numbers.slice(0, 2).join(".")}`
  );

  const releases: DocsSnapshotVersion[] = [];

  // A minor version is documented by its highest tag that has the docs.
  for (const [name, candidates] of minors) {
    for (const { commit, tag } of candidates) {
      // Sequential, since each finds the release by the first documented tag.
      // oxlint-disable-next-line no-await-in-loop
      const entries = await listEntries(commit);

      if (hasSourceLocale(entries)) {
        releases.push({ commit, entries, name, ref: tag });
        break;
      }
    }
  }

  return releases;
};

/** Each object's content, read in one `git cat-file --batch`. */
const readBlobs = async (shas: readonly string[]) => {
  const output = await git(
    ["-C", repository, "cat-file", "--batch"],
    shas.map((sha) => `${sha}\n`).join("")
  );

  const blobs = new Map<string, Buffer>();
  let offset = 0;

  // `<sha> <type> <size>\n<content>\n` per object.
  while (offset < output.length) {
    const end = output.indexOf("\n", offset);

    const [sha = "", type, size] = output
      .toString("utf-8", offset, end)
      .split(" ");

    if (type !== "blob") {
      throw new Error(`git cat-file found no blob ${sha}`);
    }

    const start = end + 1;
    blobs.set(sha, output.subarray(start, start + Number(size)));
    offset = start + Number(size) + 1;
  }

  return blobs;
};

/** Fetches the blobs the clone does not have yet, in one request. */
const fetchBlobs = async (shas: readonly string[]) => {
  // Listing what is there fetches nothing, whichever version of `git` runs.
  const present = await gitText([
    "cat-file",
    "--batch-all-objects",
    "--batch-check=%(objectname)",
  ]);

  const missing = new Set(shas).difference(new Set(present.split("\n")));

  if (missing.size === 0) {
    return;
  }

  await gitText(
    [
      "-c",
      "fetch.negotiationAlgorithm=noop",
      "fetch",
      blobFilter,
      "--no-tags",
      "--no-write-fetch-head",
      "--quiet",
      "--stdin",
      "origin",
    ],
    [...missing].map((sha) => `${sha}\n`).join("")
  );
};

const isImage = (entry: string) =>
  docsImageExtensions.has(path.posix.extname(entry).toLowerCase());

/** An image's intrinsic size, or `null` when its file cannot be parsed. */
const getImageSize = (blob: Buffer): DocsImageSize | null => {
  try {
    const { height, orientation = 1, width } = imageSize(blob);

    // EXIF orientations 5 to 8 turn the image a quarter, as browsers show it.
    return orientation >= 5
      ? { height: width, width: height }
      : { height, width };
  } catch {
    return null;
  }
};

const main = async () => {
  await mkdir(docsDirectory, { recursive: true });
  await updateRepository();

  const head = await gitText(["rev-parse", `refs/heads/${docsBranch}`]);
  const commit = head.trim();

  const versions = [
    {
      commit,
      entries: await listEntries(commit),
      name: nextVersion,
      ref: docsBranch,
    },
    ...(await listReleases()),
  ];

  const entries = versions.flatMap((version) => version.entries);

  const markdown = [
    ...new Set(
      entries.flatMap(({ path: entry, sha }) =>
        entry.endsWith(".md") ? [sha] : []
      )
    ),
  ];

  const images = [
    ...new Set(
      entries.flatMap(({ path: entry, sha }) => (isImage(entry) ? [sha] : []))
    ),
  ];

  await fetchBlobs([...markdown, ...images]);

  const [texts, imageBlobs] = await Promise.all([
    readBlobs(markdown),
    readBlobs(images),
  ]);

  const snapshot: DocsSnapshot = {
    imageSizes: Object.fromEntries(
      imageBlobs.entries().map(([sha, blob]) => [sha, getImageSize(blob)])
    ),
    texts: Object.fromEntries(
      texts.entries().map(([sha, blob]) => [sha, blob.toString("utf-8")])
    ),
    versions,
  };

  await writeFile(docsSnapshotPath, JSON.stringify(snapshot));

  console.log(
    `Read the docs of ${versions.map(({ name }) => name).join(", ")} from ${docsRepository}`
  );
};

await main();

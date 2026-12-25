import { docsBranch, nextVersion } from "#lib/docs-path";
import type {
  DocsSnapshotEntry,
  DocsSnapshotRelease,
  DocsSnapshotVersion,
} from "#lib/docs-snapshot";
import { fetchGitHub } from "#lib/github";
import { summarizeReleaseNotes } from "#lib/release-notes";

const releaseTag = /^v(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/u;

interface Release {
  readonly body?: string | null;
  readonly draft: boolean;
  readonly prerelease: boolean;
  readonly published_at: string | null;
  readonly tag_name: string;
}

const isPublished = (release: Release) =>
  !release.draft &&
  !release.prerelease &&
  Boolean(release.published_at) &&
  releaseTag.test(release.tag_name);

/**
 * Lists the stable Releases from GitHub, including older pages, each with what
 * its notes say at a glance. One listing serves the whole build: the versions
 * of the documentation and the list of releases both come from it.
 */
export const readPublishedReleases = async () => {
  const published = new Map<string, DocsSnapshotRelease>();
  let page = 1;
  let more: boolean;

  do {
    // The Link header tells us whether to ask for another page.
    // oxlint-disable-next-line no-await-in-loop, react-doctor/async-await-in-loop
    const response = await fetchGitHub(`releases?per_page=100&page=${page}`);

    if (!response.ok) {
      throw new Error(
        `GitHub responded to the Releases list with ${response.status}`
      );
    }

    // SAFETY: the shape GitHub documents for "List releases".
    // oxlint-disable-next-line no-await-in-loop
    const releases = (await response.json()) as readonly Release[];

    for (const release of releases) {
      if (isPublished(release)) {
        published.set(release.tag_name, {
          ...summarizeReleaseNotes(release.body),
          publishedAt: release.published_at ?? "",
          tag: release.tag_name,
        });
      }
    }

    more = response.headers.get("link")?.includes('; rel="next"') ?? false;
    page += 1;
  } while (more);

  return [...published.values()];
};

/** Lists stable Release tags from GitHub, including older pages. */
export const readPublishedTags = async () => {
  const releases = await readPublishedReleases();

  return new Set(releases.map(({ tag }) => tag));
};

interface ReleaseRef {
  readonly commit: string;
  readonly tag: string;
}

/** Orders numeric versions highest first. */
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
 * Picks the highest published patch with English docs for each minor, newest
 * first, up to `limit` minors.
 */
export const selectDocsReleases = async (
  refs: readonly ReleaseRef[],
  published: ReadonlySet<string>,
  listEntries: (commit: string) => Promise<DocsSnapshotEntry[]>,
  limit = Number.POSITIVE_INFINITY
) => {
  const tags = refs
    .values()
    .filter(({ tag }) => published.has(tag))
    .map((ref) => ({
      ...ref,
      numbers: ref.tag.slice(1).split(".").map(Number),
    }))
    .toArray()
    .toSorted((a, b) => compareDescending(a.numbers, b.numbers));

  const minors = Map.groupBy(
    tags,
    ({ numbers }) => `v${numbers.slice(0, 2).join(".")}`
  );

  const releases: DocsSnapshotVersion[] = [];

  for (const [name, candidates] of minors) {
    if (releases.length >= limit) {
      break;
    }

    for (const { commit, tag } of candidates) {
      // Sequential, since each finds the release by the first documented tag.
      // oxlint-disable-next-line no-await-in-loop
      const entries = await listEntries(commit);

      if (entries.some((entry) => entry.path.startsWith("en/"))) {
        releases.push({ commit, entries, name, ref: tag });
        break;
      }
    }
  }

  return releases;
};

/** How many release series a preview build reads by default. */
const previewReleaseLimit = 2;

/**
 * Whether a build reads only the newest releases: a Vercel preview, unless
 * `DOCS_ALL_VERSIONS` asks for every version.
 */
export const isDocsScopeLimited = (
  env: Readonly<Record<string, string | undefined>>
) => env.VERCEL_ENV === "preview" && env.DOCS_ALL_VERSIONS !== "true";

interface DocsVersionSources {
  /** The commit `next` is read from. */
  readonly head: string;
  /** Whether to leave out `next` and all but the newest releases. */
  readonly limited: boolean;
  readonly listEntries: (commit: string) => Promise<DocsSnapshotEntry[]>;
  readonly published: ReadonlySet<string>;
  readonly refs: readonly ReleaseRef[];
}

/**
 * The versions a build serves: `next`, then the releases, newest first. A
 * limited build has `next` only while no release is documented.
 */
export const selectDocsVersions = async ({
  head,
  limited,
  listEntries,
  published,
  refs,
}: DocsVersionSources): Promise<DocsSnapshotVersion[]> => {
  const releases = await selectDocsReleases(
    refs,
    published,
    listEntries,
    limited ? previewReleaseLimit : undefined
  );

  if (limited && releases.length > 0) {
    return releases;
  }

  const next = {
    commit: head,
    entries: await listEntries(head),
    name: nextVersion,
    ref: docsBranch,
  };

  return [next, ...releases];
};

/** A Release event can change the stable docs it contributed to the snapshot. */
export const releaseChangesDocs = (
  action: string | undefined,
  release: Release
) => {
  switch (action) {
    case "published":
    case "released": {
      return isPublished(release);
    }

    case "deleted":
    case "unpublished": {
      return !release.prerelease && releaseTag.test(release.tag_name);
    }

    case "prereleased": {
      return releaseTag.test(release.tag_name);
    }

    case "edited": {
      // The tag name or prerelease flag may have changed. The event describes
      // the new state, so reconcile any edit to a non-draft Release.
      return !release.draft;
    }

    default: {
      return false;
    }
  }
};

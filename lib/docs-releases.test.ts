import { afterEach, describe, expect, it, vi } from "vitest";

import {
  isDocsScopeLimited,
  readPublishedTags,
  releaseChangesDocs,
  selectDocsReleases,
  selectDocsVersions,
} from "#lib/docs-releases";

const publishedRelease = (tag: string) => ({
  draft: false,
  prerelease: false,
  published_at: "2026-12-01T00:00:00Z",
  tag_name: tag,
});

const gitRefs = [
  "v1.9.0",
  "v1.10.2",
  "v1.10.1",
  "v2.0.0",
  "v3.0.0",
  "v4.0.0",
  "v5.0.0-rc.1",
].map((tag) => ({ commit: tag, tag }));

const listEntries = (commit: string) =>
  Promise.resolve([{ path: "en/index.md", sha: commit }]);

const currentRefs = async () => {
  const versions = await selectDocsReleases(
    gitRefs,
    await readPublishedTags(),
    listEntries
  );

  return versions.map(({ ref }) => ref);
};

describe("published docs releases", () => {
  const releasesUrl =
    "https://api.github.com/repos/publira/publira/releases?per_page=100";

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("stable docs advance only when the Git tag has a published stable Release", async () => {
    const stable = [
      publishedRelease("v1.9.0"),
      publishedRelease("v1.10.1"),
      publishedRelease("v1.10.2"),
    ];

    const ineligible = [
      { ...publishedRelease("v3.0.0"), draft: true },
      { ...publishedRelease("v4.0.0"), prerelease: true },
      publishedRelease("v5.0.0-rc.1"),
    ];

    vi.spyOn(globalThis, "fetch")
      .mockRejectedValue(new Error("Unexpected Releases API request"))
      .mockResolvedValueOnce(Response.json([...stable, ...ineligible]))
      .mockResolvedValueOnce(
        Response.json([
          ...stable,
          ...ineligible,
          { ...publishedRelease("v2.0.0"), published_at: null },
        ])
      )
      .mockResolvedValueOnce(
        Response.json([...stable, ...ineligible, publishedRelease("v2.0.0")])
      )
      .mockResolvedValueOnce(Response.json([...stable, ...ineligible]));

    await expect(currentRefs(), "tag pushed").resolves.toStrictEqual([
      "v1.10.2",
      "v1.9.0",
    ]);
    await expect(currentRefs(), "publication failed").resolves.toStrictEqual([
      "v1.10.2",
      "v1.9.0",
    ]);
    await expect(currentRefs(), "release published").resolves.toStrictEqual([
      "v2.0.0",
      "v1.10.2",
      "v1.9.0",
    ]);
    await expect(currentRefs(), "release removed").resolves.toStrictEqual([
      "v1.10.2",
      "v1.9.0",
    ]);
  });

  it("the most recent published patch with English docs wins even across response pages", async () => {
    const fetch = vi
      .spyOn(globalThis, "fetch")
      .mockRejectedValue(new Error("Unexpected Releases API request"))
      .mockResolvedValueOnce(
        Response.json(
          [publishedRelease("v1.10.2"), publishedRelease("v1.10.3")],
          {
            headers: {
              link: `<${releasesUrl}&page=2>; rel="next"`,
            },
          }
        )
      )
      .mockResolvedValueOnce(Response.json([publishedRelease("v1.10.1")]));

    const releases = await selectDocsReleases(
      [...gitRefs, { commit: "no-english-docs", tag: "v1.10.3" }],
      await readPublishedTags(),
      (commit) =>
        commit === "no-english-docs"
          ? Promise.resolve([{ path: "ja/index.md", sha: commit }])
          : listEntries(commit)
    );

    expect(fetch).toHaveBeenCalledTimes(2);
    expect(releases.map(({ name, ref }) => [name, ref])).toStrictEqual([
      ["v1.10", "v1.10.2"],
    ]);
  });

  it("a failed Releases API request aborts snapshot selection", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(null, { status: 503 })
    );

    await expect(readPublishedTags()).rejects.toThrow(
      /Releases list with 503/u
    );
  });

  it("deduplicates published tags across pages and stops at the last page", async () => {
    const release = publishedRelease("v1.10.2");

    const fetch = vi
      .spyOn(globalThis, "fetch")
      .mockRejectedValue(new Error("Unexpected Releases API request"))
      .mockResolvedValueOnce(
        Response.json([release], {
          headers: { link: `<${releasesUrl}&page=2>; rel="next"` },
        })
      )
      .mockResolvedValueOnce(
        Response.json([release, publishedRelease("v1.9.0")], {
          headers: { link: `<${releasesUrl}&page=1>; rel="prev"` },
        })
      );

    await expect(readPublishedTags()).resolves.toStrictEqual(
      new Set(["v1.10.2", "v1.9.0"])
    );
    expect(fetch.mock.calls.map(([url]) => url)).toStrictEqual([
      `${releasesUrl}&page=1`,
      `${releasesUrl}&page=2`,
    ]);
  });

  it("discards partial results when a later Releases API page fails", async () => {
    vi.spyOn(globalThis, "fetch")
      .mockRejectedValue(new Error("Unexpected Releases API request"))
      .mockResolvedValueOnce(
        Response.json([publishedRelease("v1.10.2")], {
          headers: { link: `<${releasesUrl}&page=2>; rel="next"` },
        })
      )
      .mockResolvedValueOnce(new Response(null, { status: 503 }));

    await expect(readPublishedTags()).rejects.toThrow(
      /Releases list with 503/u
    );
  });
});

describe(isDocsScopeLimited, () => {
  it.each([
    ["a preview", { VERCEL_ENV: "preview" }, true],
    [
      "a preview with every version",
      { DOCS_ALL_VERSIONS: "true", VERCEL_ENV: "preview" },
      false,
    ],
    [
      "a preview with the override off",
      { DOCS_ALL_VERSIONS: "false", VERCEL_ENV: "preview" },
      true,
    ],
    ["production", { VERCEL_ENV: "production" }, false],
    ["Vercel development", { VERCEL_ENV: "development" }, false],
    ["a local build", {}, false],
  ])("%s", (_build, env, expected) => {
    expect(isDocsScopeLimited(env)).toBe(expected);
  });
});

const selectVersions = async (
  limited: boolean,
  published: readonly string[],
  undocumented: readonly string[] = []
) => {
  const listed: string[] = [];

  const versions = await selectDocsVersions({
    limited,
    head: "head",
    listEntries: (commit) => {
      listed.push(commit);

      return Promise.resolve([
        {
          path: undocumented.includes(commit) ? "ja/index.md" : "en/index.md",
          sha: commit,
        },
      ]);
    },
    published: new Set(published),
    refs: gitRefs,
  });

  return { listed, versions: versions.map(({ name, ref }) => [name, ref]) };
};

describe(selectDocsVersions, () => {
  const stable = ["v1.9.0", "v1.10.1", "v1.10.2", "v2.0.0"];

  it("limits a preview to the newest patch of the two newest series", async () => {
    await expect(selectVersions(true, stable)).resolves.toStrictEqual({
      // Neither `next` nor the older series is read at all.
      listed: ["v2.0.0", "v1.10.2"],
      versions: [
        ["v2.0", "v2.0.0"],
        ["v1.10", "v1.10.2"],
      ],
    });
  });

  it("orders series numerically and counts patches of one series once", async () => {
    const { versions } = await selectVersions(true, [
      "v1.9.0",
      "v1.10.1",
      "v1.10.2",
    ]);

    expect(versions).toStrictEqual([
      ["v1.10", "v1.10.2"],
      ["v1.9", "v1.9.0"],
    ]);
  });

  it("skips undocumented patches and series without using up the limit", async () => {
    const { versions } = await selectVersions(true, stable, [
      "v2.0.0",
      "v1.10.2",
    ]);

    expect(versions).toStrictEqual([
      ["v1.10", "v1.10.1"],
      ["v1.9", "v1.9.0"],
    ]);
  });

  it("serves the only documented release without next", async () => {
    const { versions } = await selectVersions(true, ["v1.9.0"]);

    expect(versions).toStrictEqual([["v1.9", "v1.9.0"]]);
  });

  it("falls back to next when no release is documented", async () => {
    const { versions } = await selectVersions(true, ["v2.0.0"], ["v2.0.0"]);

    expect(versions).toStrictEqual([["next", "main"]]);
  });

  it("keeps next and every documented series in a full build", async () => {
    const { versions } = await selectVersions(false, stable);

    expect(versions).toStrictEqual([
      ["next", "main"],
      ["v2.0", "v2.0.0"],
      ["v1.10", "v1.10.2"],
      ["v1.9", "v1.9.0"],
    ]);
  });
});

describe("release webhooks", () => {
  const stable = publishedRelease("v2.0.0");
  const draft = { ...stable, draft: true, published_at: null };
  const prerelease = { ...stable, prerelease: true };
  const releaseCandidate = publishedRelease("v2.0.0-rc.1");

  it.each([
    ["published", "stable release", stable, true],
    ["released", "stable release", stable, true],
    ["published", "draft release", draft, false],
    ["published", "prerelease", prerelease, false],
    ["published", "release candidate", releaseCandidate, false],
    ["created", "draft release", draft, false],
    ["unpublished", "draft release", draft, true],
    ["deleted", "stable release", stable, true],
    ["deleted", "prerelease", prerelease, false],
    ["prereleased", "prerelease", prerelease, true],
    ["edited", "release candidate", releaseCandidate, true],
    ["edited", "draft release", draft, false],
  ] as const)(
    "%s for a %s evaluates stable docs eligibility",
    (action, _kind, release, expected) => {
      expect(releaseChangesDocs(action, release)).toStrictEqual(expected);
    }
  );
});

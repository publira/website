import { afterEach, describe, expect, it, vi } from "vitest";

import { provideDocsSnapshot } from "#lib/docs";
import { readPublishedReleases } from "#lib/docs-releases";
import { getReleaseSeries, releasesUrl } from "#lib/releases";
import { createDocsSnapshot, page } from "#lib/testing/docs-snapshot";
import type { SnapshotFixtureVersion } from "#lib/testing/docs-snapshot";

const upgrading = "en/2-deployments/8-upgrading.md";

const versions: readonly SnapshotFixtureVersion[] = [
  { files: { [upgrading]: page("Upgrading") }, name: "next", ref: "main" },
  { files: { [upgrading]: page("Upgrading") }, name: "v1.2", ref: "v1.2.3" },
  { files: { "en/index.md": page("Docs") }, name: "v1.1", ref: "v1.1.0" },
];

const release = (tag: string, body: string | null = null) => ({
  draft: false,
  html_url: `https://github.com/publira/publira/releases/tag/${tag}`,
  prerelease: false,
  published_at: "2026-12-01T09:30:00Z",
  tag_name: tag,
  body,
});

const notes =
  "## Upgrade notes\n\n### feat(server): require a key (#7)\n\nSet it.\n\n## What's Changed\n* feat(server): require a key by @someone in https://github.com/publira/publira/pull/7\n";

/** The series a build serves after GitHub answers the listing with `pages`. */
const readSeries = async (...pages: readonly (readonly object[])[]) => {
  const fetch = vi.spyOn(globalThis, "fetch");

  for (const [index, releases] of pages.entries()) {
    const more = index < pages.length - 1;

    fetch.mockResolvedValueOnce(
      Response.json(releases, {
        headers: more
          ? { link: '<https://api.github.com/next>; rel="next"' }
          : undefined,
      })
    );
  }

  provideDocsSnapshot(
    createDocsSnapshot(versions, { releases: await readPublishedReleases() })
  );

  return getReleaseSeries();
};

describe(getReleaseSeries, () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("lists every patch of a minor, newest first, across the pages of the listing", async () => {
    const series = await readSeries(
      [release("v1.2.1"), release("v1.2.10", notes), release("v1.1.0")],
      [release("v1.2.3"), release("v1.2.2")]
    );

    expect(
      series?.map(({ name, releases }) => [
        name,
        releases.map(({ tag }) => tag),
      ])
    ).toStrictEqual([
      ["v1.2", ["v1.2.10", "v1.2.3", "v1.2.2", "v1.2.1"]],
      ["v1.1", ["v1.1.0"]],
    ]);

    expect(series?.[0]?.releases[0]).toStrictEqual({
      advisories: [],
      changes: 1,
      href: `${releasesUrl}/tag/v1.2.10`,
      publishedAt: "2026-12-01T09:30:00Z",
      tag: "v1.2.10",
      upgradeNotes: ["feat(server): require a key"],
    });
  });

  it("names the patch a series' documentation describes, and whether it has the upgrade guide", async () => {
    const series = await readSeries([
      release("v1.2.4"),
      release("v1.2.3"),
      release("v1.1.0"),
    ]);

    expect(series?.map(({ docs, name }) => [name, docs])).toStrictEqual([
      ["v1.2", { ref: "v1.2.3", upgrading: true }],
      ["v1.1", { ref: "v1.1.0", upgrading: false }],
    ]);
  });

  it("keeps an older release the site has no documentation for", async () => {
    const series = await readSeries([release("v1.2.3"), release("v0.9.1")]);

    expect(series?.at(-1)).toMatchObject({
      docs: null,
      name: "v0.9",
      releases: [{ tag: "v0.9.1" }],
    });
  });

  it("leaves out drafts, prereleases, and tags that are not releases", async () => {
    const series = await readSeries([
      { ...release("v2.0.0"), draft: true },
      { ...release("v1.3.0"), prerelease: true },
      { ...release("v1.3.0-rc.1") },
      { ...release("v1.2.9"), published_at: null },
      release("nightly"),
      release("v1.2.3"),
    ]);

    expect(
      series?.flatMap(({ releases }) => releases.map(({ tag }) => tag))
    ).toStrictEqual(["v1.2.3"]);
  });

  it("lists a release whose notes are missing without a summary", async () => {
    const series = await readSeries([release("v1.2.3", null)]);

    expect(series?.[0]?.releases[0]).toMatchObject({
      advisories: [],
      changes: null,
      href: `${releasesUrl}/tag/v1.2.3`,
      upgradeNotes: null,
    });
  });

  it("has no list when the build read none, so the page points at GitHub", () => {
    provideDocsSnapshot(createDocsSnapshot(versions));

    expect(getReleaseSeries()).toBeNull();

    provideDocsSnapshot(createDocsSnapshot(versions, { releases: [] }));

    expect(getReleaseSeries()).toBeNull();
  });

  it("fails the listing rather than serving half of it", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response("unavailable", { status: 503 })
    );

    await expect(readPublishedReleases()).rejects.toThrow(
      "GitHub responded to the Releases list with 503"
    );
  });
});

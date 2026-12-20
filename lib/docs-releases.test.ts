import assert from "node:assert/strict";
// The package runs its tests with Node’s built-in runner.
// oxlint-disable-next-line vitest/no-import-node-test
import test from "node:test";

import {
  readPublishedTags,
  releaseChangesDocs,
  selectDocsReleases,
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

test("stable docs advance only when the Git tag has a published stable Release", async (context) => {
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

  const snapshots = [
    [...stable, ...ineligible],
    [
      ...stable,
      ...ineligible,
      { ...publishedRelease("v2.0.0"), published_at: null },
    ],
    [...stable, ...ineligible, publishedRelease("v2.0.0")],
    [...stable, ...ineligible],
  ].values();

  context.mock.method(globalThis, "fetch", () =>
    Promise.resolve(Response.json(snapshots.next().value))
  );

  assert.deepEqual(await currentRefs(), ["v1.10.2", "v1.9.0"], "tag pushed");
  assert.deepEqual(
    await currentRefs(),
    ["v1.10.2", "v1.9.0"],
    "publication failed"
  );
  assert.deepEqual(
    await currentRefs(),
    ["v2.0.0", "v1.10.2", "v1.9.0"],
    "release published"
  );
  assert.deepEqual(
    await currentRefs(),
    ["v1.10.2", "v1.9.0"],
    "release removed"
  );
});

test("the most recent published patch with English docs wins even across response pages", async (context) => {
  const pages = [
    Response.json([publishedRelease("v1.10.2"), publishedRelease("v1.10.3")], {
      headers: {
        link: '<https://api.github.com/repos/publira/publira/releases?per_page=100&page=2>; rel="next"',
      },
    }),
    Response.json([publishedRelease("v1.10.1")]),
  ].values();

  const fetch = context.mock.method(globalThis, "fetch", () =>
    Promise.resolve(pages.next().value)
  );

  const releases = await selectDocsReleases(
    [...gitRefs, { commit: "no-english-docs", tag: "v1.10.3" }],
    await readPublishedTags(),
    (commit) =>
      commit === "no-english-docs"
        ? Promise.resolve([{ path: "ja/index.md", sha: commit }])
        : listEntries(commit)
  );

  assert.equal(fetch.mock.callCount(), 2);
  assert.deepEqual(
    releases.map(({ name, ref }) => [name, ref]),
    [["v1.10", "v1.10.2"]]
  );
});

test("a failed Releases API request aborts snapshot selection", async (context) => {
  context.mock.method(globalThis, "fetch", () =>
    Promise.resolve(new Response(null, { status: 503 }))
  );

  await assert.rejects(readPublishedTags(), /Releases list with 503/u);
});

test("Release webhooks reconcile publication, removal, and changes in eligibility", () => {
  const stable = publishedRelease("v2.0.0");
  const draft = { ...stable, draft: true, published_at: null };
  const prerelease = { ...stable, prerelease: true };
  const releaseCandidate = publishedRelease("v2.0.0-rc.1");

  assert.equal(releaseChangesDocs("published", stable), true);
  assert.equal(releaseChangesDocs("released", stable), true);
  assert.equal(releaseChangesDocs("published", draft), false);
  assert.equal(releaseChangesDocs("published", prerelease), false);
  assert.equal(releaseChangesDocs("published", releaseCandidate), false);
  assert.equal(releaseChangesDocs("created", draft), false);
  assert.equal(releaseChangesDocs("unpublished", draft), true);
  assert.equal(releaseChangesDocs("deleted", stable), true);
  assert.equal(releaseChangesDocs("deleted", prerelease), false);
  assert.equal(releaseChangesDocs("prereleased", prerelease), true);
  assert.equal(releaseChangesDocs("edited", releaseCandidate), true);
  assert.equal(releaseChangesDocs("edited", draft), false);
});

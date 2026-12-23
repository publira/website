import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { deployChangedDocs } from "#lib/docs-tree";

const hookUrl = "https://deploy.example/hook";

const treeUrl = "https://api.github.com/repos/publira/publira/git/trees/main";

/** GitHub's answer for `main`, with a file outside `docs/` beside it. */
const mainTree = (docs: string, readme = "readme") =>
  Response.json({
    tree: [
      { path: "README.md", sha: readme, type: "blob" },
      { path: "docs", sha: docs, type: "tree" },
    ],
  });

const mockFetch = (...responses: Response[]) => {
  const fetch = vi
    .spyOn(globalThis, "fetch")
    .mockRejectedValue(new Error("Unexpected request"));

  for (const response of responses) {
    fetch.mockResolvedValueOnce(response);
  }

  return () => fetch.mock.calls.map(([url]) => url);
};

describe(deployChangedDocs, () => {
  beforeEach(() => {
    vi.stubEnv("VERCEL_DEPLOY_HOOK_URL", hookUrl);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("requests one deployment when the docs tree changed", async () => {
    const requests = mockFetch(mainTree("changed"), new Response());

    await expect(deployChangedDocs("deployed")).resolves.toBeTruthy();
    expect(requests()).toStrictEqual([treeUrl, hookUrl]);
  });

  it("requests nothing when only files outside docs/ changed", async () => {
    const requests = mockFetch(mainTree("deployed", "changed"));

    await expect(deployChangedDocs("deployed")).resolves.toBeFalsy();
    expect(requests()).toStrictEqual([treeUrl]);
  });

  it("requests nothing once another deployment included the change", async () => {
    const requests = mockFetch(mainTree("changed"));

    await expect(deployChangedDocs("changed")).resolves.toBeFalsy();
    expect(requests()).toStrictEqual([treeUrl]);
  });

  it("retries at the next check after GitHub fails", async () => {
    const requests = mockFetch(
      new Response(null, { status: 503 }),
      mainTree("changed"),
      new Response()
    );

    await expect(deployChangedDocs("deployed")).rejects.toThrow(
      /main tree with 503/u
    );
    expect(requests()).toStrictEqual([treeUrl]);

    await expect(deployChangedDocs("deployed")).resolves.toBeTruthy();
  });

  it("retries at the next check after the Deploy Hook fails", async () => {
    mockFetch(
      mainTree("changed"),
      new Response(null, { status: 500 }),
      mainTree("changed"),
      new Response()
    );

    await expect(deployChangedDocs("deployed")).rejects.toThrow(
      /Deploy Hook responded with 500/u
    );

    await expect(deployChangedDocs("deployed")).resolves.toBeTruthy();
  });

  it("fails rather than deploying when main has no docs directory", async () => {
    const requests = mockFetch(Response.json({ tree: [] }));

    await expect(deployChangedDocs("deployed")).rejects.toThrow(
      /no docs\/ directory/u
    );
    expect(requests()).toStrictEqual([treeUrl]);
  });
});

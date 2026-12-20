import { describe, expect, it } from "vitest";

import { getMenuVersions, resolveDocsUrl } from "#lib/docs";
import type { DocsTrees } from "#lib/docs";

const version = { name: "v1.10", ref: "v1.10.2" };
const sourcePath = "01-guide/02-install.md";

const imageUrl =
  "https://raw.githubusercontent.com/publira/publira/commit/docs/en/01-guide/setup.svg";

const trees = [
  { images: [], locale: "ja", pages: [] },
  {
    images: [
      { path: "01-guide/setup.svg", sha: "image", size: null, url: imageUrl },
    ],
    locale: "en",
    pages: [
      {
        description: "Configure the deployment",
        order: [1, 3],
        path: "01-guide/03-config.md",
        published: "2026-12-01",
        redirectFrom: [],
        sha: "page",
        slug: ["guide", "config"],
        title: "Configuration",
      },
    ],
  },
] satisfies DocsTrees;

describe(resolveDocsUrl, () => {
  it.each([
    [
      "./03-config.md?tab=local#ports",
      "/ja/docs/v1.10/guide/config?tab=local#ports",
    ],
    ["setup.svg#overview", `${imageUrl}#overview`],
    [
      "https://github.com/publira/publira/tree/main/docs/en",
      "https://github.com/publira/publira/tree/v1.10.2/docs/en",
    ],
    ["missing.md#ports", "missing.md#ports"],
  ])("resolves %s to %s", (href, expected) => {
    expect(resolveDocsUrl("ja", trees, version, sourcePath, href)).toBe(
      expected
    );
  });
});

describe(getMenuVersions, () => {
  it("keeps the selected older version alongside the default choices", () => {
    const versions = [
      "next",
      "v2.3",
      "v2.2",
      "v2.1",
      "v1.9",
      "v1.8",
      "v1.7",
    ].map((name) => ({ name }));

    expect(
      getMenuVersions(versions, "v1.8").map(({ name }) => name)
    ).toStrictEqual(["next", "v2.3", "v2.2", "v1.9", "v1.8"]);
  });
});

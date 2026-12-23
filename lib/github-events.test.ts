import { describe, expect, it } from "vitest";

import { appManifestSchemaCacheTag } from "#lib/app-manifest-schema";
import { getPushTags } from "#lib/github-events";

const schema = "mobile/config/app.schema.v1.json";
const repository = { full_name: "publira/publira" };

describe(getPushTags, () => {
  it.each(["added", "modified", "removed"])(
    "revalidates the schemas when one is %s, with or without the docs",
    (change) => {
      expect(
        getPushTags({
          commits: [{ [change]: ["docs/en/index.md", schema] }],
          ref: "refs/heads/main",
          repository,
        })
      ).toStrictEqual([appManifestSchemaCacheTag]);
    }
  );

  it.each([
    ["other files", ["docs/en/index.md"], "refs/heads/main"],
    ["another branch", [schema], "refs/heads/feature"],
  ])("revalidates nothing for %s", (_case, modified, ref) => {
    expect(
      getPushTags({ commits: [{ modified }], ref, repository })
    ).toStrictEqual([]);
  });
});

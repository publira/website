import { bindMessages } from "@publira/intl";
import { afterEach, describe, expect, it, vi } from "vitest";

import { loadMessages } from "#i18n/messages";
import { routing } from "#i18n/routing";
import { readPublishedTags, selectDocsReleases } from "#lib/docs-releases";
import { getReleaseStage } from "#lib/release-stage";

describe("release stage", () => {
  it.each([
    [null, "unknown"],
    ["", "unknown"],
    ["main", "unknown"],
    ["1.0", "unknown"],
    ["1.0.0-rc.1", "unknown"],
    ["v1.0.0", "unknown"],
    ["0.1.0", "pre"],
    ["0.10.0", "pre"],
    ["0.99.12", "pre"],
    ["1.0.0", "stable"],
    ["1.4.2", "stable"],
    ["12.0.3", "stable"],
  ] as const)("reads %j as %s", (release, stage) => {
    expect(getReleaseStage(release)).toBe(stage);
  });
});

const release = (tag: string, prerelease = false) => ({
  draft: false,
  published_at: "2026-12-01T00:00:00Z",
  tag_name: tag,
  prerelease,
});

// The rich body is read as text here: its tags only wrap links.
const strip = (message: string) => message.replaceAll(/\{\/?#?\w+\}/gu, "");

/** The stage of the newest of `tags` that `published` makes a release. */
const getStage = async (
  tags: readonly string[],
  published: readonly ReturnType<typeof release>[]
) => {
  vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(Response.json(published));

  const [newest] = await selectDocsReleases(
    tags.map((tag) => ({ commit: tag, tag })),
    await readPublishedTags(),
    (commit) => Promise.resolve([{ path: "en/index.md", sha: commit }])
  );

  return getReleaseStage(newest?.ref.slice(1) ?? null);
};

describe("release stage from published releases", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("stays before 1.0 while 1.0.0 is only a release candidate or a tag", async () => {
    const tags = ["v0.9.3", "v0.10.0", "v1.0.0-rc.1", "v1.0.0"];

    await expect(
      getStage(tags, [
        release("v0.9.3"),
        release("v0.10.0"),
        release("v1.0.0-rc.1", true),
      ])
    ).resolves.toBe("pre");
  });

  it("turns stable once 1.0.0 is published as a stable release", async () => {
    await expect(
      getStage(
        ["v0.10.0", "v1.0.0-rc.1", "v1.0.0"],
        [release("v0.10.0"), release("v1.0.0-rc.1", true), release("v1.0.0")]
      )
    ).resolves.toBe("stable");
  });

  it("claims nothing when no stable release is published", async () => {
    await expect(
      getStage(["v1.0.0-rc.1"], [release("v1.0.0-rc.1", true)])
    ).resolves.toBe("unknown");
  });
});

describe.each(routing.locales)("release stage copy in %s", (locale) => {
  const read = async () => bindMessages(await loadMessages(locale), locale);

  it("names the release and keeps the warning before 1.0", async () => {
    const t = await read();

    const body = strip(
      t("hero.status.body", { stage: "pre", version: "0.10.0" })
    );

    expect(body).toContain("v0.10.0");

    expect(t("hero.status.title", { stage: "pre" })).not.toBe(
      t("hero.status.title", { stage: "stable" })
    );

    expect(t("header.tagline", { stage: "pre" })).not.toBe(
      t("header.tagline", { stage: "stable" })
    );
  });

  it("names the release without a pre-1.0 claim from 1.0.0 on", async () => {
    const t = await read();

    const pre = strip(
      t("hero.status.body", { stage: "pre", version: "1.4.2" })
    );

    const stable = strip(
      t("hero.status.body", { stage: "stable", version: "1.4.2" })
    );

    expect(stable).toContain("v1.4.2");
    expect(stable).not.toBe(pre);
    expect(stable).not.toMatch(/0\.x|1\.0/u);

    expect(t("header.tagline", { stage: "stable" })).toBe(
      t("header.tagline", { stage: "unknown" })
    );
  });

  it("names no version when the release is unknown", async () => {
    const t = await read();

    const body = strip(
      t("hero.status.body", { stage: "unknown", version: "" })
    );

    expect(body).not.toMatch(/\bv\d|\d\.\d/u);
    expect(body).not.toBe("");

    expect(t("hero.status.title", { stage: "unknown" })).not.toBe(
      t("hero.status.title", { stage: "pre" })
    );
  });
});

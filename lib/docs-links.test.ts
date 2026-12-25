import { existsSync, readFileSync } from "node:fs";

import { afterAll, describe, expect, it } from "vitest";

import { provideDocsSnapshot } from "#lib/docs";
import { resolveGuide, resolveGuides } from "#lib/docs-links";
import { docsSnapshotPath } from "#lib/docs-snapshot";
import type { DocsSnapshot } from "#lib/docs-snapshot";
import { guides } from "#lib/guides";
import { screenshotGuides } from "#lib/screenshot-guides";
import { createDocsSnapshot, page } from "#lib/testing/docs-snapshot";

const episodes = page(
  "Episodes",
  "## Creating an episode\n\nText.\n\n## Publishing an episode\n\n### Setting the time\n\nText."
);

const fixture = createDocsSnapshot([
  {
    files: {
      "en/1-console/1-catalog/2-episodes.md": episodes,
      "en/1-console/3-setup/2-branding.md": page("Branding"),
      "en/2-operations/5-object-storage.md": page("Object storage"),
      "en/2-operations/6-email.md": page("Email"),
    },
    name: "next",
    ref: "main",
  },
  {
    files: {
      "en/1-console/1-catalog/2-episodes.md": episodes,
      "en/1-console/3-setup/2-themes.md":
        "---\ntitle: Themes\ndescription: About themes.\npublished: 2026-12-01\nredirect_from:\n  - /console/setup/branding\n---\n",
      "en/1-console/6-reports-and-royalties.md": page(
        "Reports and royalties",
        "## Analytics\n\n### Revenue\n\n## Royalties\n\n### Closing a month\n"
      ),
      "en/2-operations/5-object-storage.md": page("Object storage"),
      "ja/1-console/1-catalog/2-episodes.md": page(
        "エピソード",
        "## エピソードを作成する\n\n本文。\n\n## エピソードを公開する\n\n### 日時を設定する\n\n本文。"
      ),
      // A translation whose outline differs from its source.
      "ja/1-console/6-reports-and-royalties.md": page(
        "レポートと印税",
        "## 印税\n\n### 月を締める\n"
      ),
    },
    name: "v1.2",
    ref: "v1.2.3",
  },
]);

provideDocsSnapshot(fixture);

describe(resolveGuide, () => {
  it("links a heading of the newest release without a version", async () => {
    await expect(
      resolveGuide("en", guides.schedulingEpisode)
    ).resolves.toStrictEqual({
      href: "/docs/console/catalog/episodes#setting-the-time",
      language: "en",
      section: "Setting the time",
      title: "Episodes",
    });
  });

  it("follows a translation to the heading it words in its own language", async () => {
    await expect(
      resolveGuide("ja", guides.schedulingEpisode)
    ).resolves.toStrictEqual({
      href: `/docs/console/catalog/episodes#${encodeURIComponent("日時を設定する")}`,
      language: "ja",
      section: "日時を設定する",
      title: "エピソード",
    });
  });

  it("falls back to the English article where a locale has no translation", async () => {
    await expect(
      resolveGuide("ko", guides.schedulingEpisode)
    ).resolves.toMatchObject({
      href: "/docs/console/catalog/episodes#setting-the-time",
      language: "en",
      title: "Episodes",
    });
  });

  it("links the page alone when a translation has another outline", async () => {
    await expect(
      resolveGuide("ja", guides.closingMonth)
    ).resolves.toStrictEqual({
      href: "/docs/console/reports-and-royalties",
      language: "ja",
      title: "レポートと印税",
    });
  });

  it("follows a page that was renamed", async () => {
    await expect(resolveGuide("en", guides.branding)).resolves.toStrictEqual({
      href: "/docs/console/setup/themes",
      language: "en",
      title: "Themes",
    });
  });

  it("omits a guide the newest release lacks, even when next has it", async () => {
    await expect(resolveGuide("en", guides.platformEmail)).resolves.toBeNull();

    const links = await resolveGuides("en", ["objectStorage", "platformEmail"]);

    expect([...links.keys()]).toStrictEqual(["objectStorage"]);
  });
});

describe("screenshot guides", () => {
  it("names each guide once for a screen", () => {
    for (const keys of Object.values(screenshotGuides)) {
      expect(new Set(keys).size).toBe(keys.length);
      expect(keys.length).toBeGreaterThan(0);
    }
  });
});

// The registry is checked against the documentation a build really read
// wherever that is present: after `node scripts/fetch-docs.ts`, which CI does
// not run.
describe.skipIf(!existsSync(docsSnapshotPath))(
  "guides in the fetched documentation",
  () => {
    afterAll(() => {
      provideDocsSnapshot(fixture);
    });

    it("has the page and the heading of every guide", async () => {
      // SAFETY: the fetch script writes this shape.
      const fetched = JSON.parse(
        readFileSync(docsSnapshotPath, "utf-8")
      ) as DocsSnapshot;

      provideDocsSnapshot(fetched);

      const missing = await Promise.all(
        Object.entries(guides).map(async ([key, guide]) => {
          const link = await resolveGuide("en", guide);
          const hasHeading = !guide.hash || link?.section !== undefined;

          return link && hasHeading ? [] : [key];
        })
      );

      expect(missing.flat()).toStrictEqual([]);
    });
  }
);

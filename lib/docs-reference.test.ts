import { existsSync, readFileSync } from "node:fs";

import { afterAll, describe, expect, it } from "vitest";

import { provideDocsSnapshot } from "#lib/docs";
import {
  getSourceUrl,
  referenceSections,
  referenceSourcePaths,
} from "#lib/docs-reference";
import { getReferenceIndex } from "#lib/docs-reference-links";
import type { ReferenceLink } from "#lib/docs-reference-links";
import { docsSnapshotPath } from "#lib/docs-snapshot";
import type { DocsSnapshot } from "#lib/docs-snapshot";
import { createDocsSnapshot, page } from "#lib/testing/docs-snapshot";

const integration = "4-console/10-api-keys-and-webhooks.md";
const releases = "2-deployments/10-releases.md";

const newest = {
  [`en/${integration}`]: page(
    "API keys and webhooks",
    "## API keys\n\n### Making a request\n\n## Events\n\n### The body"
  ),
  [`en/${releases}`]: page(
    "Releases",
    "## Installed apps and the public API\n\nA promise."
  ),
  [`ja/${integration}`]: page(
    "APIキーとWebhook",
    "## APIキー\n\n### リクエストの送信\n\n## イベント\n\n### 本文"
  ),
};

const fixture = createDocsSnapshot([
  {
    files: newest,
    name: "next",
    ref: "main",
    sources: [
      { path: "proto/publira/v1", type: "tree" },
      { path: "proto/publira/image/v1", type: "tree" },
      { path: "image-server/README.md", type: "blob" },
    ],
  },
  {
    files: newest,
    name: "v1.2",
    ref: "v1.2.3",
    sources: [{ path: "proto/publira/v1", type: "tree" }],
  },
  {
    // An older release: no page on integrations, and a page on releases that
    // says nothing of the public API yet.
    files: { [`en/${releases}`]: page("Releases", "## Patch releases") },
    name: "v1.1",
    ref: "v1.1.0",
    sources: [],
  },
  // A snapshot written before the paths were looked up.
  { files: newest, name: "v1.0", ref: "v1.0.0" },
]);

provideDocsSnapshot(fixture);

const find = async (
  version: string,
  segment: string,
  locale: "en" | "ja",
  key: ReferenceLink["key"]
) => {
  const sections = await getReferenceIndex(version, segment, locale);

  return sections
    ?.flatMap(({ groups }) => groups.flatMap(({ items }) => items))
    .find((item) => item.key === key);
};

describe(getReferenceIndex, () => {
  it("links a guide in the version being read, in the reader's language", async () => {
    await expect(
      find("v1.2", "v1.2", "ja", "webhookEvents")
    ).resolves.toStrictEqual({
      guide: {
        href: `/docs/v1.2/console/api-keys-and-webhooks#${encodeURIComponent("イベント")}`,
        language: "ja",
        section: "イベント",
        title: "APIキーとWebhook",
      },
      key: "webhookEvents",
      kind: "guide",
    });
  });

  it("keeps the URLs without a version for the newest release reached as latest", async () => {
    await expect(
      find("v1.2", "latest", "en", "apiRequests")
    ).resolves.toMatchObject({
      guide: {
        href: "/docs/console/api-keys-and-webhooks#making-a-request",
        section: "Making a request",
      },
    });
  });

  it("links the English article where the locale has none, and says which language it is", async () => {
    await expect(
      find("v1.2", "v1.2", "ja", "publicApiPromise")
    ).resolves.toMatchObject({
      guide: {
        href: "/docs/v1.2/deployments/releases#installed-apps-and-the-public-api",
        language: "en",
      },
    });
  });

  it("links a path of the repository at the tag of the release, and at main for next", async () => {
    await expect(
      find("v1.2", "latest", "ja", "publicApi")
    ).resolves.toStrictEqual({
      href: "https://github.com/publira/publira/tree/v1.2.3/proto/publira/v1",
      key: "publicApi",
      kind: "source",
      path: "proto/publira/v1",
    });

    await expect(
      find("next", "next", "en", "imageServer")
    ).resolves.toMatchObject({
      href: "https://github.com/publira/publira/blob/main/image-server/README.md",
    });
  });

  it("says what an older release lacks instead of linking another version", async () => {
    await expect(
      find("v1.2", "v1.2", "en", "imageServer")
    ).resolves.toStrictEqual({
      key: "imageServer",
      kind: "missing",
      path: "image-server/README.md",
      target: "source",
    });

    await expect(
      find("v1.1", "v1.1", "en", "webhookEvents")
    ).resolves.toStrictEqual({
      key: "webhookEvents",
      kind: "missing",
      path: "console/api-keys-and-webhooks",
      target: "guide",
    });
  });

  it("does not link a page that lacks the section the item is about", async () => {
    await expect(
      find("v1.1", "v1.1", "en", "publicApiPromise")
    ).resolves.toMatchObject({ kind: "missing", target: "guide" });
  });

  it("leaves the repository's paths out where the snapshot did not look them up", async () => {
    await expect(
      find("v1.0", "v1.0", "en", "publicApi")
    ).resolves.toBeUndefined();

    await expect(
      find("v1.0", "v1.0", "en", "webhookEvents")
    ).resolves.toMatchObject({ kind: "guide" });
  });

  it("has no index for a version that is not served", () => {
    expect(getReferenceIndex("v9.9", "v9.9", "en")).toBeNull();
  });
});

describe("the reference registry", () => {
  it("names each item and each path once", () => {
    const keys = referenceSections.flatMap(({ groups }) =>
      groups.flatMap(({ items }) => items.map(({ key }) => key))
    );

    expect(new Set(keys).size).toBe(keys.length);
    expect(new Set(referenceSourcePaths).size).toBe(
      referenceSourcePaths.length
    );
  });

  it("builds the URL GitHub serves a file or a directory at", () => {
    expect(getSourceUrl("v1.2.3", "blob", "proto/README.md")).toBe(
      "https://github.com/publira/publira/blob/v1.2.3/proto/README.md"
    );
  });
});

// The registry names pages, headings, and paths of publira/publira. Where the
// documentation was read for a build, every item has to lead somewhere in the
// development version, so that one the platform renamed is noticed here.
describe.skipIf(!existsSync(docsSnapshotPath))(
  "the reference registry against the documentation that was read",
  () => {
    afterAll(() => provideDocsSnapshot(fixture));

    it("resolves every item in next", async () => {
      // SAFETY: the file `scripts/fetch-docs.ts` writes.
      const snapshot = JSON.parse(
        readFileSync(docsSnapshotPath, "utf-8")
      ) as DocsSnapshot;

      const hasNext = snapshot.versions.some(
        ({ name, sources }) => name === "next" && sources
      );

      provideDocsSnapshot(snapshot);

      const sections = hasNext
        ? await getReferenceIndex("next", "next", "en")
        : [];

      const missing = (sections ?? [])
        .flatMap(({ groups }) => groups.flatMap(({ items }) => items))
        .filter(({ kind }) => kind === "missing");

      expect(missing).toStrictEqual([]);
    });
  }
);

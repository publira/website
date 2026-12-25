import { existsSync, readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { routing } from "#i18n/routing";
import { docsSourceLocale, getCurrentVersion, getDocsPage } from "#lib/docs";
import { docsSnapshotPath } from "#lib/docs-snapshot";

const readPublishers = (locale: string) =>
  readFileSync(
    new URL(`../content/${locale}/publishers.md`, import.meta.url),
    "utf-8"
  );

/** The link targets, each as `](target)`. */
const getLinks = (markdown: string) =>
  (markdown.match(/\]\([^)]+\)/gu) ?? [])
    .map((link) => link.slice(2, -1))
    .toSorted();

/** The levels of the headings, in order. */
const getOutline = (markdown: string) => markdown.match(/^#+ /gmu);

const source = readPublishers(docsSourceLocale);

describe("the guide for publishers", () => {
  it.each(routing.locales)(
    "has the source's outline and links in %s",
    (locale) => {
      const translation = readPublishers(locale);

      expect(getOutline(translation)).toStrictEqual(getOutline(source));
      expect(getLinks(translation)).toStrictEqual(getLinks(source));
    }
  );

  it.skipIf(!existsSync(docsSnapshotPath))(
    "links pages the newest release documents",
    () => {
      const missing = getLinks(source)
        .filter((href) => href.startsWith("./docs/"))
        .filter(
          (href) =>
            !getDocsPage(
              getCurrentVersion(),
              docsSourceLocale,
              href.replace("./docs/", "").split("/")
            )
        );

      expect(missing).toStrictEqual([]);
    }
  );
});

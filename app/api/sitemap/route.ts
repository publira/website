import { getAlternates } from "#i18n/metadata";
import type { Locale } from "#i18n/routing";
import { routing } from "#i18n/routing";
import {
  getCurrentVersion,
  getDocsPath,
  getDocsTree,
  getDocsVersions,
  latestVersion,
  nextVersion,
} from "#lib/docs";
import { docsReferenceSlug } from "#lib/docs-reference";
import { getAbsoluteUrl, pages } from "#lib/site";

// Served at `/sitemap.xml` through a rewrite, since a route at that path is
// never revalidated on Vercel (vercel/next.js#99055). Back to `app/sitemap.ts`
// once vercel/next.js#99056 is released.

interface SitemapEntry {
  readonly alternates?: Readonly<Record<string, string>>;
  readonly lastModified?: string;
  readonly url: string;
}

const xmlEntities = new Map([
  ['"', "&quot;"],
  ["&", "&amp;"],
  ["'", "&apos;"],
  ["<", "&lt;"],
  [">", "&gt;"],
]);

const escapeXml = (value: string) =>
  value.replaceAll(
    /["&'<>]/gu,
    (character) => xmlEntities.get(character) ?? ""
  );

const toAbsoluteAlternates = (languages: Readonly<Record<string, string>>) =>
  Object.fromEntries(
    Object.entries(languages).map(([language, path]) => [
      language,
      getAbsoluteUrl(path),
    ])
  );

const getPageEntries = (): SitemapEntry[] =>
  pages.flatMap((page) =>
    routing.locales.map((locale) => {
      const { canonical, languages } = getAlternates(page, locale);

      return {
        alternates: toAbsoluteAlternates(languages),
        url: getAbsoluteUrl(canonical),
      };
    })
  );

// Every release is listed in each locale that has the page, and the newest
// again at the URLs without a version. `next` is left out of search.
const getReleaseEntries = (
  version: string,
  current: string
): SitemapEntry[] => {
  const trees = routing.locales.map((locale) => ({
    locale,
    tree: getDocsTree(version, locale),
  }));

  const pageLocales = new Map<string, Locale[]>();

  for (const { locale, tree } of trees) {
    for (const { slug } of tree?.pages ?? []) {
      const key = slug.join("/");
      pageLocales.set(key, [...(pageLocales.get(key) ?? []), locale]);
    }
  }

  const segments = version === current ? [latestVersion, version] : [version];

  // The reference index, which every version has in every locale.
  const reference = segments.flatMap((segment) =>
    routing.locales.map((locale) => {
      const { canonical, languages } = getAlternates(
        getDocsPath(segment, [docsReferenceSlug]),
        locale
      );

      return {
        alternates: toAbsoluteAlternates(languages),
        url: getAbsoluteUrl(canonical),
      };
    })
  );

  const articles = segments.flatMap((segment) =>
    trees.flatMap(({ locale, tree }) =>
      (tree?.pages ?? []).map(({ published, slug, updated }) => {
        const { canonical, languages } = getAlternates(
          getDocsPath(segment, slug),
          locale,
          pageLocales.get(slug.join("/"))
        );

        return {
          alternates: toAbsoluteAlternates(languages),
          lastModified: updated ?? published,
          url: getAbsoluteUrl(canonical),
        };
      })
    )
  );

  return [...articles, ...reference];
};

const getDocsEntries = () => {
  const current = getCurrentVersion();

  return getDocsVersions().flatMap(({ name }) =>
    name === nextVersion ? [] : getReleaseEntries(name, current)
  );
};

const toUrlElement = ({ alternates = {}, lastModified, url }: SitemapEntry) =>
  [
    "<url>",
    `<loc>${escapeXml(url)}</loc>`,
    ...Object.entries(alternates).map(
      ([language, href]) =>
        `<xhtml:link rel="alternate" hreflang="${escapeXml(language)}" href="${escapeXml(href)}" />`
    ),
    ...(lastModified ? [`<lastmod>${escapeXml(lastModified)}</lastmod>`] : []),
    "</url>",
  ].join("\n");

const serveSitemap = () => {
  const entries = [...getPageEntries(), ...getDocsEntries()];

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...entries.map(toUrlElement),
    "</urlset>",
    "",
  ].join("\n");

  return new Response(xml, {
    headers: { "content-type": "application/xml" },
  });
};

export { serveSitemap as GET };

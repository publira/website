import type { Locale } from "#i18n/routing";
import {
  docsSourceLocale,
  getCurrentVersion,
  getDocsMarkdown,
  getDocsPage,
  getDocsPath,
  getDocsRedirect,
  latestVersion,
  nextVersion,
} from "#lib/docs";
import { getMarkdownHeadings } from "#lib/docs-headings";
import type { DocsHeading } from "#lib/docs-headings";
import { guides } from "#lib/guides";
import type { Guide, GuideKey } from "#lib/guides";

export interface GuideLink {
  /** The page, at the version the link was resolved for, and its heading. */
  readonly href: string;
  /** The language the article is served in: the locale's, or the source's. */
  readonly language: Locale;
  /** The heading the link leads to, as the article words it. */
  readonly section?: string;
  /**
   * Set when the guide names a heading that the version's article does not
   * have in any language, rather than one a translation words differently.
   */
  readonly sectionMissing?: true;
  /** The page's title, as the article words it. */
  readonly title: string;
}

/**
 * The heading of `served` that stands where the heading with `id` stands in
 * `source`, the article it is a translation of, or is. A translation words
 * its headings in its own language and keeps the outline, so a position names
 * the same heading in both; an outline that differs names none.
 */
const findHeading = (
  source: readonly DocsHeading[],
  served: readonly DocsHeading[],
  id: string
) => {
  const index = source.findIndex((heading) => heading.id === id);

  const sameOutline =
    source.length === served.length &&
    source.every(
      (heading, position) => heading.depth === served[position]?.depth
    );

  return sameOutline ? served[index] : undefined;
};

/**
 * Where a guide is in `version`, in the article `locale` is served: its
 * translation, or the source locale's while it has none. `segment` is the
 * version as the link names it, `latest` for the URLs without one.
 *
 * `null` when the version has no page for the guide, so a link is left out
 * rather than pointed at another version or at a page about something else.
 * A page that was renamed is followed through its `redirect_from`. A heading
 * the article does not have leaves the link at the page.
 */
export const resolveGuideIn = async (
  version: string,
  segment: string,
  locale: Locale,
  guide: Guide
): Promise<GuideLink | null> => {
  const slug = getDocsPage(version, locale, guide.slug)
    ? guide.slug
    : getDocsRedirect(version, locale, guide.slug);

  const served = slug && getDocsPage(version, locale, slug);

  if (!served) {
    return null;
  }

  const path = getDocsPath(segment, served.page.slug);
  const link = { language: served.language, title: served.page.title };
  const source = getDocsPage(version, docsSourceLocale, served.page.slug);

  if (!(guide.hash && source)) {
    return { ...link, href: path };
  }

  const [sourceHeadings, servedHeadings] = await Promise.all([
    getMarkdownHeadings(getDocsMarkdown(source.page)),
    getMarkdownHeadings(getDocsMarkdown(served.page)),
  ]);

  const heading = findHeading(sourceHeadings, servedHeadings, guide.hash);

  if (heading) {
    return {
      ...link,
      href: `${path}#${encodeURIComponent(heading.id)}`,
      section: heading.text,
    };
  }

  // A translation that words its outline differently still has the section.
  return sourceHeadings.some(({ id }) => id === guide.hash)
    ? { ...link, href: path }
    : { ...link, href: path, sectionMissing: true };
};

/**
 * Where a guide is in the newest documented release, at its URL without a
 * version. `null` when no release is documented, so a link is left out
 * rather than pointed at the development version.
 */
export const resolveGuide = (locale: Locale, guide: Guide) => {
  const version = getCurrentVersion();

  return version === nextVersion
    ? Promise.resolve(null)
    : resolveGuideIn(version, latestVersion, locale, guide);
};

/** The guides of `keys` that resolve in `locale`, by key. */
export const resolveGuides = async <Key extends GuideKey>(
  locale: Locale,
  keys: readonly Key[]
) => {
  const links = await Promise.all(
    keys.map(
      async (key) => [key, await resolveGuide(locale, guides[key])] as const
    )
  );

  return new Map(
    links.flatMap(([key, link]) => (link ? [[key, link] as const] : []))
  );
};

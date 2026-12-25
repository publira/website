import { formatRichMessage } from "@publira/intl/react";
import { notFound, permanentRedirect, redirect } from "next/navigation";
import type { ReactNode } from "react";

import { JsonLd } from "#components/json-ld";
import { Link } from "#components/localized-link";
import { getRootLocale } from "#i18n/locale";
import { routing } from "#i18n/routing";
import type { Locale } from "#i18n/routing";
import { getMessages } from "#i18n/server";
import {
  docsSourceLocale,
  findPage,
  getCurrentVersion,
  getDocsNavigation,
  getDocsPage,
  getDocsPath,
  getDocsRedirect,
  getDocsVersions,
  getLocalizedDocsPath,
  hasDocsPage,
  latestVersion,
  nextVersion,
} from "#lib/docs";
import type { DocsNavigationPage } from "#lib/docs";
import { getAbsoluteUrl } from "#lib/site";
import { getPageUrl, getWebSiteId, organizationId } from "#lib/structured-data";

interface VersionNoticeProps {
  /** Where the newest release has the same thing: its first page, if unset. */
  readonly href?: string;
  readonly latest: string;
  readonly version: string;
}

const code = (chunks: ReactNode) => <code>{chunks}</code>;

/** Where a page outside the newest release stands, and a way to the newest. */
const VersionNotice = async ({ href, latest, version }: VersionNoticeProps) => {
  const t = await getMessages();

  const link = (chunks: ReactNode) => (
    <Link className="text-primary underline" href={href ?? getDocsPath(latest)}>
      {chunks}
    </Link>
  );

  return (
    <p className="border-border rounded-md border px-4 py-3 text-sm leading-relaxed">
      {formatRichMessage(
        t,
        version === nextVersion ? "docs.nextNotice" : "docs.olderNotice",
        { code, link },
        { latest, version }
      )}
    </p>
  );
};

export { VersionNotice as DocsVersionNotice };

interface TranslatedInVersionNoticeProps {
  readonly slug: readonly string[];
  /** A version that has the page in the reader's locale. */
  readonly version: string;
}

/** That the page is shown in the source locale, and a way to its translation. */
const TranslatedInVersionNotice = async ({
  slug,
  version,
}: TranslatedInVersionNoticeProps) => {
  const t = await getMessages();

  const link = (chunks: ReactNode) => (
    <Link className="text-primary underline" href={getDocsPath(version, slug)}>
      {chunks}
    </Link>
  );

  return (
    <p className="border-border rounded-md border px-4 py-3 text-sm leading-relaxed">
      {formatRichMessage(
        t,
        "docs.translatedInVersionNotice",
        { link },
        { version }
      )}
    </p>
  );
};

/** publira/publira's Issue for translating the locales without a tree yet. */
const translationIssueLink = (chunks: ReactNode) => (
  <a
    className="text-primary underline"
    href="https://github.com/publira/publira/issues/4075"
  >
    {chunks}
  </a>
);

interface TranslationNoticeProps {
  /** Whether the reader's locale is yet to be translated at all. */
  readonly planned: boolean;
  readonly slug: readonly string[];
  /** A version that has the page in the reader's locale. */
  readonly translatedVersion: string | undefined;
}

/** That the page is shown in the source locale until it is translated. */
const TranslationNotice = async ({
  planned,
  slug,
  translatedVersion,
}: TranslationNoticeProps) => {
  if (translatedVersion) {
    return (
      <TranslatedInVersionNotice slug={slug} version={translatedVersion} />
    );
  }

  const t = await getMessages();

  return (
    <p className="border-border rounded-md border px-4 py-3 text-sm leading-relaxed">
      {planned
        ? formatRichMessage(t, "docs.translationPlannedNotice", {
            link: translationIssueLink,
          })
        : t("docs.untranslatedNotice")}
    </p>
  );
};

interface AdjacentPageLinkProps {
  readonly label: string;
  readonly page: DocsNavigationPage;
  readonly rel: "next" | "prev";
  readonly version: string;
}

const AdjacentPageLink = ({
  label,
  page,
  rel,
  version,
}: AdjacentPageLinkProps) => (
  <Link
    className={`border-border hover:bg-accent block rounded-md border px-4 py-3 ${rel === "next" ? "sm:col-start-2 sm:text-right" : ""}`}
    href={getDocsPath(version, page.slug)}
    prefetch
    rel={rel}
  >
    <span className="text-muted-foreground block text-sm">{label}</span>
    <span
      className="text-foreground mt-1 block font-medium"
      lang={page.language}
    >
      {page.title}
    </span>
  </Link>
);

const dateFormatters = Object.fromEntries(
  routing.locales.map((locale) => [
    locale,
    // Constructed once per locale at module initialization.
    // oxlint-disable-next-line react-doctor/js-hoist-intl
    new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }),
  ])
);

interface PageDateProps {
  readonly date: string;
  readonly kind: "published" | "updated";
}

const PageDate = async ({ date, kind }: PageDateProps) => {
  const t = await getMessages();

  const time = (chunks: ReactNode) => <time dateTime={date}>{chunks}</time>;

  return (
    <span>
      {formatRichMessage(
        t,
        `docs.${kind}`,
        { time },
        {
          date: dateFormatters[t.locale].format(new Date(date)),
        }
      )}
    </span>
  );
};

/** The first of `versions` whose tree has the page in `locale`. */
const findTranslatedVersion = (
  versions: readonly string[],
  locale: Locale,
  slug: readonly string[]
) => versions.find((version) => hasDocsPage(version, locale, slug));

interface DocsPartProps {
  readonly slug: readonly string[];
  /**
   * The version the URL names: `latest` for the newest release reached
   * without one, whose links to its pages then name no version either.
   */
  readonly version: string;
}

/** The page a locale serves at the URL, with the version it is read from. */
const findDocsPage = async ({ slug, version: segment }: DocsPartProps) => {
  const locale = await getRootLocale();
  const latest = getCurrentVersion();
  const version = segment === latestVersion ? latest : segment;

  return {
    found: getDocsPage(version, locale, slug),
    latest,
    locale,
    version,
  };
};

/** Where the page stands: an older version, or not yet translated. */
export const DocsNotices = async (props: DocsPartProps) => {
  const { found, latest, locale, version } = await findDocsPage(props);

  if (!found) {
    return null;
  }

  const { page } = found;
  const translated = found.language === locale;

  if (version === latest && translated) {
    return null;
  }

  // Only an untranslated page points to a version with its translation: the
  // newest release that has one, or `next`. Failing both, the locale is yet
  // to be translated when `next` has the page at all.
  const [translatedVersion, translationPlanned] = translated
    ? [undefined, false]
    : [
        findTranslatedVersion(
          [
            ...getDocsVersions().flatMap(({ name }) =>
              name === nextVersion ? [] : [name]
            ),
            nextVersion,
          ],
          locale,
          page.slug
        ),
        hasDocsPage(nextVersion, docsSourceLocale, page.slug),
      ];

  return (
    <div className="mb-8 space-y-3">
      {version === latest ? null : (
        <VersionNotice latest={latest} version={version} />
      )}
      {translated ? null : (
        <TranslationNotice
          planned={translationPlanned}
          slug={page.slug}
          translatedVersion={translatedVersion}
        />
      )}
    </div>
  );
};

/** The title, the dates, and the page's structured data. */
const DocsHeadingView = async ({
  slug,
  version: linkVersion,
}: DocsPartProps) => {
  const [{ found, locale, version }, t] = await Promise.all([
    findDocsPage({ slug, version: linkVersion }),
    getMessages(),
  ]);

  if (!found) {
    return null;
  }

  const { language, page } = found;
  const translated = language === locale;
  const pages = getDocsNavigation(version, locale);
  const url = getAbsoluteUrl(getLocalizedDocsPath(locale, version, page.slug));

  // The directories' pages above this one.
  const ancestors = page.slug.flatMap((_, index) => {
    const ancestor =
      index < page.slug.length - 1 &&
      findPage({ pages }, page.slug.slice(0, index + 1));

    return ancestor ? [ancestor] : [];
  });

  return (
    // An untranslated article is marked as the source locale's, all but the
    // dates, which are the reader's.
    <header lang={translated ? undefined : language}>
      <JsonLd
        graph={[
          {
            "@id": `${url}#article`,
            "@type": "TechArticle",
            dateModified: page.updated,
            datePublished: page.published,
            description: page.description,
            headline: page.title,
            inLanguage: language,
            isPartOf: { "@id": getWebSiteId(locale) },
            publisher: { "@id": organizationId },
            url,
          },
          {
            "@type": "BreadcrumbList",
            itemListElement: [
              { item: getPageUrl("/", locale), name: t("site.name") },
              ...[...ancestors, page].map((crumb) => ({
                item: getAbsoluteUrl(
                  getLocalizedDocsPath(locale, version, crumb.slug)
                ),
                name: crumb.title,
              })),
            ].map((crumb, index) => ({
              ...crumb,
              "@type": "ListItem",
              position: index + 1,
            })),
          },
        ]}
      />{" "}
      <h1 className="font-display text-foreground text-3xl text-balance sm:text-4xl">
        {page.title}
      </h1>
      <p
        className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm"
        lang={translated ? undefined : locale}
      >
        <PageDate date={page.published} kind="published" />
        {page.updated ? <PageDate date={page.updated} kind="updated" /> : null}
      </p>
    </header>
  );
};

/**
 * The heading, or for a URL without a page, its redirect when a page lists it
 * in `redirect_from` or it is a version's root, and a 404 otherwise.
 */
export const DocsHeading = async (props: DocsPartProps) => {
  const { slug, version: segment } = props;
  const { found, locale, version } = await findDocsPage(props);

  if (found) {
    return <DocsHeadingView {...props} />;
  }

  // A page renamed or moved lists its former URL in `redirect_from`, which
  // keeps leading to it in every version whose tree says so. A URL without a
  // version leads to one without a version, so it never pins a release.
  const target =
    slug.length > 0 ? getDocsRedirect(version, locale, slug) : null;

  if (target) {
    permanentRedirect(getLocalizedDocsPath(locale, segment, target));
  }

  // A version without a root `index.md` opens at its first page.
  const [first] = slug.length === 0 ? getDocsNavigation(version, locale) : [];

  if (first) {
    redirect(getLocalizedDocsPath(locale, segment, first.slug));
  }

  notFound();
};

/** The links to the pages before and after this one. */
export const DocsAdjacentPages = async (props: DocsPartProps) => {
  const [{ found, locale, version }, t] = await Promise.all([
    findDocsPage(props),
    getMessages(),
  ]);

  if (!found) {
    return null;
  }

  const linkVersion = props.version;
  const pages = getDocsNavigation(version, locale);
  const position = pages.findIndex(({ path }) => path === found.page.path);
  const previous = pages[position - 1];
  const next = pages[position + 1];

  if (!(previous || next)) {
    return null;
  }

  return (
    <nav
      aria-label={t("docs.adjacentPagesLabel")}
      className="border-border mt-12 grid gap-4 border-t pt-8 sm:grid-cols-2"
    >
      {previous ? (
        <AdjacentPageLink
          label={t("docs.previousPage")}
          page={previous}
          rel="prev"
          version={linkVersion}
        />
      ) : null}
      {next ? (
        <AdjacentPageLink
          label={t("docs.nextPage")}
          page={next}
          rel="next"
          version={linkVersion}
        />
      ) : null}
    </nav>
  );
};

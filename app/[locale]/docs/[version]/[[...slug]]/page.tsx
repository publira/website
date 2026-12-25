import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { DocsContent } from "#components/docs-content";
import {
  DocsAdjacentPages,
  DocsHeading,
  DocsNotices,
} from "#components/docs-page";
import { DocsToc } from "#components/docs-toc";
import { getRootLocale } from "#i18n/locale";
import { getAlternates, getOpenGraph } from "#i18n/metadata";
import { getPathname } from "#i18n/navigation";
import { isLocale } from "#i18n/routing";
import { getMessages } from "#i18n/server";
import {
  findPage,
  getCurrentVersion,
  getDocsPage,
  getDocsPageLocales,
  getDocsPath,
  getDocsTree,
  getRedirectedSlugs,
  getServedSlugs,
  latestVersion,
  nextVersion,
} from "#lib/docs";

type Props = PageProps<"/[locale]/docs/[version]/[[...slug]]">;

/**
 * Every URL a version serves in a locale: its root, its pages, and the former
 * URLs that redirect to them. Any other renders on request as the not-found
 * page.
 */
export const generateStaticParams = ({
  params: { locale, version },
}: {
  readonly params: { readonly locale: string; readonly version: string };
}) => {
  if (!isLocale(locale)) {
    return [];
  }

  const served = version === latestVersion ? getCurrentVersion() : version;

  const slugs = new Set([
    "",
    ...getServedSlugs(served, locale),
    ...getRedirectedSlugs(served, locale),
  ]);

  return [...slugs].map((slug) => ({ slug: slug ? slug.split("/") : [] }));
};

const loadPage = async (params: Props["params"]) => {
  const [{ slug = [], version: segment }, locale] = await Promise.all([
    params,
    getRootLocale(),
  ]);

  // `latest` renders as the newest release's page, so the canonical link and
  // the links inside it name that release.
  const version = segment === latestVersion ? getCurrentVersion() : segment;

  return {
    found: getDocsPage(version, locale, slug),
    locale,
    segment,
    slug,
    version,
  };
};

export const generateMetadata = async ({
  params,
}: Props): Promise<Metadata> => {
  const { found, locale, slug, version } = await loadPage(params);

  if (!found) {
    return {};
  }

  const latest = getCurrentVersion();
  const t = await getMessages();

  const { language, page } = found;
  const path = getDocsPath(version, slug);

  // `next` is left out of search, and points at the same page in the newest
  // release when it has one. An untranslated page points at the source
  // locale's, which alone is indexed.
  const indexed = version !== nextVersion;

  const latestTree = indexed ? null : getDocsTree(latest, language);
  const locales = getDocsPageLocales(version, slug);

  const canonical =
    latestTree && findPage(latestTree, slug) ? getDocsPath(latest, slug) : path;

  return {
    alternates: {
      canonical: getPathname({ href: canonical, locale: language }),
      languages: getAlternates(path, locale, locales).languages,
    },
    description: page.description,
    openGraph: {
      ...getOpenGraph(path, locale, {
        image: getDocsPath(version, ["opengraph-image", ...slug]),
        siteName: t("site.name"),
        title: page.title,
        language,
        locales,
      }),
      modifiedTime: page.updated,
      publishedTime: page.published,
      type: "article",
    },
    robots: indexed ? undefined : { index: false },
    title: page.title,
  };
};

// The heading answers a URL without a page with its redirect or a 404.
const Docs = async ({ params }: Props) => {
  const { slug = [], version } = await params;

  if (version === latestVersion && getCurrentVersion() === nextVersion) {
    redirect(
      getPathname({
        href: getDocsPath(nextVersion, slug),
        locale: await getRootLocale(),
      })
    );
  }

  // The article keeps its reading width, and the list of its sections takes
  // the room a wide screen has beside it.
  return (
    <div className="xl:grid xl:grid-cols-[minmax(0,48rem)_11rem] xl:items-start xl:gap-x-8 2xl:grid-cols-[minmax(0,48rem)_13rem] 2xl:gap-x-16">
      <div className="max-w-3xl min-w-0">
        <DocsNotices slug={slug} version={version} />
        <article className="text-muted-foreground">
          <DocsHeading slug={slug} version={version} />
          <DocsToc placement="disclosure" slug={slug} version={version} />
          <DocsContent slug={slug} version={version} />
        </article>
        <DocsAdjacentPages slug={slug} version={version} />
      </div>
      <DocsToc placement="aside" slug={slug} version={version} />
    </div>
  );
};

export default Docs;

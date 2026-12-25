import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { DocsReference } from "#components/docs-reference";
import { getRootLocale } from "#i18n/locale";
import { getAlternates, getOpenGraph } from "#i18n/metadata";
import { getPathname } from "#i18n/navigation";
import { getMessages } from "#i18n/server";
import {
  getCurrentVersion,
  getDocsPath,
  getDocsVersions,
  latestVersion,
  nextVersion,
} from "#lib/docs";
import { docsReferenceSlug } from "#lib/docs-reference";

type Props = PageProps<"/[locale]/docs/[version]/reference">;

const slug = [docsReferenceSlug];

/** The version a URL names, and the ref its documentation was read from. */
const loadVersion = async (params: Props["params"]) => {
  const [{ version: segment }, locale] = await Promise.all([
    params,
    getRootLocale(),
  ]);

  const latest = getCurrentVersion();
  const version = segment === latestVersion ? latest : segment;
  const served = getDocsVersions().find(({ name }) => name === version);

  return { latest, locale, segment, served, version };
};

export const generateMetadata = async ({
  params,
}: Props): Promise<Metadata> => {
  const { latest, locale, served, version } = await loadVersion(params);

  if (!served) {
    return {};
  }

  const t = await getMessages();
  const title = t("docs.reference.title");
  const path = getDocsPath(version, slug);

  // As a page of the documentation: `next` is left out of search and points
  // at the newest release's index, and a URL without a version names the
  // versioned one.
  const indexed = version !== nextVersion;

  const canonical =
    indexed || latest === nextVersion ? path : getDocsPath(latest, slug);

  return {
    alternates: {
      canonical: getPathname({ href: canonical, locale }),
      languages: getAlternates(path, locale).languages,
    },
    description: t("docs.reference.description", { version }),
    openGraph: getOpenGraph(path, locale, {
      image: getDocsPath(version, ["opengraph-image", ...slug]),
      siteName: t("site.name"),
      title,
    }),
    robots: indexed ? undefined : { index: false },
    title,
  };
};

// The index of a version, beside the version's pages. A URL without a
// version leads to `next` while no release is documented, as the pages do.
const Reference = async ({ params }: Props) => {
  const { latest, locale, segment } = await loadVersion(params);

  if (segment === latestVersion && latest === nextVersion) {
    redirect(getPathname({ href: getDocsPath(nextVersion, slug), locale }));
  }

  return <DocsReference version={segment} />;
};

export default Reference;

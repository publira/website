import { renderOpenGraphImage } from "#components/open-graph-image";
import { isLocale } from "#i18n/routing";
import { getMessages } from "#i18n/server";
import { getDocsPage, getDocsVersions } from "#lib/docs";
import { docsReferenceSlug } from "#lib/docs-reference";

// The card of a docs page. A metadata image cannot sit below the pages'
// catch-all segment, so it is a Route Handler of its own.
const renderCard = async (
  _request: Request,
  {
    params,
  }: RouteContext<"/[locale]/docs/[version]/opengraph-image/[[...slug]]">
) => {
  const { locale, slug = [], version } = await params;

  if (!isLocale(locale)) {
    return new Response(null, { status: 404 });
  }

  // The reference index stands beside the version's pages, under its title.
  if (
    slug.join("/") === docsReferenceSlug &&
    getDocsVersions().some(({ name }) => name === version)
  ) {
    const t = await getMessages(locale);

    return renderOpenGraphImage(locale, t("docs.reference.title"));
  }

  const found = getDocsPage(version, locale, slug);

  if (!found) {
    return new Response(null, { status: 404 });
  }

  return renderOpenGraphImage(locale, found.page.title);
};

export { renderCard as GET };

import { isLocale, routing } from "#i18n/routing";
import { getDocsVersions } from "#lib/docs";
import { getDocsSearchIndex } from "#lib/docs-search-index";

// The index the search of a version's pages loads when it is first opened:
// one file for each version and locale, written with the build from the same
// snapshot as the pages. A Route Handler has no layout above it to list the
// locales, so it lists them itself. `latest` has none of its own, since it is
// the newest release under another name and the search asks for that
// release's.
export const generateStaticParams = () =>
  routing.locales.flatMap((locale) =>
    getDocsVersions().map(({ name }) => ({ locale, version: name }))
  );

const serveIndex = async (
  _request: Request,
  { params }: RouteContext<"/[locale]/docs/[version]/search-index.json">
) => {
  const { locale, version } = await params;

  const index = isLocale(locale)
    ? await getDocsSearchIndex(version, locale)
    : null;

  if (!index) {
    return new Response(null, { status: 404 });
  }

  // The pages are what a search engine lists, not the text gathered from them.
  return Response.json(index, { headers: { "x-robots-tag": "noindex" } });
};

export { serveIndex as GET };

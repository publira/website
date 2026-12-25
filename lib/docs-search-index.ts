import type { Locale } from "#i18n/routing";
import { getDocsMarkdown, getDocsNavigation, getDocsVersions } from "#lib/docs";
import { getMarkdownSections } from "#lib/docs-headings";
import type { DocsSearchIndex, DocsSearchSection } from "#lib/docs-search";

/** The file a version serves its index at, below its own URL. */
export const docsSearchIndexFile = "search-index.json";

/**
 * Every section of the pages `locale` is served in a version: its
 * translations, and the source locale's article wherever it has none, marked
 * as that language. `null` for a version the build does not serve.
 */
export const getDocsSearchIndex = async (
  version: string,
  locale: Locale
): Promise<DocsSearchIndex | null> => {
  if (!getDocsVersions().some(({ name }) => name === version)) {
    return null;
  }

  const pages = getDocsNavigation(version, locale);

  const sections = await Promise.all(
    pages.map(async (page, index) => {
      const parts = await getMarkdownSections(getDocsMarkdown(page));

      return parts.map(({ body, heading, id }): DocsSearchSection => [
        index,
        id,
        heading,
        body,
      ]);
    })
  );

  return {
    pages: pages.map(({ language, slug, title }) => ({
      language: language === locale ? undefined : language,
      path: slug.join("/"),
      title,
    })),
    sections: sections.flat(),
  };
};

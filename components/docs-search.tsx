import { DocsSearchDialog } from "#components/docs-search-dialog";
import { getRootLocale } from "#i18n/locale";
import { getPathname } from "#i18n/navigation";
import { getMessages } from "#i18n/server";
import {
  getCurrentVersion,
  getDocsPath,
  getDocsVersions,
  latestVersion,
} from "#lib/docs";
import { docsSearchIndexFile } from "#lib/docs-search-index";
import { countToken, queryToken } from "#lib/docs-search-tokens";

interface DocsSearchProps {
  /** The version the URL names: `latest` for the newest release. */
  readonly version: string;
}

/**
 * The search of the version being read, in the reader's locale. `latest`
 * searches the index of the release it stands for, so that index is written
 * and cached once, and its results keep the URLs without a version.
 */
export const DocsSearch = async ({ version: segment }: DocsSearchProps) => {
  const [locale, t] = await Promise.all([getRootLocale(), getMessages()]);
  const version = segment === latestVersion ? getCurrentVersion() : segment;

  if (!getDocsVersions().some(({ name }) => name === version)) {
    return null;
  }

  return (
    <DocsSearchDialog
      indexHref={getPathname({
        href: getDocsPath(version, [docsSearchIndexFile]),
        locale,
      })}
      labels={{
        close: t("docs.search.close"),
        english: t("docs.search.english"),
        error: t("docs.search.error"),
        hint: t("docs.search.hint"),
        inputLabel: t("docs.search.inputLabel", { version }),
        loading: t("docs.search.loading", { version }),
        noResults: t("docs.search.noResults", { query: queryToken, version }),
        open: t("docs.search.open"),
        openLabel: t("docs.search.openLabel"),
        page: t("docs.search.page"),
        placeholder: t("docs.search.placeholder"),
        results: t("docs.search.results", { count: countToken }),
        resultsLabel: t("docs.search.resultsLabel"),
        retry: t("docs.search.retry"),
        scope: t("docs.search.scope", { version }),
        title: t("docs.search.title"),
      }}
      segment={segment}
    />
  );
};

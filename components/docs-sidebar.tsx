import { DocsSidebarNavigation } from "#components/docs-sidebar-navigation";
import { getRootLocale } from "#i18n/locale";
import { getMessages } from "#i18n/server";
import {
  getCurrentVersion,
  getDocsNavigation,
  getDocsVersions,
  getMenuVersions,
  getServedSlugs,
  latestVersion,
} from "#lib/docs";

interface DocsSidebarProps {
  /** The version the URL names: `latest` for the newest release. */
  readonly version: string;
}

/** The version menu and the version's pages, the same on each of its pages. */
export const DocsSidebar = async ({ version: segment }: DocsSidebarProps) => {
  const [locale, t] = await Promise.all([getRootLocale(), getMessages()]);
  const versions = getDocsVersions();
  const version = segment === latestVersion ? getCurrentVersion() : segment;

  if (!versions.some(({ name }) => name === version)) {
    return null;
  }

  const pages = getDocsNavigation(version, locale);

  const menu = getMenuVersions(versions, version).map(({ name }) => ({
    name,
    slugs: getServedSlugs(name, locale),
  }));

  return (
    <DocsSidebarNavigation
      allVersionsLabel={t("docs.allVersions")}
      navigationLabel={t("docs.navigationLabel")}
      pages={pages.map(({ language, path, slug, title }) => ({
        language,
        path,
        slug,
        title,
      }))}
      referenceLabel={t("docs.reference.title")}
      segment={segment}
      version={version}
      versionLabel={t("docs.versionLabel")}
      versions={menu}
    />
  );
};

import { DocsSearch } from "#components/docs-search";
import { DocsSidebar } from "#components/docs-sidebar";
import { SiteFooter } from "#components/site-footer";
import { SiteHeader } from "#components/site-header";
import { getDocsVersions, latestVersion } from "#lib/docs";

// Every URL a version serves is prerendered, so one the build did not list
// waits for its complete render, and a page that is not there answers 404.
export const ensureStatic = "navigation";

export const generateStaticParams = () => [
  ...getDocsVersions().map(({ name }) => ({ version: name })),
  { version: latestVersion },
];

// The frame and the sidebar of a version's pages, which stay as the reader
// moves between them.
const DocsLayout = async ({
  children,
  params,
}: LayoutProps<"/[locale]/docs/[version]">) => {
  const { version } = await params;

  return (
    <>
      <SiteHeader section="docs" />
      <div className="mx-auto max-w-6xl px-5 sm:px-8 lg:grid lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-16 xl:max-w-[80rem] xl:gap-8 2xl:max-w-[92rem] 2xl:gap-16">
        <aside className="border-border border-b py-8 lg:border-b-0 lg:py-20">
          <div className="mb-4">
            <DocsSearch version={version} />
          </div>
          <DocsSidebar version={version} />
        </aside>
        <main className="min-w-0 py-12 sm:py-16 lg:py-20">{children}</main>
      </div>
      <SiteFooter />
    </>
  );
};

export default DocsLayout;

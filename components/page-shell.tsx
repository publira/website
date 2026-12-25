import type { ReactNode } from "react";

import { JsonLd } from "#components/json-ld";
import { SiteFooter } from "#components/site-footer";
import { SiteHeader } from "#components/site-header";
import { getRootLocale } from "#i18n/locale";
import { getMessages } from "#i18n/server";
import type { Page } from "#lib/site";
import { getPageUrl } from "#lib/structured-data";

interface PageShellProps {
  readonly children: ReactNode;
  /** What the page says in a sentence or two, under its title. */
  readonly lead: ReactNode;
  /** The page's name in the breadcrumb, when it differs from the title. */
  readonly name?: string;
  readonly page: Page;
  readonly title: string;
}

/**
 * The frame of a page that stands on its own: the header, the title and its
 * lead, the breadcrumb search engines read, and the footer.
 */
export const PageShell = async ({
  children,
  lead,
  name,
  page,
  title,
}: PageShellProps) => {
  const [locale, t] = await Promise.all([getRootLocale(), getMessages()]);

  return (
    <>
      <JsonLd
        graph={[
          {
            "@type": "BreadcrumbList",
            itemListElement: [
              { item: getPageUrl("/", locale), name: t("site.name") },
              { item: getPageUrl(page, locale), name: name ?? title },
            ].map((crumb, index) => ({
              ...crumb,
              "@type": "ListItem",
              position: index + 1,
            })),
          },
        ]}
      />
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-5 py-20 sm:px-8 sm:py-24">
        <h1 className="font-display text-foreground break-phrase max-w-3xl text-4xl text-balance sm:text-5xl">
          {title}
        </h1>
        <p className="text-muted-foreground mt-4 max-w-2xl text-lg leading-relaxed">
          {lead}
        </p>
        {children}
      </main>
      <SiteFooter />
    </>
  );
};

interface ExternalLinkProps {
  readonly children: ReactNode;
  readonly href: string;
}

/** A link in running text that leaves the site. */
export const ExternalLink = ({ children, href }: ExternalLinkProps) => (
  <a
    className="text-primary underline"
    href={href}
    rel="noreferrer"
    target="_blank"
  >
    {children}
  </a>
);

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
  /** A remark about the page, set apart under the footer. */
  readonly note?: string;
  readonly page: Page;
  readonly title: string;
  /** `text` keeps the page to the width a column of text reads well at. */
  readonly width?: "text" | "wide";
}

/**
 * The frame of a page that stands on its own: the header, the title and its
 * lead, the breadcrumb search engines read, and the footer.
 */
export const PageShell = async ({
  children,
  lead,
  name,
  note,
  page,
  title,
  width = "text",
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
      <main
        className={`mx-auto px-5 py-20 sm:px-8 sm:py-24 ${width === "text" ? "max-w-3xl" : "max-w-6xl"}`}
      >
        <h1 className="font-display text-foreground break-phrase max-w-3xl text-4xl text-balance sm:text-5xl">
          {title}
        </h1>
        <p className="text-muted-foreground mt-4 max-w-2xl text-lg leading-relaxed">
          {lead}
        </p>
        {children}
      </main>
      <SiteFooter note={note} />
    </>
  );
};

interface PageSectionProps {
  readonly children: ReactNode;
  /** The fragment that links to the section. */
  readonly id: string;
  readonly lead?: ReactNode;
  readonly title: string;
}

/** A titled part of a page, which a link can name by its `id`. */
export const PageSection = ({
  children,
  id,
  lead,
  title,
}: PageSectionProps) => (
  <section className="mt-16" id={id}>
    <h2 className="font-display text-foreground break-phrase text-2xl text-balance sm:text-3xl">
      {title}
    </h2>
    {lead ? (
      <p className="text-muted-foreground mt-3 max-w-2xl leading-relaxed">
        {lead}
      </p>
    ) : null}
    <div className="mt-6">{children}</div>
  </section>
);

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

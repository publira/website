import { formatRichMessage } from "@publira/intl/react";
import type { ReactNode } from "react";

import { JsonLd } from "#components/json-ld";
import { Link } from "#components/localized-link";
import { SiteFooter } from "#components/site-footer";
import { SiteHeader } from "#components/site-header";
import { getRootLocale } from "#i18n/locale";
import type { Locale } from "#i18n/routing";
import { getMessages } from "#i18n/server";
import { loadDocument } from "#lib/documents";
import type { DocumentName } from "#lib/documents";
import { getPageUrl } from "#lib/structured-data";

// The policies are written in Japanese, and that text is the one that binds.
const originalLocale: Locale = "ja";

// Any other document says the same in every locale, so none carries the
// notice that it is a reference translation.
const policies: ReadonlySet<DocumentName> = new Set(["privacy", "terms"]);

interface DocumentPageProps {
  readonly name: DocumentName;
}

export const DocumentPage = async ({ name }: DocumentPageProps) => {
  const locale = await getRootLocale();

  const [{ default: Content, frontmatter }, t] = await Promise.all([
    loadDocument(name, locale),
    getMessages(),
  ]);

  const link = (chunks: ReactNode) => (
    <Link
      className="text-primary underline"
      href={`/${name}`}
      hrefLang={originalLocale}
      locale={originalLocale}
    >
      {chunks}
    </Link>
  );

  return (
    <>
      <JsonLd
        graph={[
          {
            "@type": "BreadcrumbList",
            itemListElement: [
              { item: getPageUrl("/", locale), name: t("site.name") },
              { item: getPageUrl(`/${name}`, locale), name: frontmatter.title },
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
        <article className="text-muted-foreground">
          <h1 className="font-display text-foreground break-phrase text-3xl text-balance sm:text-4xl">
            {frontmatter.title}
          </h1>
          {locale === originalLocale || !policies.has(name) ? null : (
            <p className="border-border mt-6 rounded-md border px-4 py-3 text-sm leading-relaxed">
              {formatRichMessage(t, "documents.referenceTranslation", { link })}
            </p>
          )}
          <Content />
        </article>
      </main>
      <SiteFooter />
    </>
  );
};

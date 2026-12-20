import type { Metadata } from "next";

import { DocumentPage } from "#components/document-page";
import { getRootLocale } from "#i18n/locale";
import { getAlternates, getOpenGraph } from "#i18n/metadata";
import { getMessages } from "#i18n/server";
import { loadDocument } from "#lib/documents";

export const generateMetadata = async (): Promise<Metadata> => {
  const locale = await getRootLocale();

  const [{ frontmatter }, t] = await Promise.all([
    loadDocument("privacy", locale),
    getMessages(),
  ]);

  return {
    alternates: getAlternates("/privacy", locale),
    description: frontmatter.description,
    openGraph: getOpenGraph("/privacy", locale, {
      siteName: t("site.name"),
      title: frontmatter.title,
    }),
    title: frontmatter.title,
  };
};

const Privacy = () => <DocumentPage name="privacy" />;

export default Privacy;

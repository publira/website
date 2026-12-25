import type { Metadata } from "next";

import { DocumentPage } from "#components/document-page";
import { getRootLocale } from "#i18n/locale";
import { loadDocument } from "#lib/documents";
import { getPageMetadata } from "#lib/page-metadata";

export const generateMetadata = async (): Promise<Metadata> => {
  const { frontmatter } = await loadDocument(
    "publishers",
    await getRootLocale()
  );

  return getPageMetadata("/publishers", frontmatter);
};

const Publishers = () => <DocumentPage name="publishers" />;

export default Publishers;

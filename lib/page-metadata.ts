import type { Metadata } from "next";

import { getRootLocale } from "#i18n/locale";
import { getAlternates, getOpenGraph } from "#i18n/metadata";
import { getMessages } from "#i18n/server";
import type { Page } from "#lib/site";

interface PageText {
  readonly description: string;
  readonly title: string;
}

/**
 * The metadata of a page served in every locale: its canonical URL and
 * alternates, its description, and its Open Graph card.
 */
export const getPageMetadata = async (
  page: Page,
  { description, title }: PageText
): Promise<Metadata> => {
  const [locale, t] = await Promise.all([getRootLocale(), getMessages()]);

  return {
    alternates: getAlternates(page, locale),
    openGraph: getOpenGraph(page, locale, {
      siteName: t("site.name"),
      title,
    }),
    description,
    title,
  };
};

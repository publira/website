import { notFound } from "next/navigation";
import { locale as rootLocale } from "next/root-params";

import { isLocale } from "#i18n/routing";

/** The `[locale]` root param, or not found for one the site does not have. */
export const getRootLocale = async () => {
  const locale = await rootLocale();

  if (!isLocale(locale)) {
    notFound();
  }

  return locale;
};

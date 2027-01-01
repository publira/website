export const routing = {
  defaultLocale: "en",
  locales: ["en", "ja", "ko", "zh-Hans", "zh-Hant"],
} as const;

export type Locale = (typeof routing.locales)[number];

const supportedLocales: readonly (string | undefined)[] = routing.locales;

export const isLocale = (locale: string | undefined): locale is Locale =>
  supportedLocales.includes(locale);

/** The path under a known locale prefix, or the public path as it is. */
export const stripLocalePrefix = (pathname: string, locale: Locale) => {
  const prefix = `/${locale}`;

  if (pathname === prefix) {
    return "/";
  }

  return pathname.startsWith(`${prefix}/`)
    ? pathname.slice(prefix.length)
    : pathname;
};

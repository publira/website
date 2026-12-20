import { routing } from "#i18n/routing";
import type { Locale } from "#i18n/routing";

/** Prefix a root-relative URL, leaving its query and fragment intact. */
export const getPathname = ({
  href,
  locale,
}: {
  readonly href: string;
  readonly locale: Locale;
}) => {
  if (
    locale === routing.defaultLocale ||
    !href.startsWith("/") ||
    href.startsWith("//")
  ) {
    return href;
  }

  const path = /^\/(?=[?#]|$)/u.test(href) ? href.slice(1) : href;

  return `/${locale}${path}`;
};

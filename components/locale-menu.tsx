"use client";

import { Link, usePathname } from "#components/localized-link";
import { Menu } from "#components/menu";
import { useClientLocale } from "#i18n/client";
import type { Locale } from "#i18n/routing";

interface LocaleOption {
  readonly locale: Locale;
  /** The locale's name in its own language, so each reader can find theirs. */
  readonly name: string;
}

interface LocaleMenuProps {
  readonly label: string;
  /** The locales the page is served in, when it is not served in every one. */
  readonly locales?: readonly Locale[];
  readonly options: readonly LocaleOption[];
}

const LocaleMenuList = ({
  label,
  locales,
  options,
  pathname,
}: LocaleMenuProps & { readonly pathname: string }) => {
  const current = useClientLocale();
  const currentName = options.find(({ locale }) => locale === current)?.name;
  const hasPage = (locale: Locale) => !locales || locales.includes(locale);
  const currentLink = hasPage(current) ? "page" : "true";

  return (
    <Menu
      label={`${label}: ${currentName}`}
      summary={
        <>
          <svg
            aria-hidden="true"
            className="size-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            viewBox="0 0 24 24"
          >
            <circle cx="12" cy="12" r="9" />
            <path d="M3 12h18M12 3c2.5 2.7 3.75 5.7 3.75 9S14.5 18.3 12 21M12 3C9.5 5.7 8.25 8.7 8.25 12S9.5 18.3 12 21" />
          </svg>
          <span lang={current}>{currentName}</span>
        </>
      }
      summaryClassName="text-muted-foreground hover:text-foreground"
    >
      {options.map(({ locale, name }) => (
        <li key={locale}>
          <Link
            aria-current={locale === current ? currentLink : undefined}
            className="hover:bg-accent text-foreground [&[aria-current]]:text-primary block px-4 py-2 [&[aria-current]]:font-medium"
            href={hasPage(locale) ? pathname : "/"}
            lang={locale}
            locale={locale}
          >
            {name}
          </Link>
        </li>
      ))}
    </Menu>
  );
};

/**
 * The locales, in a menu. Switching keeps the reader on the same page in the
 * other locale, as a client-side navigation, so the scripts already loaded
 * stay. A locale the page is not served in leads to its home page.
 */
export const LocaleMenu = (props: LocaleMenuProps) => (
  // The path without its locale prefix, which `Link` prefixes again.
  <LocaleMenuList {...props} pathname={usePathname()} />
);

/**
 * The menu before the path is known, as in the shell of a page whose params
 * are read on request: each locale leads to its home page.
 */
export const LocaleMenuFallback = (props: LocaleMenuProps) => (
  <LocaleMenuList {...props} locales={[]} pathname="/" />
);

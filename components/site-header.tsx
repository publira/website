import { Suspense } from "react";

import { LocaleMenu, LocaleMenuFallback } from "#components/locale-menu";
import { Link } from "#components/localized-link";
import { getRootLocale } from "#i18n/locale";
import type { Locale } from "#i18n/routing";
import { routing } from "#i18n/routing";
import { getMessages } from "#i18n/server";
import { getDocsLandingPath } from "#lib/docs";

// The docs link marks the section as current throughout the docs.
const getNavigation = (docsHref: string) =>
  [
    { current: "true", href: docsHref, key: "docs" },
    { current: "page", href: "/libraries", key: "libraries" },
    { current: "page", href: "/screenshots", key: "screenshots" },
  ] as const;

type NavigationKey = ReturnType<typeof getNavigation>[number]["key"];

/** A locale's name in its own language. */
const autonym = (locale: string) =>
  new Intl.DisplayNames(locale, { type: "language" }).of(locale) ?? locale;

interface SiteHeaderProps {
  /** The locales the page is served in, when it is not served in every one. */
  readonly locales?: readonly Locale[];
  /** The navigation item the page is, or falls under. */
  readonly section?: NavigationKey;
}

export const SiteHeader = async ({
  locales,
  section,
}: SiteHeaderProps = {}) => {
  const [currentLocale, t] = await Promise.all([
    getRootLocale(),
    getMessages(),
  ]);

  const navigation = getNavigation(await getDocsLandingPath(currentLocale));

  const menu = {
    label: t("header.localeLabel"),
    options: routing.locales.map((locale) => ({
      locale,
      name: autonym(locale),
    })),
  };

  return (
    <header className="border-border bg-surface sticky top-0 z-50 border-b">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-5 sm:px-8">
        <Link className="flex items-baseline gap-3" href="/">
          <span className="font-display text-foreground text-xl">
            {t("site.name")}
          </span>
          <span className="text-muted-foreground hidden text-sm whitespace-nowrap lg:inline">
            {t("header.tagline")}
          </span>
        </Link>

        <nav
          aria-label={t("header.navigationLabel")}
          className="ml-auto hidden items-center gap-6 md:flex"
        >
          {navigation.map(({ current, href, key }) => (
            <Link
              aria-current={key === section ? current : undefined}
              className="text-muted-foreground hover:text-foreground [&[aria-current]]:text-foreground text-sm whitespace-nowrap"
              href={href}
              key={key}
            >
              {t(`header.navigation.${key}`)}
            </Link>
          ))}
        </nav>

        <div className="ml-auto md:ml-0">
          {/* The path is URL data, which a page reading its params on request
              does not have in its shell. */}
          <Suspense fallback={<LocaleMenuFallback {...menu} />}>
            <LocaleMenu {...menu} locales={locales} />
          </Suspense>
        </div>

        <a
          className="border-primary text-primary hover:bg-accent rounded-sm border px-4 py-2 text-sm font-medium whitespace-nowrap"
          href="https://github.com/publira/publira"
          rel="noreferrer"
          target="_blank"
        >
          {t("header.github")}
        </a>
      </div>
    </header>
  );
};

import { Suspense } from "react";

import { LocaleMenu, LocaleMenuFallback } from "#components/locale-menu";
import { Link } from "#components/localized-link";
import { SiteMenu } from "#components/site-menu";
import { getRootLocale } from "#i18n/locale";
import type { Locale } from "#i18n/routing";
import { routing } from "#i18n/routing";
import { getMessages } from "#i18n/server";
import { getDocsLandingPath, getLatestRelease } from "#lib/docs";
import { getNavigation } from "#lib/navigation";
import type { NavigationKey } from "#lib/navigation";
import { getReleaseStage } from "#lib/release-stage";

const githubUrl = "https://github.com/publira/publira";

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

  const navigation = getNavigation(await getDocsLandingPath(currentLocale)).map(
    ({ current, href, key }) => ({
      current: key === section ? current : undefined,
      label: t(`header.navigation.${key}`),
      href,
    })
  );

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
            {t("header.tagline", {
              stage: getReleaseStage(getLatestRelease()),
            })}
          </span>
        </Link>

        <nav
          aria-label={t("header.navigationLabel")}
          className="ml-auto hidden items-center gap-6 md:flex"
        >
          {navigation.map(({ current, href, label }) => (
            <Link
              aria-current={current}
              className="text-muted-foreground hover:text-foreground [&[aria-current]]:text-foreground text-sm whitespace-nowrap"
              href={href}
              key={href}
            >
              {label}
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
          className="border-primary text-primary hover:bg-accent hidden rounded-sm border px-4 py-2 text-sm font-medium whitespace-nowrap md:inline-block"
          href={githubUrl}
          rel="noreferrer"
          target="_blank"
        >
          {t("header.github")}
        </a>

        {/* Below `md` the row above is hidden, and the same links, with the
            one to GitHub, are a menu. */}
        <nav aria-label={t("header.navigationLabel")} className="md:hidden">
          <SiteMenu
            external={{ href: githubUrl, label: t("header.github") }}
            items={navigation}
            label={t("header.menuLabel")}
          />
        </nav>
      </div>
    </header>
  );
};

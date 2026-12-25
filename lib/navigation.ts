import type { Page } from "#lib/site";

// The pages the header, its menu on a small screen, and the footer link, so
// the three never name different destinations.

/** The pages the navigation lists, in order. `docs` leads to the docs' landing page. */
export const navigation = ["docs", "libraries", "screenshots"] as const;

export type NavigationKey = (typeof navigation)[number];

/** The pages the footer lists after the navigation's, which the header has no room for. */
const footerPages = ["walkthrough", "releases", "security"] as const;

export type FooterNavigationKey = NavigationKey | (typeof footerPages)[number];

const paths = {
  libraries: "/libraries",
  releases: "/releases",
  screenshots: "/screenshots",
  security: "/security",
  walkthrough: "/walkthrough",
} as const satisfies Record<Exclude<FooterNavigationKey, "docs">, Page>;

export interface NavigationItem {
  /**
   * What `aria-current` says on the item of the section a page falls under:
   * the docs link stays current throughout the docs, any other names one page.
   */
  readonly current: "page" | "true";
  readonly href: string;
  readonly key: NavigationKey;
}

/**
 * The links of the navigation, with the docs' landing page at `docsHref`,
 * which depends on the release and the locale.
 */
export const getNavigation = (docsHref: string): readonly NavigationItem[] =>
  navigation.map((key) =>
    key === "docs"
      ? { current: "true", href: docsHref, key }
      : { current: "page", href: paths[key], key }
  );

/** The footer's links: the navigation's, then the pages it alone lists. */
export const getFooterNavigation = (
  docsHref: string
): readonly { readonly href: string; readonly key: FooterNavigationKey }[] => [
  ...getNavigation(docsHref),
  ...footerPages.map((key) => ({ href: paths[key], key })),
];

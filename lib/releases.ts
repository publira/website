import {
  docsSourceLocale,
  getDocsVersions,
  getPublishedReleases,
  hasDocsPage,
} from "#lib/docs";
import type { DocsSnapshotRelease } from "#lib/docs-snapshot";

/** Every release of the platform on GitHub, which the list is read from. */
export const releasesUrl = "https://github.com/publira/publira/releases";

export interface ReleaseAdvisory {
  readonly href: string;
  readonly id: string;
}

export interface PlatformRelease extends Omit<
  DocsSnapshotRelease,
  "advisories"
> {
  readonly advisories: readonly ReleaseAdvisory[];
  /** The release's own page on GitHub, with its notes as published. */
  readonly href: string;
}

/** The releases of one minor version, such as `v0.10`, newest first. */
export interface ReleaseSeries {
  /**
   * The patch this site's documentation of the series describes, and whether
   * that documentation has the upgrade guide. `null` for a series the site
   * has no documentation of.
   */
  readonly docs: { readonly ref: string; readonly upgrading: boolean } | null;
  readonly name: string;
  readonly releases: readonly PlatformRelease[];
}

/** The page that tells how to upgrade, below a version. */
export const upgradingSlug = ["deployments", "upgrading"] as const;

const getNumbers = (tag: string) => tag.slice(1).split(".").map(Number);

/** Orders tags by their numbers, highest first. */
const compareTags = (a: string, b: string) => {
  const others = getNumbers(b);

  for (const [index, number] of getNumbers(a).entries()) {
    const other = others[index] ?? 0;

    if (number !== other) {
      return other - number;
    }
  }

  return 0;
};

const getAdvisory = (id: string): ReleaseAdvisory => ({
  href: id.startsWith("CVE-")
    ? `https://www.cve.org/CVERecord?id=${id}`
    : `https://github.com/advisories/${id}`,
  id,
});

/**
 * Every published stable release by its minor version, newest first, each
 * series beside the documentation this build serves for it. `null` when the
 * build read no list of releases, and the page then points at GitHub.
 */
export const getReleaseSeries = (): readonly ReleaseSeries[] | null => {
  const published = getPublishedReleases();

  if (!published || published.length === 0) {
    return null;
  }

  const versions = new Map(
    getDocsVersions().map(({ name, ref }) => [name, ref])
  );

  const releases = published.toSorted((a, b) => compareTags(a.tag, b.tag));

  const series = Map.groupBy(
    releases,
    ({ tag }) => `v${getNumbers(tag).slice(0, 2).join(".")}`
  );

  return [...series].map(([name, patches]) => {
    const ref = versions.get(name);

    return {
      docs: ref
        ? {
            ref,
            upgrading: hasDocsPage(name, docsSourceLocale, upgradingSlug),
          }
        : null,
      releases: patches.map((release) => ({
        ...release,
        advisories: release.advisories.map(getAdvisory),
        href: `${releasesUrl}/tag/${release.tag}`,
      })),
      name,
    };
  });
};

import { readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";

import { parse } from "yaml";

import { getPathname } from "#i18n/navigation";
import type { Locale } from "#i18n/routing";
import { routing } from "#i18n/routing";
import {
  docsBranch,
  docsRepository,
  getDocsPath,
  latestVersion,
  nextVersion,
} from "#lib/docs-path";
import { docsImageExtensions, docsSnapshotPath } from "#lib/docs-snapshot";
import type {
  DocsImageSize,
  DocsSnapshot,
  DocsSnapshotEntry,
} from "#lib/docs-snapshot";

/**
 * The locale the others are translated from. A release is documented when its
 * tree exists, and a page another locale lacks is read in it.
 */
export const docsSourceLocale = routing.defaultLocale;

export {
  docsVersionsPath,
  getDocsPath,
  latestVersion,
  nextVersion,
} from "#lib/docs-path";

export interface DocsVersion {
  /** `next`, or `vX.Y`: the URL segment. */
  readonly name: string;
  /** The branch or tag the version's pages are read from. */
  readonly ref: string;
}

interface Frontmatter {
  readonly description: string;
  /** `YYYY-MM-DD`. */
  readonly published: string;
  readonly title: string;
  /** `YYYY-MM-DD`. */
  readonly updated?: string;
}

/** The frontmatter as a page writes it, `redirect_from` included. */
interface PageFrontmatter extends Frontmatter {
  readonly redirect_from?: readonly string[];
}

/** A file below `docs/<locale>/`, `path` relative to it. */
type TreeEntry = DocsSnapshotEntry;

export interface DocsPage extends Frontmatter, TreeEntry {
  /** The `<n>` of each segment of `path`, which orders the navigation. */
  readonly order: readonly number[];
  /**
   * The URLs below the version the page was published at before a rename or a
   * move, such as `/deployments/reverse-proxy`, which redirect to it.
   */
  readonly redirectFrom: readonly string[];
  /** The URL segments below the version: `["deployments", "overview"]`. */
  readonly slug: readonly string[];
}

export interface DocsImage extends TreeEntry {
  /** Its intrinsic size, or `null` when its file cannot be parsed. */
  readonly size: DocsImageSize | null;
  /** The file on `raw.githubusercontent.com` at the version's commit. */
  readonly url: string;
}

export interface DocsTree {
  readonly images: readonly DocsImage[];
  readonly locale: Locale;
  /** Every page, in navigation order. */
  readonly pages: readonly DocsPage[];
}

let snapshot: DocsSnapshot | undefined;
let loadingSnapshot: Promise<DocsSnapshot> | null = null;

// SAFETY: the fetch script writes this shape.
const parseSnapshot = (source: string) => JSON.parse(source) as DocsSnapshot;

const loadSnapshot = () => {
  if (snapshot) {
    return Promise.resolve(snapshot);
  }

  loadingSnapshot ??= readFile(docsSnapshotPath, "utf-8")
    .then((source) => {
      snapshot ??= parseSnapshot(source);

      return snapshot;
    })
    .finally(() => {
      loadingSnapshot = null;
    });

  return loadingSnapshot;
};

/** What `scripts/fetch-docs.ts` read before the build, which never changes. */
const readSnapshot = () => {
  if (!snapshot) {
    try {
      snapshot = parseSnapshot(readFileSync(docsSnapshotPath, "utf-8"));
    } catch (error) {
      throw new Error(
        "The docs have not been fetched: run `node scripts/fetch-docs.ts`",
        { cause: error }
      );
    }
  }

  return snapshot;
};

const treeCache = new Map<string, DocsTree | null>();

/**
 * Serves `source` in place of the file the fetch script wrote. A test hands
 * the documentation it is about through here, so it needs neither the clone
 * nor the network; the site itself never calls it.
 */
export const provideDocsSnapshot = (source: DocsSnapshot) => {
  snapshot = source;
  treeCache.clear();
};

const findSnapshotVersion = (version: string) =>
  readSnapshot().versions.find(({ name }) => name === version);

/** `next`, then the releases, newest first. */
export const getDocsVersions = (): readonly DocsVersion[] =>
  readSnapshot().versions.map(({ name, ref }) => ({ name, ref }));

/**
 * The files and directories of the repository that the reference index names
 * and `version` has, or `null` when the snapshot was written without them.
 */
export const getDocsSources = (version: string) =>
  findSnapshotVersion(version)?.sources ?? null;

/**
 * Every published stable release, or `null` when the snapshot was written
 * without the list.
 */
export const getPublishedReleases = () => readSnapshot().releases ?? null;

/** The Git tree of `docs/` that this build's `next` was read from. */
export const getNextDocsTree = () => readSnapshot().nextTree;

const getLatestDocsRelease = () =>
  readSnapshot().versions.find(({ name }) => name !== nextVersion);

/** The newest release, or `next` while there is none. */
export const getCurrentVersion = () =>
  getLatestDocsRelease()?.name ?? nextVersion;

/** The full release version used by the home page, without the leading `v`. */
export const getLatestRelease = () =>
  getLatestDocsRelease()?.ref.slice(1) ?? null;

/** The major version of a release: `0` for `v0.6`. */
export const getMajorVersion = (release: string) =>
  release.slice(1, release.indexOf("."));

/**
 * The versions the version menu lists, from `getDocsVersions()`: `next`, the
 * newest two releases of the newest major version, the newest of each older
 * one, and `current` wherever it falls. `/docs/versions` lists the rest.
 */
export const getMenuVersions = <Version extends { name: string }>(
  versions: readonly Version[],
  current: string
) => {
  const counts = new Map<string, number>();

  return versions.filter(({ name }) => {
    if (name === nextVersion) {
      return true;
    }

    const major = getMajorVersion(name);
    const count = counts.get(major) ?? 0;
    counts.set(major, count + 1);

    return count < (counts.size === 1 ? 2 : 1) || name === current;
  });
};

/** The files under `docs/<locale>/` of a version, or `null` when it has none. */
const getLocaleEntries = (
  version: string,
  locale: Locale
): readonly TreeEntry[] | null => {
  const prefix = `${locale}/`;

  const entries = findSnapshotVersion(version)?.entries.flatMap(
    ({ path: entry, sha }) =>
      entry.startsWith(prefix)
        ? [{ path: entry.slice(prefix.length), sha }]
        : []
  );

  return entries?.length ? entries : null;
};

/** Compares number by number, a prefix first. */
const compareNumbers = (a: readonly number[], b: readonly number[]): number => {
  const [first, ...rest] = a;
  const [other, ...otherRest] = b;

  if (first === undefined || other === undefined) {
    return a.length - b.length;
  }

  return first === other ? compareNumbers(rest, otherRest) : first - other;
};

const numberedName = /^[1-9]\d*-[a-z\d]+(?:-[a-z\d]+)*$/u;

/** A `<n>-<slug>` name, or `null` for one the contract does not allow. */
const parseName = (name: string) => {
  if (!numberedName.test(name)) {
    return null;
  }

  const separator = name.indexOf("-");

  return {
    order: Number(name.slice(0, separator)),
    slug: name.slice(separator + 1),
  };
};

/** A path's directories as `<n>-<slug>` names, and its file name. */
const parsePath = (entry: string) => {
  const directories = path.posix.dirname(entry).split("/");

  const parsed = directories.flatMap((name) =>
    name === "." ? [] : [parseName(name)]
  );

  return {
    directories: parsed.every((name) => name !== null) ? parsed : null,
    file: path.posix.basename(entry),
  };
};

const parseFrontmatter = (source: string) => {
  const [first, ...lines] = source.split(/\r?\n/u);
  const end = lines.indexOf("---");
  const yaml = first === "---" && end !== -1 ? lines.slice(0, end) : [];

  // SAFETY: `scripts/check-docs.ts` in publira/publira's CI holds every page
  // to these keys, and YAML 1.2 reads a `YYYY-MM-DD` date as a string.
  return parse(yaml.join("\n")) as PageFrontmatter;
};

/** A page's `<n>-<slug>` names, or `null` for a file that is not a page. */
const parsePagePath = (entry: string) => {
  const { directories, file } = parsePath(entry);

  const name =
    file === "index.md" ? null : parseName(path.posix.parse(file).name);

  if (
    !entry.endsWith(".md") ||
    !directories ||
    (file !== "index.md" && !name)
  ) {
    return null;
  }

  return { name, names: name ? [...directories, name] : directories };
};

/** A page's Markdown. */
export const getDocsMarkdown = ({ sha }: TreeEntry) => {
  const text = readSnapshot().texts[sha];

  if (text === undefined) {
    throw new Error(`The docs snapshot has no text of ${sha}`);
  }

  return text;
};

const toPage = (entry: TreeEntry): DocsPage[] => {
  const parsed = parsePagePath(entry.path);

  if (!parsed) {
    return [];
  }

  const { name, names } = parsed;
  const order = names.map((segment) => segment.order);

  const { redirect_from: redirectFrom = [], ...frontmatter } = parseFrontmatter(
    getDocsMarkdown(entry)
  );

  return [
    {
      ...frontmatter,
      // A directory's own page comes before the pages inside it.
      order: name ? order : [...order, 0],
      path: entry.path,
      redirectFrom,
      sha: entry.sha,
      slug: names.map((segment) => segment.slug),
    },
  ];
};

const toImage = (
  { path: entry, sha }: TreeEntry,
  locale: Locale,
  commit: string
): DocsImage[] => {
  const { directories } = parsePath(entry);

  if (!(
    directories &&
    docsImageExtensions.has(path.posix.extname(entry).toLowerCase())
  )) {
    return [];
  }

  return [
    {
      sha,
      path: entry,
      size: readSnapshot().imageSizes[sha] ?? null,
      url: `https://raw.githubusercontent.com/${docsRepository}/${commit}/docs/${locale}/${encodeURI(entry)}`,
    },
  ];
};

/**
 * A version's pages and images in a locale, or `null` for a version that is
 * not served or a locale without a tree at it.
 */
export const getDocsTree = (
  version: string,
  locale: Locale
): DocsTree | null => {
  const key = `${version}/${locale}`;

  if (!treeCache.has(key)) {
    const commit = findSnapshotVersion(version)?.commit;
    const entries = getLocaleEntries(version, locale);

    if (!(commit && entries)) {
      treeCache.set(key, null);

      return null;
    }

    const images = entries.flatMap((entry) => toImage(entry, locale, commit));

    const pages = entries
      .flatMap(toPage)
      .toSorted((a, b) => compareNumbers(a.order, b.order));

    treeCache.set(key, { images, locale, pages });
  }

  return treeCache.get(key) ?? null;
};

export const findPage = (
  { pages }: Pick<DocsTree, "pages">,
  slug: readonly string[]
) => pages.find((page) => page.slug.join("/") === slug.join("/"));

/** The page that lists `slug` as a URL it was published at before. */
const findRedirectedPage = (
  { pages }: Pick<DocsTree, "pages">,
  slug: readonly string[]
) => {
  const url = `/${slug.join("/")}`;

  return pages.find((page) => page.redirectFrom.includes(url));
};

/**
 * Where a URL a version has no page at redirects to in that version: the slug
 * of the page that lists it in `redirect_from`, in the locale's tree or the
 * source locale's, or `null` when no page does.
 */
export const getDocsRedirect = (
  version: string,
  locale: Locale,
  slug: readonly string[]
) => {
  for (const candidate of [locale, docsSourceLocale]) {
    const tree = getDocsTree(version, candidate);
    const page = tree && findRedirectedPage(tree, slug);

    if (page) {
      return page.slug;
    }
  }

  return null;
};

/**
 * The page a locale serves at `slug` in a version, and the locale it is
 * written in: its own, or the source locale's while it has no translation.
 */
export const getDocsPage = (
  version: string,
  locale: Locale,
  slug: readonly string[]
) => {
  for (const candidate of [locale, docsSourceLocale]) {
    const tree = getDocsTree(version, candidate);
    const page = tree && findPage(tree, slug);

    if (page) {
      return { language: tree.locale, page };
    }
  }

  return null;
};

export interface DocsNavigationPage extends DocsPage {
  /** The source locale, on a page the locale has no translation of. */
  readonly language?: Locale;
}

/**
 * The pages a locale lists in a version: the source locale's, each in its
 * translation where the locale has one, so the list keeps its shape.
 */
export const getDocsNavigation = (
  version: string,
  locale: Locale
): readonly DocsNavigationPage[] => {
  const tree = getDocsTree(version, locale);
  const source = getDocsTree(version, docsSourceLocale);

  if (!source) {
    return tree?.pages ?? [];
  }

  return source.pages.map(
    (page) =>
      (tree && findPage(tree, page.slug)) ?? {
        ...page,
        language: source.locale,
      }
  );
};

/** The newest version's index page, or its first page when it has no index. */
export const getDocsLandingPath = async (locale: Locale) => {
  await loadSnapshot();

  const version = getCurrentVersion();
  const segment = version === nextVersion ? nextVersion : latestVersion;

  const page =
    getDocsPage(version, locale, [])?.page ??
    getDocsNavigation(version, locale)[0];

  return getDocsPath(segment, page?.slug);
};

/** The URL of a page in a locale. */
export const getLocalizedDocsPath = (
  locale: Locale,
  version: string,
  slug: readonly string[] = []
) => getPathname({ href: getDocsPath(version, slug), locale });

/** Whether a locale's tree has the page at `slug` in a version. */
export const hasDocsPage = (
  version: string,
  locale: Locale,
  slug: readonly string[]
) => {
  const tree = getDocsTree(version, locale);

  return Boolean(tree && findPage(tree, slug));
};

/** The locales whose tree has the page at `slug` in a version. */
export const getDocsPageLocales = (version: string, slug: readonly string[]) =>
  routing.locales.filter((locale) => hasDocsPage(version, locale, slug));

/**
 * The slugs of the pages a locale serves in a version, its own or the source
 * locale's, joined with `/`.
 */
export const getServedSlugs = (version: string, locale: Locale) => [
  ...new Set(
    [locale, docsSourceLocale].flatMap(
      (candidate) =>
        getDocsTree(version, candidate)?.pages.map(({ slug }) =>
          slug.join("/")
        ) ?? []
    )
  ),
];

/**
 * The URLs below a version that redirect to one of its pages in a locale,
 * joined with `/`.
 */
export const getRedirectedSlugs = (version: string, locale: Locale) => [
  ...new Set(
    [locale, docsSourceLocale].flatMap(
      (candidate) =>
        getDocsTree(version, candidate)?.pages.flatMap(({ redirectFrom }) =>
          redirectFrom.map((url) => url.replace(/^\//u, ""))
        ) ?? []
    )
  ),
];

/**
 * The URL of a page in the newest version, without the version, or `/docs`
 * when that version has no page at `slug`, as after a page is renamed.
 */
export const getCurrentDocsPath = (slug: readonly string[]) =>
  hasDocsPage(getCurrentVersion(), docsSourceLocale, slug)
    ? getDocsPath(latestVersion, slug)
    : "/docs";

const externalUrl = /^(?:[a-z][a-z\d+.-]*:|\/|#|\?)/iu;

/**
 * The path in the tree that a relative URL in the page at `from` names, and
 * the URL's query or fragment, or `null` for any other URL.
 */
const resolveEntry = (from: string, url: string) => {
  if (externalUrl.test(url)) {
    return null;
  }

  const end = url.search(/[?#]/u);
  const target = end === -1 ? url : url.slice(0, end);

  try {
    return {
      entry: path.posix.join(path.posix.dirname(from), decodeURI(target)),
      suffix: end === -1 ? "" : url.slice(end),
    };
  } catch {
    return null;
  }
};

/**
 * The trees a page's relative URLs resolve in: its own, then the source
 * locale's, which has what is not translated yet.
 */
export type DocsTrees = readonly DocsTree[];

const findImage = (trees: DocsTrees, entry: string | undefined) => {
  for (const { images } of trees) {
    const image = images.find((candidate) => candidate.path === entry);

    if (image) {
      return image;
    }
  }

  return null;
};

// The contract has the pages link the repository's files at `main`.
const sourceUrl = new RegExp(
  `^(https://github\\.com/${docsRepository}/(?:blob|tree)/)${docsBranch}/`,
  "u"
);

/**
 * Where a URL in the page at `from` leads: a relative `.md` file to its page
 * in `locale`, translated or not, a relative image to its file at the
 * version's commit, and a file or directory of the repository to it at the
 * version's ref. Any other URL is left alone.
 */
export const resolveDocsUrl = (
  locale: Locale,
  trees: DocsTrees,
  version: DocsVersion,
  from: string,
  url: string
) => {
  const resolved = resolveEntry(from, url);

  if (!resolved) {
    return url.replace(sourceUrl, `$1${version.ref}/`);
  }

  // The query or fragment is kept: a page's heading, or an SVG's view.
  const { entry, suffix } = resolved;

  const page = trees
    .flatMap((tree) => tree.pages)
    .find((candidate) => candidate.path === entry);

  if (page) {
    return `${getLocalizedDocsPath(locale, version.name, page.slug)}${suffix}`;
  }

  const image = findImage(trees, entry);

  return image ? `${image.url}${suffix}` : url;
};

/** The image of the trees that a relative URL in the page at `from` names. */
export const resolveDocsImage = (trees: DocsTrees, from: string, url: string) =>
  findImage(trees, resolveEntry(from, url)?.entry);

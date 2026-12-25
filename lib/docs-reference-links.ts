import type { Locale } from "#i18n/routing";
import { getDocsSources, getDocsVersions } from "#lib/docs";
import { resolveGuideIn } from "#lib/docs-links";
import type { GuideLink } from "#lib/docs-links";
import { getSourceUrl, referenceSections } from "#lib/docs-reference";
import type {
  ReferenceGroupKey,
  ReferenceItem,
  ReferenceItemKey,
  ReferenceSectionKey,
} from "#lib/docs-reference";

/** Where an item of the index leads in one version, or that it leads nowhere. */
export type ReferenceLink =
  | {
      readonly guide: GuideLink;
      readonly key: ReferenceItemKey;
      readonly kind: "guide";
    }
  | {
      readonly href: string;
      readonly key: ReferenceItemKey;
      readonly kind: "source";
      readonly path: string;
    }
  | {
      readonly key: ReferenceItemKey;
      readonly kind: "missing";
      /** What the version lacks: the guide's page, or the repository's path. */
      readonly path: string;
      readonly target: "guide" | "source";
    };

export interface ReferenceLinkGroup {
  readonly items: readonly ReferenceLink[];
  readonly key: ReferenceGroupKey;
}

export interface ReferenceLinkSection {
  readonly groups: readonly ReferenceLinkGroup[];
  readonly key: ReferenceSectionKey;
}

/**
 * The index of `version`, each item resolved in that version alone: a guide
 * to its page there, in the article `locale` is served, and a path to the
 * repository at the version's ref. `segment` is the version as the links name
 * it, `latest` for the URLs without one.
 *
 * What the version does not have is said to be missing, so that the index
 * neither links a file a release never had nor leads to another version
 * without a word. A snapshot that did not look the paths up leaves them out.
 * `null` for a version the snapshot does not have.
 */
export const getReferenceIndex = (
  version: string,
  segment: string,
  locale: Locale
): Promise<readonly ReferenceLinkSection[]> | null => {
  const served = getDocsVersions().find(({ name }) => name === version);

  if (!served) {
    return null;
  }

  const sources = getDocsSources(version);
  const types = new Map(sources?.map(({ path, type }) => [path, type]));

  const resolveSource = (
    key: ReferenceItemKey,
    path: string
  ): ReferenceLink[] => {
    if (!sources) {
      return [];
    }

    const type = types.get(path);

    return [
      type
        ? {
            href: getSourceUrl(served.ref, type, path),
            kind: "source",
            key,
            path,
          }
        : { kind: "missing", target: "source", key, path },
    ];
  };

  const resolve = async ({
    guide,
    key,
    source,
  }: ReferenceItem<ReferenceItemKey>): Promise<ReferenceLink[]> => {
    if (!guide) {
      return resolveSource(key, source);
    }

    const link = await resolveGuideIn(version, segment, locale, guide);

    // A page without the section the item is about does not answer it.
    return [
      link && !link.sectionMissing
        ? { guide: link, kind: "guide", key }
        : {
            kind: "missing",
            path: guide.slug.join("/"),
            target: "guide",
            key,
          },
    ];
  };

  return Promise.all(
    referenceSections.map(async ({ groups, key }) => ({
      groups: await Promise.all(
        groups.map(async (group) => {
          const items = await Promise.all(group.items.map(resolve));

          return { items: items.flat(), key: group.key };
        })
      ),
      key,
    }))
  );
};

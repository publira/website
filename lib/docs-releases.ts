import type {
  DocsSnapshotEntry,
  DocsSnapshotVersion,
} from "#lib/docs-snapshot";
import { fetchGitHub } from "#lib/github";

const releaseTag = /^v(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/u;

interface Release {
  readonly draft: boolean;
  readonly prerelease: boolean;
  readonly published_at: string | null;
  readonly tag_name: string;
}

const isPublished = (release: Release) =>
  !release.draft &&
  !release.prerelease &&
  Boolean(release.published_at) &&
  releaseTag.test(release.tag_name);

/** Lists stable Release tags from GitHub, including older pages. */
export const readPublishedTags = async () => {
  const tags = new Set<string>();
  let page = 1;
  let more: boolean;

  do {
    // The Link header tells us whether to ask for another page.
    // oxlint-disable-next-line no-await-in-loop, react-doctor/async-await-in-loop
    const response = await fetchGitHub(`releases?per_page=100&page=${page}`);

    if (!response.ok) {
      throw new Error(
        `GitHub responded to the Releases list with ${response.status}`
      );
    }

    // SAFETY: the shape GitHub documents for "List releases".
    // oxlint-disable-next-line no-await-in-loop
    const releases = (await response.json()) as readonly Release[];

    for (const release of releases) {
      if (isPublished(release)) {
        tags.add(release.tag_name);
      }
    }

    more = response.headers.get("link")?.includes('; rel="next"') ?? false;
    page += 1;
  } while (more);

  return tags;
};

interface ReleaseRef {
  readonly commit: string;
  readonly tag: string;
}

/** Orders numeric versions highest first. */
const compareDescending = (a: readonly number[], b: readonly number[]) => {
  for (const [index, number] of a.entries()) {
    const other = b[index] ?? 0;

    if (number !== other) {
      return other - number;
    }
  }

  return 0;
};

/** Picks the highest published patch with English docs for each minor. */
export const selectDocsReleases = async (
  refs: readonly ReleaseRef[],
  published: ReadonlySet<string>,
  listEntries: (commit: string) => Promise<DocsSnapshotEntry[]>
) => {
  const tags = refs
    .values()
    .filter(({ tag }) => published.has(tag))
    .map((ref) => ({
      ...ref,
      numbers: ref.tag.slice(1).split(".").map(Number),
    }))
    .toArray()
    .toSorted((a, b) => compareDescending(a.numbers, b.numbers));

  const minors = Map.groupBy(
    tags,
    ({ numbers }) => `v${numbers.slice(0, 2).join(".")}`
  );

  const releases: DocsSnapshotVersion[] = [];

  for (const [name, candidates] of minors) {
    for (const { commit, tag } of candidates) {
      // Sequential, since each finds the release by the first documented tag.
      // oxlint-disable-next-line no-await-in-loop
      const entries = await listEntries(commit);

      if (entries.some((entry) => entry.path.startsWith("en/"))) {
        releases.push({ commit, entries, name, ref: tag });
        break;
      }
    }
  }

  return releases;
};

/** A Release event can change the stable docs it contributed to the snapshot. */
export const releaseChangesDocs = (
  action: string | undefined,
  release: Release
) => {
  switch (action) {
    case "published":
    case "released": {
      return isPublished(release);
    }

    case "deleted":
    case "unpublished": {
      return !release.prerelease && releaseTag.test(release.tag_name);
    }

    case "prereleased": {
      return releaseTag.test(release.tag_name);
    }

    case "edited": {
      // The tag name or prerelease flag may have changed. The event describes
      // the new state, so reconcile any edit to a non-draft Release.
      return !release.draft;
    }

    default: {
      return false;
    }
  }
};

import type { DocsSnapshot, DocsSnapshotSource } from "#lib/docs-snapshot";

/** A version of the documentation, as the files it has under `docs/`. */
export interface SnapshotFixtureVersion {
  /** Each file's text by its path below `docs/`, such as `en/1-guide.md`. */
  readonly files: Readonly<Record<string, string>>;
  /** `next`, or `vX.Y`. */
  readonly name: string;
  /** The branch or tag: `main`, or `vX.Y.Z`. */
  readonly ref: string;
  /** The reference index's files and directories the version has. */
  readonly sources?: readonly DocsSnapshotSource[];
}

/** A page with a title and a body, as the documentation writes one. */
export const page = (title: string, body = "") =>
  `---\ntitle: ${title}\ndescription: About ${title}.\npublished: 2026-12-01\n---\n\n${body}\n`;

/**
 * What `scripts/fetch-docs.ts` would write for `versions`, given `next` first
 * and then the releases, newest first. A test hands it to `lib/docs.ts` in
 * place of the file, so it needs neither the clone nor the network.
 */
export const createDocsSnapshot = (
  versions: readonly SnapshotFixtureVersion[],
  extra: Partial<DocsSnapshot> = {}
): DocsSnapshot => {
  const texts: Record<string, string> = {};

  return {
    texts,
    imageSizes: {},
    nextTree: "tree",
    versions: versions.map(({ files, name, ref, sources }) => ({
      commit: `${ref}-commit`,
      entries: Object.entries(files).map(([path, text]) => {
        const sha = `${ref}:${path}`;

        texts[sha] = text;

        return { path, sha };
      }),
      name,
      ref,
      sources,
    })),
    ...extra,
  };
};

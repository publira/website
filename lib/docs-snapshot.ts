import path from "node:path";

import type { ReleaseNotesSummary } from "#lib/release-notes";

// What `scripts/fetch-docs.ts` reads from publira/publira's git history before
// a build, and `lib/docs.ts` serves. Node runs the script, so this module
// imports nothing from Next.js.

/** The extensions of the image types the contract allows. */
export const docsImageExtensions = new Set([
  ".avif",
  ".gif",
  ".jpeg",
  ".jpg",
  ".png",
  ".svg",
  ".webp",
]);

/** Where the partial clone and the snapshot are kept, outside version control. */
export const docsDirectory = path.join(process.cwd(), ".docs");

/** Traced into the functions that render docs on request. */
export const docsSnapshotPath = path.join(docsDirectory, "snapshot.json");

export interface DocsSnapshotEntry {
  /** The path below `docs/`, such as `en/1-getting-started.md`. */
  readonly path: string;
  readonly sha: string;
}

/** A file or a directory of the repository that a version has. */
export interface DocsSnapshotSource {
  /** The path from the repository's root, such as `proto/README.md`. */
  readonly path: string;
  readonly type: "blob" | "tree";
}

export interface DocsSnapshotVersion {
  /** The commit the ref pointed at, which the images are loaded from. */
  readonly commit: string;
  /** The files under `docs/`. */
  readonly entries: readonly DocsSnapshotEntry[];
  /**
   * Which of the files and directories the reference index names exist at the
   * commit, so that it links none a release does not have. Absent from a
   * snapshot written before they were looked up.
   */
  readonly sources?: readonly DocsSnapshotSource[];
  /** `next`, or `vX.Y`: the URL segment. */
  readonly name: string;
  /** The branch or tag the version is read from. */
  readonly ref: string;
}

/** A published stable release, documented or not. */
export interface DocsSnapshotRelease extends ReleaseNotesSummary {
  /** When GitHub published it, as an ISO 8601 date and time. */
  readonly publishedAt: string;
  /** The exact tag, such as `v0.10.2`. */
  readonly tag: string;
}

export interface DocsImageSize {
  readonly height: number;
  readonly width: number;
}

export interface DocsSnapshot {
  /** Each image's intrinsic size by blob, or `null` when it cannot be parsed. */
  readonly imageSizes: Readonly<Record<string, DocsImageSize | null>>;
  /** The Git tree of `docs/` at the head of `main`, which `next` serves. */
  readonly nextTree: string;
  /**
   * Every published stable release, in no order, whatever a preview build
   * leaves out of `versions`. Absent from a snapshot written before the list
   * of releases was read.
   */
  readonly releases?: readonly DocsSnapshotRelease[];
  /** Each Markdown file's text by blob. */
  readonly texts: Readonly<Record<string, string>>;
  /**
   * `next`, then the releases, newest first. A preview build has only the
   * newest releases, or only `next` while there is none.
   */
  readonly versions: readonly DocsSnapshotVersion[];
}

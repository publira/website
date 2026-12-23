import {
  appManifestSchemaCacheTag,
  appManifestSchemaRoot,
} from "#lib/app-manifest-schema";
import { docsBranch, docsRepository } from "#lib/docs-path";

export interface PushEvent {
  readonly commits?: readonly {
    readonly added?: readonly string[];
    readonly modified?: readonly string[];
    readonly removed?: readonly string[];
  }[];
  readonly ref?: string;
  readonly repository?: { readonly full_name?: string };
}

/**
 * The cache tags a push to the documentation's repository revalidates. The
 * scheduled check in `app/api/schedules/docs/route.ts` picks up changes to `docs/`.
 */
export const getPushTags = (event: PushEvent) => {
  if (
    event.repository?.full_name !== docsRepository ||
    event.ref !== `refs/heads/${docsBranch}`
  ) {
    return [];
  }

  const paths = (event.commits ?? []).flatMap((commit) => [
    ...(commit.added ?? []),
    ...(commit.modified ?? []),
    ...(commit.removed ?? []),
  ]);

  return paths.some((path) => path.startsWith(appManifestSchemaRoot))
    ? [appManifestSchemaCacheTag]
    : [];
};

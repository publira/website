import { createHmac, timingSafeEqual } from "node:crypto";

import { revalidateTag } from "next/cache";

import {
  appManifestSchemaCacheTag,
  appManifestSchemaRoot,
} from "#lib/app-manifest-schema";
import { docsBranch, docsRepository } from "#lib/docs-path";
import { latestReleaseCacheTag } from "#lib/latest-release";

interface PushEvent {
  readonly commits?: readonly {
    readonly added?: readonly string[];
    readonly modified?: readonly string[];
    readonly removed?: readonly string[];
  }[];
  readonly created?: boolean;
  readonly deleted?: boolean;
  readonly ref?: string;
  readonly repository?: { readonly full_name?: string };
}

interface ReleaseEvent {
  readonly action?: string;
  readonly repository?: { readonly full_name?: string };
}

/**
 * The `release` actions that can change which Release is the latest, which is
 * never a prerelease.
 */
const releaseActions = new Set([
  "deleted",
  "edited",
  "prereleased",
  "published",
  "released",
  "unpublished",
]);

const isSigned = (body: string, signature: string | null) => {
  const secret = process.env.GITHUB_WEBHOOK_SECRET;

  if (!(secret && signature)) {
    return false;
  }

  const expected = Buffer.from(
    `sha256=${createHmac("sha256", secret).update(body).digest("hex")}`
  );

  const actual = Buffer.from(signature);

  return actual.length === expected.length && timingSafeEqual(actual, expected);
};

/** What a push to the documentation's repository changes. */
const getPushChanges = (event: PushEvent) => {
  if (event.repository?.full_name !== docsRepository) {
    return { docs: false, tags: [] };
  }

  if (event.ref === `refs/heads/${docsBranch}`) {
    const paths = (event.commits ?? []).flatMap((commit) => [
      ...(commit.added ?? []),
      ...(commit.modified ?? []),
      ...(commit.removed ?? []),
    ]);

    return {
      docs: paths.some((path) => path.startsWith("docs/")),
      tags: paths.some((path) => path.startsWith(appManifestSchemaRoot))
        ? [appManifestSchemaCacheTag]
        : [],
    };
  }

  return {
    // A release's docs are read from its tag.
    docs: Boolean(
      event.ref?.startsWith("refs/tags/v") && (event.created || event.deleted)
    ),
    tags: [],
  };
};

/** The cache tags a change to a Release of the repository makes stale. */
const getReleaseStaleTags = (event: ReleaseEvent) =>
  event.repository?.full_name === docsRepository &&
  event.action &&
  releaseActions.has(event.action)
    ? [latestReleaseCacheTag]
    : [];

/**
 * Starts a production deployment, which reads the docs again before it builds,
 * through the Deploy Hook whose URL `VERCEL_DEPLOY_HOOK_URL` holds.
 */
const deploy = async () => {
  const url = process.env.VERCEL_DEPLOY_HOOK_URL;

  if (!url) {
    throw new Error("VERCEL_DEPLOY_HOOK_URL is not set");
  }

  const response = await fetch(url, { method: "POST" });

  if (!response.ok) {
    throw new Error(`The Deploy Hook responded with ${response.status}`);
  }
};

/**
 * The `push` and `release` webhooks of publira/publira, which keep `/docs`,
 * the app manifest's schema, and the home page's release current.
 */
const receiveEvent = async (request: Request) => {
  const body = await request.text();

  if (!isSigned(body, request.headers.get("x-hub-signature-256"))) {
    return new Response(null, { status: 401 });
  }

  const event = request.headers.get("x-github-event");

  if (event !== "push" && event !== "release") {
    return new Response(null, { status: 204 });
  }

  // SAFETY: the signature shows GitHub sent the body, as a payload of `event`.
  const { docs, tags } =
    event === "push"
      ? getPushChanges(JSON.parse(body) as PushEvent)
      : {
          docs: false,
          tags: getReleaseStaleTags(JSON.parse(body) as ReleaseEvent),
        };

  for (const tag of tags) {
    revalidateTag(tag, "max");
  }

  if (docs) {
    await deploy();
  }

  return Response.json({ deployed: docs, revalidated: tags });
};

export { receiveEvent as POST };

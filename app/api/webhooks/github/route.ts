import { createHmac, timingSafeEqual } from "node:crypto";

import { revalidateTag } from "next/cache";

import {
  appManifestSchemaCacheTag,
  appManifestSchemaRoot,
} from "#lib/app-manifest-schema";
import { docsBranch, docsRepository } from "#lib/docs-path";
import { releaseChangesDocs } from "#lib/docs-releases";

interface PushEvent {
  readonly commits?: readonly {
    readonly added?: readonly string[];
    readonly modified?: readonly string[];
    readonly removed?: readonly string[];
  }[];
  readonly ref?: string;
  readonly repository?: { readonly full_name?: string };
}

interface ReleaseEvent {
  readonly action?: string;
  readonly release?: Parameters<typeof releaseChangesDocs>[1];
  readonly repository?: { readonly full_name?: string };
}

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
  if (
    event.repository?.full_name !== docsRepository ||
    event.ref !== `refs/heads/${docsBranch}`
  ) {
    return { docs: false, tags: [] };
  }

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
};

const getReleaseChanges = ({ action, release, repository }: ReleaseEvent) => ({
  docs: Boolean(
    repository?.full_name === docsRepository &&
    release &&
    releaseChangesDocs(action, release)
  ),
  tags: [],
});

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
      : getReleaseChanges(JSON.parse(body) as ReleaseEvent);

  for (const tag of tags) {
    revalidateTag(tag, "max");
  }

  if (docs) {
    await deploy();
  }

  return Response.json({ deployed: docs, revalidated: tags });
};

export { receiveEvent as POST };

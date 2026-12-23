import { createHmac, timingSafeEqual } from "node:crypto";

import { revalidateTag } from "next/cache";

import { deploy } from "#lib/deploy-hook";
import { docsRepository } from "#lib/docs-path";
import { releaseChangesDocs } from "#lib/docs-releases";
import { getPushTags } from "#lib/github-events";
import type { PushEvent } from "#lib/github-events";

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

const isDocsRelease = ({ action, release, repository }: ReleaseEvent) =>
  Boolean(
    repository?.full_name === docsRepository &&
    release &&
    releaseChangesDocs(action, release)
  );

/**
 * The `push` and `release` webhooks of publira/publira, which keep the
 * app manifest's schema, the stable docs, and the home page's release current.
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
  const tags =
    event === "push" ? getPushTags(JSON.parse(body) as PushEvent) : [];

  // SAFETY: as above.
  const deployed =
    event === "release" && isDocsRelease(JSON.parse(body) as ReleaseEvent);

  for (const tag of tags) {
    revalidateTag(tag, "max");
  }

  if (deployed) {
    await deploy();
  }

  return Response.json({ deployed, revalidated: tags });
};

export { receiveEvent as POST };

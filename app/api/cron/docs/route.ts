import { createHash, timingSafeEqual } from "node:crypto";

import { getNextDocsTree } from "#lib/docs";
import { deployChangedDocs } from "#lib/docs-tree";

const hash = (value: string) => createHash("sha256").update(value).digest();

/** Vercel sends `CRON_SECRET` with each scheduled request. */
const isAuthorized = (authorization: string | null) => {
  const secret = process.env.CRON_SECRET;

  return Boolean(
    secret &&
    authorization &&
    timingSafeEqual(hash(authorization), hash(`Bearer ${secret}`))
  );
};

/**
 * Refreshes `/docs/next` on the schedule in `vercel.json`, comparing `main`
 * with the snapshot this deployment was built from.
 */
const checkDocs = async (request: Request) => {
  if (!isAuthorized(request.headers.get("authorization"))) {
    return new Response(null, { status: 401 });
  }

  const deployed = await deployChangedDocs(getNextDocsTree());

  return Response.json({ deployed });
};

export { checkDocs as GET };

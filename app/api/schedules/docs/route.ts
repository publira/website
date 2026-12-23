import { getNextDocsTree } from "#lib/docs";
import { deployChangedDocs } from "#lib/docs-tree";

/**
 * Refreshes `/docs/next` on the schedule in `vercel.json`, comparing `main`
 * with the snapshot this deployment was built from. The function's trigger
 * there keeps it private, so only the scheduler can invoke it.
 */
const checkDocs = async () => {
  // Vercel Schedules runs in preview environments too.
  if (process.env.VERCEL_ENV !== "production") {
    return new Response(null, { status: 204 });
  }

  const deployed = await deployChangedDocs(getNextDocsTree());

  return Response.json({ deployed });
};

export { checkDocs as POST };

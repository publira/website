/**
 * Starts a production deployment, which reads the docs again before it builds,
 * through the Deploy Hook whose URL `VERCEL_DEPLOY_HOOK_URL` holds.
 */
export const deploy = async () => {
  const url = process.env.VERCEL_DEPLOY_HOOK_URL;

  if (!url) {
    throw new Error("VERCEL_DEPLOY_HOOK_URL is not set");
  }

  const response = await fetch(url, { method: "POST" });

  if (!response.ok) {
    throw new Error(`The Deploy Hook responded with ${response.status}`);
  }
};

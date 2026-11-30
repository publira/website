import { setTimeout } from "node:timers/promises";

import { cacheLife } from "next/cache";
import { PHASE_PRODUCTION_BUILD } from "next/constants";

import { docsRepository } from "#lib/docs-path";
import { getGitHubToken } from "#lib/github-app";

// The GitHub REST API, which the home page's release and the app manifest's
// schema are read through on request. The docs are read with `git` before a
// build instead (`scripts/fetch-docs.ts`).

// A build reads nothing from the API, whose limit it would spend at every
// deployment, since a remote cache entry does not outlive its deployment.
const isBuilding = process.env.NEXT_PHASE === PHASE_PRODUCTION_BUILD;

/**
 * For a cached component that reads GitHub: in a build, makes it dynamic so
 * Next.js leaves it out of the static shell, and says to read nothing. On
 * request it renders from the remote cache; call `cacheLife` after reading.
 */
export const skipGitHubInBuild = () => {
  if (!isBuilding) {
    return false;
  }

  cacheLife({ expire: 0, revalidate: 0, stale: 0 });

  return true;
};

// GitHub allows 100 concurrent requests, which the instances share.
const maxRequests = 10;
let activeRequests = 0;
const waitingRequests: ((value: null) => void)[] = [];

const acquireRequest = async () => {
  if (activeRequests < maxRequests) {
    activeRequests += 1;

    return;
  }

  const { promise, resolve } = Promise.withResolvers<null>();
  waitingRequests.push(resolve);
  await promise;
};

/** Hands the slot to the next waiting request, if any. */
const releaseRequest = () => {
  const next = waitingRequests.shift();

  if (!next) {
    activeRequests -= 1;

    return;
  }

  return next(null);
};

// Next.js stops a `"use cache: remote"` function after 54 seconds, so the
// retries wait less than that in all.
const maxRetryWait = 45_000;

/**
 * How long GitHub asks to wait before trying again: the secondary rate limit
 * names a wait, doubled per retry so a burst spreads out, and the primary
 * rate limit names when it resets.
 */
const getRetryWait = (response: Response, attempt: number) => {
  // The request that spends the last of the limit succeeds.
  if (response.status !== 403 && response.status !== 429) {
    return 0;
  }

  const retryAfter = Number(response.headers.get("retry-after"));

  if (retryAfter > 0) {
    return retryAfter * 1000 * 2 ** attempt;
  }

  if (response.headers.get("x-ratelimit-remaining") !== "0") {
    return 0;
  }

  const reset = Number(response.headers.get("x-ratelimit-reset")) * 1000;

  return Math.max(reset - Date.now(), 0) + 1000;
};

const requestGitHub = async (
  url: string,
  accept: string,
  attempt = 0,
  waited = 0
): Promise<Response> => {
  const headers = new Headers({
    accept,
    "x-github-api-version": "2022-11-28",
  });

  // Without a token, GitHub allows 60 requests an hour.
  const token = await getGitHubToken(docsRepository);

  if (token) {
    headers.set("authorization", `Bearer ${token}`);
  }

  await acquireRequest();
  let response: Response;

  try {
    // Next.js memoizes a GET during a render, which would answer a retry with
    // the response it retries. A signal opts out.
    const init: RequestInit = { headers };

    if (attempt > 0) {
      init.signal = new AbortController().signal;
    }

    response = await fetch(url, init);
  } finally {
    releaseRequest();
  }

  const wait = getRetryWait(response, attempt);

  if (wait > 0 && waited + wait <= maxRetryWait) {
    await setTimeout(wait);

    return requestGitHub(url, accept, attempt + 1, waited + wait);
  }

  return response;
};

/** A REST endpoint of publira/publira, such as `releases/latest`. */
export const fetchGitHub = (
  endpoint: string,
  accept = "application/vnd.github+json"
) =>
  requestGitHub(
    `https://api.github.com/repos/${docsRepository}/${endpoint}`,
    accept
  );

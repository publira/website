import { createHmac } from "node:crypto";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { POST } from "./route";

const hookUrl = "https://deploy.example/hook";

const repository = { full_name: "publira/publira" };

const deliver = (event: string, body: string) => {
  const signature = createHmac("sha256", "secret").update(body).digest("hex");

  return POST(
    new Request("https://site.example/api/webhooks/github", {
      body,
      headers: {
        "x-github-event": event,
        "x-hub-signature-256": `sha256=${signature}`,
      },
      method: "POST",
    })
  );
};

describe("GitHub webhook", () => {
  beforeEach(() => {
    vi.stubEnv("GITHUB_WEBHOOK_SECRET", "secret");
    vi.stubEnv("VERCEL_DEPLOY_HOOK_URL", hookUrl);
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response());
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("starts nothing for a push that changes the docs", async () => {
    const response = await deliver(
      "push",
      JSON.stringify({
        commits: [{ modified: ["docs/en/index.md"] }],
        ref: "refs/heads/main",
        repository,
      })
    );

    await expect(response.json()).resolves.toStrictEqual({
      deployed: false,
      revalidated: [],
    });
    expect(fetch).not.toHaveBeenCalled();
  });

  it("deploys at once for a published release", async () => {
    const response = await deliver(
      "release",
      JSON.stringify({
        repository,
        action: "published",
        release: {
          draft: false,
          prerelease: false,
          published_at: "2026-12-01T00:00:00Z",
          tag_name: "v1.0.0",
        },
      })
    );

    await expect(response.json()).resolves.toStrictEqual({
      deployed: true,
      revalidated: [],
    });
    expect(fetch).toHaveBeenCalledExactlyOnceWith(hookUrl, { method: "POST" });
  });
});

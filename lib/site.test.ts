import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

describe("getAbsoluteUrl", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("uses the bare production origin for the canonical homepage", async () => {
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "publira.example");
    const { getAbsoluteUrl } = await import("#lib/site");

    expect(getAbsoluteUrl("/")).toBe("https://publira.example");
  });

  it("keeps the locale and page path on the production origin", async () => {
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "publira.example");
    const { getAbsoluteUrl } = await import("#lib/site");

    expect(getAbsoluteUrl("/ja/docs/versions")).toBe(
      "https://publira.example/ja/docs/versions"
    );
  });

  it("keeps paths relative when the production host is unset", async () => {
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", undefined);
    const { getAbsoluteUrl } = await import("#lib/site");

    expect(getAbsoluteUrl("/ja/docs/versions")).toBe("/ja/docs/versions");
  });
});

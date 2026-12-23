import { afterEach, describe, expect, it, vi } from "vitest";

import { GET } from "./route";

describe("scheduled docs check", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it.each([
    ["no authorization", "secret", {}],
    ["another secret", "secret", { authorization: "Bearer wrong" }],
    ["an unset secret", "", { authorization: "Bearer " }],
  ])("rejects a request with %s", async (_case, secret, headers) => {
    vi.stubEnv("CRON_SECRET", secret);
    const fetch = vi.spyOn(globalThis, "fetch");

    const response = await GET(
      new Request("https://site.example/api/cron/docs", { headers })
    );

    expect(response.status).toBe(401);
    expect(fetch).not.toHaveBeenCalled();
  });
});

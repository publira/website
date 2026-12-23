import { afterEach, describe, expect, it, vi } from "vitest";

import { POST } from "./route";

describe("scheduled docs check", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it.each(["preview", "development", undefined])(
    "does nothing when VERCEL_ENV is %s",
    async (environment) => {
      vi.stubEnv("VERCEL_ENV", environment);
      const fetch = vi.spyOn(globalThis, "fetch");

      const response = await POST();

      expect(response.status).toBe(204);
      expect(fetch).not.toHaveBeenCalled();
    }
  );
});

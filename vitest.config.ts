import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    env: {
      GITHUB_APP_ID: "",
      GITHUB_APP_PRIVATE_KEY: "",
      GITHUB_TOKEN: "",
    },
    environment: "node",
    globals: false,
  },
});

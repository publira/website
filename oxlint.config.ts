import { defineConfig } from "oxlint";
import antiSlop from "ultracite/oxlint/anti-slop";
import core from "ultracite/oxlint/core";
import { jsPluginSettings, selectJsPlugins } from "ultracite/oxlint/js-plugins";
import next from "ultracite/oxlint/next";
import nextJsPlugins from "ultracite/oxlint/next/js-plugins";
import react from "ultracite/oxlint/react";
import vitest from "ultracite/oxlint/vitest";

const jsPlugins = selectJsPlugins(["github", "sonarjs", "react-doctor"]);

export default defineConfig({
  extends: [core, react, next, vitest, nextJsPlugins, antiSlop, jsPlugins],
  ignorePatterns: core.ignorePatterns,
  jsPlugins: jsPlugins.jsPlugins,
  overrides: [
    {
      files: ["**/*.{test,spec,cy}.{js,mjs,cjs,jsx,vue,ts,mts,cts,tsx}"],
      rules: {
        "sonarjs/no-empty-test-file": "error",
      },
    },
  ],
  rules: {
    // SonarJS 4.2.3 expects this test-only rule to be scoped by the caller.
    "sonarjs/no-empty-test-file": "off",
    // An effect's early `return;` can't satisfy it without the `return
    // undefined;` that unicorn/no-useless-undefined rejects.
    "sonarjs/no-inconsistent-returns": "off",
  },
  settings: jsPluginSettings,
});

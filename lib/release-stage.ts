/**
 * Where the platform's releases stand, which decides what the site says about
 * using one: `pre` while the newest published release is 0.x, `stable` from
 * 1.0.0 on, and `unknown` when the build read no release.
 */
export type ReleaseStage = "pre" | "stable" | "unknown";

const version = /^(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/u;

/**
 * The stage of `release`, the newest published stable release without its
 * leading `v`, such as `0.10.0`. The build reads it from GitHub Releases, so a
 * tag, a prerelease, or a commit on `main` does not move the stage; only a
 * published release does. Anything that is not such a version is `unknown`,
 * so the site claims nothing it has not read.
 */
export const getReleaseStage = (release: string | null): ReleaseStage => {
  if (!(release && version.test(release))) {
    return "unknown";
  }

  return release.startsWith("0.") ? "pre" : "stable";
};

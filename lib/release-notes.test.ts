import { describe, expect, it } from "vitest";

import { summarizeReleaseNotes } from "#lib/release-notes";

const changes = [
  "## What's Changed",
  "* feat(console): add the calendar by @someone in https://github.com/publira/publira/pull/10",
  "* fix(server): escape the redirect target by @someone in https://github.com/publira/publira/pull/11",
  "",
  "## New Contributors",
  "* @someone made their first contribution in https://github.com/publira/publira/pull/10",
  "",
  "**Full Changelog**: https://github.com/publira/publira/compare/v1.2.2...v1.2.3",
].join("\n");

describe(summarizeReleaseNotes, () => {
  it("reads the changes an operator has to act on by their titles", () => {
    const notes = [
      "## Upgrade notes",
      "",
      "### feat(server): require PUBLIRA_EXAMPLE_KEY (#4000)",
      "",
      "Set `PUBLIRA_EXAMPLE_KEY` before the processes start.",
      "",
      "```sh",
      "## not a heading",
      "### nor this",
      "```",
      "",
      "### feat(edge): forward the client address (#4100)",
      "",
      changes,
    ].join("\n");

    expect(summarizeReleaseNotes(notes)).toStrictEqual({
      advisories: [],
      changes: 2,
      upgradeNotes: [
        "feat(server): require PUBLIRA_EXAMPLE_KEY",
        "feat(edge): forward the client address",
      ],
    });
  });

  it("tells a release that asks nothing from one without upgrade notes", () => {
    const nothing =
      "## Upgrade notes\n\nNo change in this release asks anything of an operator beyond the steps of upgrading.\n";

    expect(summarizeReleaseNotes(`${nothing}\n${changes}`)).toMatchObject({
      changes: 2,
      upgradeNotes: [],
    });

    expect(summarizeReleaseNotes(changes)).toMatchObject({
      changes: 2,
      upgradeNotes: null,
    });
  });

  it("names each advisory the notes cite once", () => {
    const notes = [
      "## Upgrade notes",
      "",
      "### fix(server): escape the redirect target (#11)",
      "",
      "Fixes GHSA-ABCD-1234-wxyz (cve-2026-12345). See GHSA-abcd-1234-wxyz.",
    ].join("\r\n");

    expect(summarizeReleaseNotes(notes).advisories).toStrictEqual([
      "GHSA-abcd-1234-wxyz",
      "CVE-2026-12345",
    ]);
  });

  it.each([null, undefined, "", "Released by hand, with no sections."])(
    "claims nothing of notes that are missing or written another way: %j",
    (body) => {
      expect(summarizeReleaseNotes(body)).toStrictEqual({
        advisories: [],
        changes: null,
        upgradeNotes: null,
      });
    }
  );
});

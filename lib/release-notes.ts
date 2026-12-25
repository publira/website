// What a release's notes say at a glance, read from the body publira/publira
// publishes with each GitHub Release: its upgrade notes, then the list GitHub
// generates under "What's Changed". Node runs this for the fetch script, so
// the module imports nothing from Next.js.

/** What the list of releases shows of one release's notes. */
export interface ReleaseNotesSummary {
  /** The GitHub and CVE advisory ids the notes name, each once. */
  readonly advisories: readonly string[];
  /** How many changes the notes list, or `null` when they list none. */
  readonly changes: number | null;
  /**
   * The titles of the changes an operator has to act on, none when the notes
   * say there is nothing to do, or `null` when they have no upgrade notes.
   */
  readonly upgradeNotes: readonly string[] | null;
}

const fence = /^(?:```|~~~)/u;
const listItem = /^[*-] +\S/u;
const pullRequest = / \(#\d+\)$/u;
const advisory = /\b(?:GHSA(?:-[\da-z]{4}){3}|CVE-\d{4}-\d{4,})\b/giu;

const sectionMark = "## ";
const noteMark = "### ";
const upgradeNotesTitle = "upgrade notes";
const changesTitle = "what's changed";

/** The text of a heading line at `mark`'s level, or `null` for another line. */
const readHeading = (line: string, mark: string) =>
  line.startsWith(mark) ? line.slice(mark.length).trim() : null;

/** The body's lines by the `##` section they stand in, outside code fences. */
const readSections = (body: string) => {
  const sections = new Map<string, string[]>();
  let lines: string[] | undefined;
  let fenced = false;

  for (const line of body.split(/\r?\n/u)) {
    if (fence.test(line)) {
      fenced = !fenced;
    } else if (!fenced) {
      const title = readHeading(line, sectionMark);

      if (title === null) {
        lines?.push(line);
      } else {
        lines = [];
        // GitHub writes the apostrophe either way.
        sections.set(title.toLowerCase().replaceAll("’", "'"), lines);
      }
    }
  }

  return sections;
};

/** Advisory ids as they are written: `GHSA-` in lower case, `CVE-` in upper. */
const normalizeAdvisory = (id: string) =>
  id.toUpperCase().startsWith("CVE-")
    ? id.toUpperCase()
    : `GHSA${id.slice("GHSA".length).toLowerCase()}`;

/**
 * Summarizes a release's notes. Notes that are missing, or written another
 * way than the release workflow writes them, summarize to nothing rather than
 * to a guess.
 */
export const summarizeReleaseNotes = (
  body: string | null | undefined
): ReleaseNotesSummary => {
  if (!body) {
    return { advisories: [], changes: null, upgradeNotes: null };
  }

  const sections = readSections(body);
  const upgrade = sections.get(upgradeNotesTitle);

  const changes = sections
    .get(changesTitle)
    ?.filter((line) => listItem.test(line));

  return {
    advisories: [...new Set(body.match(advisory)?.map(normalizeAdvisory))],
    changes: changes && changes.length > 0 ? changes.length : null,
    upgradeNotes:
      upgrade?.flatMap((line) => {
        const title = readHeading(line, noteMark);

        return title ? [title.replace(pullRequest, "").trim()] : [];
      }) ?? null,
  };
};

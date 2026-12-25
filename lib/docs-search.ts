// The search of one version's documentation in one language, as the browser
// runs it over the index the build wrote. It imports nothing from Next.js or
// the server, so the same code is tested without either.

/** A page of the index: where it is, and how its article titles it. */
export interface DocsSearchPage {
  /** The language of the article, where it is not the reader's. */
  readonly language?: string;
  /** The URL below the version, such as `console/selling-episodes`. */
  readonly path: string;
  readonly title: string;
}

/** A section of a page: the page's position, the heading's id and text, the body. */
export type DocsSearchSection = readonly [
  page: number,
  id: string,
  heading: string,
  body: string,
];

/** Every section of a version's pages in one locale. */
export interface DocsSearchIndex {
  readonly pages: readonly DocsSearchPage[];
  readonly sections: readonly DocsSearchSection[];
}

/** A stretch of an excerpt, and whether the query matched it. */
export interface DocsSearchExcerptPart {
  readonly match: boolean;
  readonly text: string;
}

export interface DocsSearchResult {
  /** The text around the first match in the body, or the start of the body. */
  readonly excerpt: readonly DocsSearchExcerptPart[];
  /** The section's heading, or nothing for the part before the first one. */
  readonly heading: string;
  /** The heading's id, or nothing for the page itself. */
  readonly id: string;
  readonly page: DocsSearchPage;
}

/** How many results a query shows. */
export const docsSearchLimit = 20;

/** How much of the body an excerpt shows on each side of a match. */
// How much of a body an excerpt shows, in characters, and how much of that
// may come before the first match: little, so that the match is still in
// sight where a narrow screen cuts the excerpt to two short lines.
const excerptLength = 120;
const excerptLead = 24;

// What a match is worth by where it is found. A heading says what a section
// is about, a title what its page is about, and a body only mentions.
const headingWeight = 8;
const titleWeight = 4;
const bodyWeight = 1;

/**
 * Text as the search compares it: compatibility forms folded together, so a
 * full-width letter or a half-width kana matches its ordinary form, and case
 * folded, so `publira_database_url` finds the variable.
 */
const fold = (text: string) => text.normalize("NFKC").toLowerCase();

const has = (text: string, term: string) => text.includes(term);

/**
 * The terms of a query, split at white space. Chinese and Japanese are
 * written without spaces, so a term is matched anywhere in the text rather
 * than as a word of its own.
 */
export const getSearchTerms = (query: string) => [
  ...new Set(fold(query).split(/\s+/u).filter(Boolean)),
];

/**
 * `characters` in the groups that fold the same alone as in the whole text.
 * Folding can join neighbors, such as a half-width `ｶ` and the voiced mark
 * after it, so a character stays with the ones before it as long as the two
 * fold differently together than apart.
 */
const getFoldedGroups = (characters: readonly string[]) => {
  const groups: { end: number; folded: string; start: number }[] = [];
  let source = "";

  for (const [index, character] of characters.entries()) {
    const alone = fold(character);
    const joined = fold(source + character);
    const last = groups.at(-1);

    if (last && joined !== last.folded + alone) {
      source += character;
      last.end = index + 1;
      last.folded = joined;
    } else {
      source = character;
      groups.push({ end: index + 1, folded: alone, start: index });
    }
  }

  return groups;
};

/**
 * Where each term first stands in `text`, in the characters of `text` itself.
 * Folding can change a string's length, so each UTF-16 code unit of the folded
 * text, the unit `indexOf` and `length` count in, is traced to its group.
 */
const findMatches = (text: string, terms: readonly string[]) => {
  const groups = getFoldedGroups([...text]);
  const folded = groups.map((group) => group.folded).join("");

  const units = groups.flatMap((group) =>
    Array.from({ length: group.folded.length }, () => group)
  );

  return terms.flatMap((term) => {
    const at = folded.indexOf(term);
    const first = units[at];
    const last = units[at + term.length - 1];

    return first && last ? [{ end: last.end, start: first.start }] : [];
  });
};

/** The body around its first match, with every term's first match marked. */
const getExcerpt = (
  body: string,
  terms: readonly string[]
): DocsSearchExcerptPart[] => {
  const matches = findMatches(body, terms).toSorted(
    (a, b) => a.start - b.start
  );

  const characters = [...body];
  const [first] = matches;
  const lead = Math.max(0, (first?.start ?? 0) - excerptLead);

  // Starts at a word where the text before the match has a space.
  const space = lead > 0 ? characters.indexOf(" ", lead) : (first?.start ?? 0);

  const from = space >= 0 && space < (first?.start ?? 0) ? space + 1 : lead;
  const to = Math.min(characters.length, from + excerptLength);
  const parts: DocsSearchExcerptPart[] = [];
  let position = from;

  const push = (end: number, match: boolean) => {
    if (end > position) {
      parts.push({ match, text: characters.slice(position, end).join("") });
      position = end;
    }
  };

  if (from > 0) {
    parts.push({ match: false, text: "…" });
  }

  for (const { end, start } of matches) {
    if (start >= position && end <= to) {
      push(start, false);
      push(end, true);
    }
  }

  push(to, false);

  if (to < characters.length) {
    parts.push({ match: false, text: "…" });
  }

  return parts;
};

/**
 * The sections that have every term of `query` in their page's title, their
 * heading, or their body, the ones it names in a heading first. Each section
 * is a result of its own, so a page is found at the part that answers.
 */
export const searchDocs = (
  index: DocsSearchIndex,
  query: string,
  limit = docsSearchLimit
): DocsSearchResult[] => {
  const terms = getSearchTerms(query);

  if (terms.length === 0) {
    return [];
  }

  const scored = index.sections.flatMap(([at, id, heading, body], order) => {
    const page = index.pages[at];

    if (!page) {
      return [];
    }

    const title = fold(page.title);
    const foldedHeading = fold(heading);
    const foldedBody = fold(body);
    let score = 0;

    for (const term of terms) {
      const inHeading = has(foldedHeading, term);
      const inBody = has(foldedBody, term);
      // A page's title stands for the part before its first heading.
      const inTitle = has(title, term);

      if (!(inHeading || inBody || inTitle)) {
        return [];
      }

      score +=
        (inHeading ? headingWeight : 0) +
        (inTitle ? titleWeight / (id ? 2 : 1) : 0) +
        (inBody ? bodyWeight : 0);
    }

    return [{ body, heading, id, order, page, score }];
  });

  return scored
    .toSorted((a, b) => b.score - a.score || a.order - b.order)
    .slice(0, limit)
    .map(({ body, heading, id, page }) => ({
      excerpt: getExcerpt(body, terms),
      heading,
      id,
      page,
    }));
};

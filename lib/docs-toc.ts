import type { DocsHeading } from "#lib/docs-headings";

/** A section of an article, and the sections directly inside it. */
export interface DocsTocItem {
  readonly children: readonly DocsTocItem[];
  /** The `id` the rendered heading has, which a fragment names. */
  readonly id: string;
  /** The heading as the article words it. */
  readonly text: string;
}

// The levels the list shows: an article's sections and their parts. The title
// is the page's `<h1>`, and anything deeper is a detail of its part.
const sectionDepth = 2;
const partDepth = 3;

/**
 * The sections of an article as a nested list, from the headings it renders.
 * The ids are the rendered ones, so a repeated heading keeps the suffix that
 * tells it apart and a translated one keeps its own characters. A part that
 * comes before any section stands at the top level rather than being lost.
 */
export const getDocsToc = (
  headings: readonly DocsHeading[]
): readonly DocsTocItem[] => {
  const sections: { children: DocsTocItem[]; id: string; text: string }[] = [];
  let open = false;

  for (const { depth, id, text } of headings) {
    if (id && text && (depth === sectionDepth || depth === partDepth)) {
      const item = { children: [], id, text };
      const parent = depth === partDepth && open ? sections.at(-1) : undefined;

      if (parent) {
        parent.children.push(item);
      } else {
        sections.push(item);
        open = depth === sectionDepth;
      }
    }
  }

  return sections;
};

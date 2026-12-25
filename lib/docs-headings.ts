import { compile } from "@mdx-js/mdx";
import rehypeSlug from "rehype-slug";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";

// The plugins that decide which headings a docs page has and what their ids
// are. `DocsContent` renders with them and `getMarkdownHeadings` reads with
// them, so a link to a heading names an id the page really has.
export const docsRemarkPlugins = [remarkFrontmatter, remarkGfm];
export const docsRehypePlugins = [rehypeSlug];

export interface DocsHeading {
  /** 1 for an `<h1>` to 6 for an `<h6>`. */
  readonly depth: number;
  /** The `id` the rendered heading has. */
  readonly id: string;
  /** The heading as a reader sees it, inline code and emphasis included. */
  readonly text: string;
}

interface HtmlNode {
  children?: HtmlNode[];
  properties?: { id?: unknown };
  tagName?: string;
  type: string;
  value?: string;
}

/** The text a node shows, out of the elements it is marked up with. */
const getNodeText = (node: HtmlNode): string =>
  node.type === "text"
    ? (node.value ?? "")
    : (node.children ?? []).map(getNodeText).join("");

const headingDepths = new Map([
  ["h1", 1],
  ["h2", 2],
  ["h3", 3],
  ["h4", 4],
  ["h5", 5],
  ["h6", 6],
]);

/** Collects the headings of the tree, after `rehype-slug` gave them their ids. */
const rehypeCollectHeadings =
  (headings: DocsHeading[]) => () => (root: HtmlNode) => {
    const visit = (node: HtmlNode) => {
      const depth = headingDepths.get(node.tagName ?? "");

      if (depth) {
        headings.push({
          depth,
          id: String(node.properties?.id ?? ""),
          text: getNodeText(node).trim(),
        });
      }

      for (const child of node.children ?? []) {
        visit(child);
      }
    };

    visit(root);
  };

const readHeadings = async (markdown: string) => {
  const headings: DocsHeading[] = [];

  await compile(markdown, {
    format: "md",
    rehypePlugins: [...docsRehypePlugins, rehypeCollectHeadings(headings)],
    remarkPlugins: docsRemarkPlugins,
  });

  return headings;
};

export interface DocsSection {
  /** The text under the heading, up to the next one, code included. */
  readonly body: string;
  /** The heading as a reader sees it, or nothing before the first heading. */
  readonly heading: string;
  /** The `id` the rendered heading has, or nothing before the first one. */
  readonly id: string;
}

/** A section while its text is being gathered, piece by piece. */
interface CollectedSection {
  body: string[];
  heading: string;
  id: string;
}

// The elements that end a line of text. A link or a code span inside a
// sentence does not, which matters where words are written without spaces.
const blockTags = new Set([
  "blockquote",
  "br",
  "dd",
  "div",
  "dt",
  "li",
  "p",
  "pre",
  "td",
  "th",
  "tr",
]);

/**
 * Collects the text of the tree by the heading it stands under. Each block
 * ends a word, so that the cells of a table or the items of a list do not run
 * together.
 */
const rehypeCollectSections =
  (sections: CollectedSection[]) => () => (root: HtmlNode) => {
    let current: CollectedSection = { body: [], heading: "", id: "" };

    sections.push(current);

    const visit = (node: HtmlNode) => {
      if (headingDepths.get(node.tagName ?? "")) {
        current = {
          body: [],
          heading: getNodeText(node).trim(),
          id: String(node.properties?.id ?? ""),
        };

        sections.push(current);

        return;
      }

      if (node.type === "text") {
        current.body.push(node.value ?? "");
      }

      for (const child of node.children ?? []) {
        visit(child);
      }

      if (blockTags.has(node.tagName ?? "")) {
        current.body.push(" ");
      }
    };

    visit(root);
  };

const readSections = async (markdown: string): Promise<DocsSection[]> => {
  const sections: CollectedSection[] = [];

  await compile(markdown, {
    format: "md",
    rehypePlugins: [...docsRehypePlugins, rehypeCollectSections(sections)],
    remarkPlugins: docsRemarkPlugins,
  });

  return sections.flatMap(({ body, heading, id }) => {
    const text = body.join("").replaceAll(/\s+/gu, " ").trim();

    // The part before the first heading is a section only when it says
    // something.
    return heading || text ? [{ body: text, heading, id }] : [];
  });
};

const sectionsCache = new Map<string, Promise<readonly DocsSection[]>>();

/**
 * A docs page's Markdown as the sections a reader can be sent to: the text
 * before the first heading, then each heading with the text under it, in
 * document order and with the ids the page renders.
 */
export const getMarkdownSections = (markdown: string) => {
  const cached = sectionsCache.get(markdown);

  if (cached) {
    return cached;
  }

  const sections = readSections(markdown);
  sectionsCache.set(markdown, sections);

  return sections;
};

const headingsCache = new Map<string, Promise<readonly DocsHeading[]>>();

/** The headings of a docs page's Markdown in document order, as it renders. */
export const getMarkdownHeadings = (markdown: string) => {
  const cached = headingsCache.get(markdown);

  if (cached) {
    return cached;
  }

  const headings = readHeadings(markdown);
  headingsCache.set(markdown, headings);

  return headings;
};

/**
 * The fragment that reaches, in the article `served`, the heading that has
 * `id` in the article `source` it is a translation of, or is.
 *
 * A translation keeps the outline of its source and words each heading in its
 * own language, so the heading stands at the same position in both. `null`
 * when `source` has no heading with `id`, or the outlines differ and a
 * position no longer says which heading is meant.
 */
export const getHeadingFragment = async (
  source: string,
  served: string,
  id: string
) => {
  const [sourceHeadings, servedHeadings] = await Promise.all([
    getMarkdownHeadings(source),
    getMarkdownHeadings(served),
  ]);

  const index = sourceHeadings.findIndex((heading) => heading.id === id);

  const sameOutline =
    sourceHeadings.length === servedHeadings.length &&
    sourceHeadings.every(
      (heading, position) => heading.depth === servedHeadings[position]?.depth
    );

  const target = sameOutline ? servedHeadings[index]?.id : undefined;

  return target ? encodeURIComponent(target) : null;
};

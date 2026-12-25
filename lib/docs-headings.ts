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

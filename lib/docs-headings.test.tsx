// @vitest-environment jsdom

import { evaluate } from "@mdx-js/mdx";
import { cleanup, render, screen } from "@testing-library/react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import { afterEach, describe, expect, it } from "vitest";

import {
  docsRehypePlugins,
  docsRemarkPlugins,
  getHeadingFragment,
  getMarkdownHeadings,
} from "#lib/docs-headings";
import { getDocsToc } from "#lib/docs-toc";

const article = (...headings: string[]) =>
  [
    "---",
    "title: Monitoring",
    "description: What to watch",
    "published: 2026-12-01",
    "---",
    "",
    ...headings.flatMap((heading) => [heading, "", "A paragraph.", ""]),
  ].join("\n");

// Two sections share the text of a heading, so that a fragment can name a
// heading that exists and is still the wrong one.
const english = article(
  "## Health checks",
  "### Probing",
  "## Logs",
  "### What to alert on",
  "## Metrics",
  "### Probing"
);

const japanese = article(
  "## ヘルスチェック",
  "### プローブ",
  "## ログ",
  "### アラートを設定するログ",
  "## メトリクス",
  "### プローブ"
);

// A translation from before its source gained the first section's part, in
// which every position after it holds another heading.
const outdated = article(
  "## ヘルスチェック",
  "## ログ",
  "### アラートを設定するログ",
  "## メトリクス",
  "### プローブ"
);

/** Renders an article with the plugins `DocsContent` gives its headings. */
const renderArticle = async (markdown: string) => {
  const { default: Content } = await evaluate(markdown, {
    Fragment,
    jsx,
    jsxs,
    format: "md",
    rehypePlugins: docsRehypePlugins,
    remarkPlugins: docsRemarkPlugins,
  });

  render(<Content />);
};

/** The element a link with the fragment ends at, as a browser finds it. */
const followFragment = (fragment: string | null) => {
  const { hash } = new URL(`#${fragment ?? ""}`, "https://www.publira.dev");

  return document.querySelector(`[id="${decodeURIComponent(hash.slice(1))}"]`);
};

const getHeading = (name: string, position: number) =>
  screen.getAllByRole("heading", { name })[position] ?? null;

describe(getHeadingFragment, () => {
  afterEach(cleanup);

  it.each([
    ["health-checks", "ヘルスチェック", 0],
    ["what-to-alert-on", "アラートを設定するログ", 0],
    ["probing", "プローブ", 0],
    ["probing-1", "プローブ", 1],
  ])(
    "reaches the heading of %s in the rendered translation",
    async (id, name, position) => {
      await renderArticle(japanese);

      const fragment = await getHeadingFragment(english, japanese, id);

      expect(fragment).toMatch(/^[\w%-]+$/u);
      expect(followFragment(fragment)).toBe(getHeading(name, position));
    }
  );

  it.each([
    ["health-checks", "Health checks", 0],
    ["what-to-alert-on", "What to alert on", 0],
    ["probing-1", "Probing", 1],
  ])(
    "reaches the heading of %s in the rendered source article, which a locale without a translation reads",
    async (id, name, position) => {
      await renderArticle(english);

      const fragment = await getHeadingFragment(english, english, id);

      expect(fragment).toBe(id);
      expect(followFragment(fragment)).toBe(getHeading(name, position));
    }
  );

  it("names no heading of a translation with another outline", async () => {
    await expect(
      getHeadingFragment(english, outdated, "what-to-alert-on")
    ).resolves.toBeNull();
  });

  it("names no heading the source article does not have", async () => {
    await expect(
      getHeadingFragment(english, japanese, "tracing")
    ).resolves.toBeNull();
  });
});

describe(getMarkdownHeadings, () => {
  it("lists the headings of the body, not the frontmatter, with their ids", async () => {
    await expect(getMarkdownHeadings(english)).resolves.toStrictEqual([
      { depth: 2, id: "health-checks", text: "Health checks" },
      { depth: 3, id: "probing", text: "Probing" },
      { depth: 2, id: "logs", text: "Logs" },
      { depth: 3, id: "what-to-alert-on", text: "What to alert on" },
      { depth: 2, id: "metrics", text: "Metrics" },
      { depth: 3, id: "probing-1", text: "Probing" },
    ]);
  });

  it("reads a heading's text out of its inline code and emphasis", async () => {
    await expect(
      getMarkdownHeadings(
        article("## Setting `PUBLIRA_DATABASE_URL`", "### The *first* run")
      )
    ).resolves.toStrictEqual([
      {
        depth: 2,
        id: "setting-publira_database_url",
        text: "Setting PUBLIRA_DATABASE_URL",
      },
      { depth: 3, id: "the-first-run", text: "The first run" },
    ]);
  });
});

describe(getDocsToc, () => {
  afterEach(cleanup);

  it("nests each part under its section and tells repeated headings apart", async () => {
    const toc = getDocsToc(await getMarkdownHeadings(english));

    expect(toc).toStrictEqual([
      {
        children: [{ children: [], id: "probing", text: "Probing" }],
        id: "health-checks",
        text: "Health checks",
      },
      {
        children: [
          { children: [], id: "what-to-alert-on", text: "What to alert on" },
        ],
        id: "logs",
        text: "Logs",
      },
      {
        children: [{ children: [], id: "probing-1", text: "Probing" }],
        id: "metrics",
        text: "Metrics",
      },
    ]);
  });

  it("names the ids the rendered translation has, in its own characters", async () => {
    await renderArticle(japanese);

    const toc = getDocsToc(await getMarkdownHeadings(japanese));
    const items = toc.flatMap((item) => [item, ...item.children]);

    expect(items.map(({ id }) => id)).toStrictEqual([
      "ヘルスチェック",
      "プローブ",
      "ログ",
      "アラートを設定するログ",
      "メトリクス",
      "プローブ-1",
    ]);

    for (const { id, text } of items) {
      const heading = followFragment(encodeURIComponent(id));

      expect(heading?.textContent).toBe(text);
    }
  });

  it("leaves out the title and the levels below a part", async () => {
    const toc = getDocsToc(
      await getMarkdownHeadings(
        article(
          "# Title",
          "### Before any section",
          "## Section",
          "#### Detail"
        )
      )
    );

    expect(toc).toStrictEqual([
      { children: [], id: "before-any-section", text: "Before any section" },
      { children: [], id: "section", text: "Section" },
    ]);
  });

  it("is empty for an article without sections", async () => {
    await expect(
      getMarkdownHeadings(article()).then(getDocsToc)
    ).resolves.toStrictEqual([]);
  });
});

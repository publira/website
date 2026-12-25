import { describe, expect, it } from "vitest";

import { provideDocsSnapshot } from "#lib/docs";
import { getSearchTerms, searchDocs } from "#lib/docs-search";
import type { DocsSearchResult } from "#lib/docs-search";
import { getDocsSearchIndex } from "#lib/docs-search-index";
import { createDocsSnapshot, page } from "#lib/testing/docs-snapshot";

const selling = "4-console/4-selling-episodes.md";
const installing = "2-deployments/2-installing.md";

const english = {
  [`en/${installing}`]: page(
    "Installing",
    [
      "Write the settings first.",
      "",
      "## Environment variables",
      "",
      "| Variable | Meaning |",
      "| --- | --- |",
      "| `PUBLIRA_DATABASE_URL` | Where the database is |",
      "| `PUBLIRA_IMAGE_TAG` | The release to run |",
      "",
      "```sh",
      "publiractl migrate up",
      "```",
    ].join("\n")
  ),
  [`en/${selling}`]: page(
    "Selling episodes",
    [
      "## Refunds",
      "",
      "A refund returns the payment to the reader.",
      "",
      "### Refunding from the console",
      "",
      "Open the purchase and choose **Refund**.",
      "",
      "## Disputes",
      "",
      "A dispute is not a refund.",
    ].join("\n")
  ),
};

const japanese = {
  [`ja/${selling}`]: page(
    "エピソードの販売",
    [
      "## 返金",
      "",
      "返金すると、支払いは読者に戻ります。",
      "",
      "### 管理画面からの返金",
      "",
      "購入を開き、**返金**を選びます。",
      "",
      "## 異議申し立て",
      "",
      "異議申し立てはＳｔｒｉｐｅから届きます。",
    ].join("\n")
  ),
};

provideDocsSnapshot(
  createDocsSnapshot([
    { files: { ...english, ...japanese }, name: "next", ref: "main" },
    { files: { ...english, ...japanese }, name: "v1.2", ref: "v1.2.3" },
    {
      files: {
        [`en/${installing}`]: page("Installing", "## Before 1.2\n\nOld."),
      },
      name: "v1.1",
      ref: "v1.1.0",
    },
  ])
);

const search = async (version: string, locale: "en" | "ja", query: string) => {
  const index = await getDocsSearchIndex(version, locale);

  if (!index) {
    throw new Error(`No index of ${version}`);
  }

  return searchDocs(index, query);
};

const summarize = (results: readonly DocsSearchResult[]) =>
  results.map(({ heading, id, page: { path } }) => [path, id, heading]);

const getExcerpt = (result: DocsSearchResult | undefined) =>
  result?.excerpt
    .map(({ match, text }) => (match ? `[${text}]` : text))
    .join("");

describe(searchDocs, () => {
  it("finds a Japanese refund procedure by its section, headings first", async () => {
    const results = await search("v1.2", "ja", "返金");

    expect(summarize(results)).toStrictEqual([
      ["console/selling-episodes", "返金", "返金"],
      ["console/selling-episodes", "管理画面からの返金", "管理画面からの返金"],
    ]);

    expect(getExcerpt(results[0])).toBe(
      "[返金]すると、支払いは読者に戻ります。"
    );
  });

  it("finds a translated heading and leads to the id the translation renders", async () => {
    const [result] = await search("v1.2", "ja", "異議申し立て");

    expect(result).toMatchObject({
      heading: "異議申し立て",
      id: "異議申し立て",
      page: { path: "console/selling-episodes", title: "エピソードの販売" },
    });
  });

  it("finds an exact environment variable whatever its case, inside a table", async () => {
    const results = await search("v1.2", "en", "publira_database_url");

    expect(summarize(results)).toStrictEqual([
      [
        "deployments/installing",
        "environment-variables",
        "Environment variables",
      ],
    ]);

    expect(getExcerpt(results[0])).toContain("[PUBLIRA_DATABASE_URL] Where");
  });

  it("finds a command inside a code block", async () => {
    const results = await search("v1.2", "en", "migrate up");

    expect(summarize(results)).toStrictEqual([
      [
        "deployments/installing",
        "environment-variables",
        "Environment variables",
      ],
    ]);
  });

  it("matches full-width letters against the ordinary ones a reader types", async () => {
    const results = await search("v1.2", "ja", "stripe");

    expect(summarize(results)).toStrictEqual([
      ["console/selling-episodes", "異議申し立て", "異議申し立て"],
    ]);

    expect(getExcerpt(results[0])).toContain("[Ｓｔｒｉｐｅ]");
  });

  it("serves the English article of a page a locale has no translation of, marked as English", async () => {
    const results = await search("v1.2", "ja", "PUBLIRA_IMAGE_TAG");

    expect(results).toHaveLength(1);

    expect(results[0]?.page).toStrictEqual({
      language: "en",
      path: "deployments/installing",
      title: "Installing",
    });

    await expect(search("v1.2", "en", "refund")).resolves.toHaveLength(3);

    const [translated] = await search("v1.2", "ja", "返金");

    expect(translated?.page.language).toBeUndefined();
  });

  it("searches the version it is asked for and no other", async () => {
    await expect(search("v1.1", "en", "refund")).resolves.toStrictEqual([]);

    await expect(search("v1.1", "en", "before")).resolves.toMatchObject([
      { id: "before-12", page: { path: "deployments/installing" } },
    ]);

    await expect(search("v1.2", "en", "before 1.2")).resolves.toStrictEqual([]);
    await expect(getDocsSearchIndex("v9.9", "en")).resolves.toBeNull();
  });

  it("wants every word in the same section, and says nothing of an empty query", async () => {
    await expect(search("v1.2", "en", "refund console")).resolves.toMatchObject(
      [{ id: "refunding-from-the-console" }]
    );

    await expect(
      search("v1.2", "en", "refund kubernetes")
    ).resolves.toStrictEqual([]);

    await expect(search("v1.2", "en", "   ")).resolves.toStrictEqual([]);
  });

  it("finds a page by its title at the part before its first heading", async () => {
    const [first] = await search("v1.2", "en", "installing");

    expect(first).toMatchObject({
      heading: "",
      id: "",
      page: { path: "deployments/installing" },
    });

    expect(getExcerpt(first)).toBe("Write the settings first.");
  });
});

describe("excerpts", () => {
  it("starts an excerpt at a word shortly before the match, and marks what was cut", () => {
    const before = "one two three four five six seven eight nine ten eleven";
    const after = " and then a long tail of words".repeat(8);

    const [result] = searchDocs(
      {
        pages: [{ path: "long", title: "Long" }],
        sections: [[0, "", "", `${before} NEEDLE${after}`]],
      },
      "needle"
    );

    expect(getExcerpt(result)?.slice(0, 32)).toBe(
      "…eight nine ten eleven [NEEDLE] "
    );
    expect(getExcerpt(result)?.endsWith("…")).toBeTruthy();
  });

  it("marks the match itself after characters of two code units", () => {
    const [result] = searchDocs(
      {
        pages: [{ path: "emoji", title: "Emoji" }],
        sections: [[0, "", "", "🚀🚀 needle 𠮷野家 tail"]],
      },
      "needle 野家"
    );

    expect(getExcerpt(result)).toBe("🚀🚀 [needle] 𠮷[野家] tail");
  });

  it.each([
    ["half-width kana with a voiced mark", "ｶﾞｲﾄﾞ", "ガイド"],
    ["a letter and a combining accent", "cafe\u0301", "café"],
    ["Korean letters typed apart", "ㄱㅏ", "가"],
  ])("finds and marks %s in a long section", (_, written, query) => {
    const [result] = searchDocs(
      {
        pages: [{ path: "long", title: "Long" }],
        sections: [
          [0, "", "", `${"word ".repeat(80)}${written} ${"tail ".repeat(80)}`],
        ],
      },
      query
    );

    expect(getExcerpt(result)).toContain(` [${written}] `);
  });
});

describe(getSearchTerms, () => {
  it("folds case and width and drops repeats", () => {
    expect(getSearchTerms("  Refund　ＲＥＦＵＮＤ  返金 ")).toStrictEqual([
      "refund",
      "返金",
    ]);
  });
});

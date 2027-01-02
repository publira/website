// @vitest-environment jsdom

import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import type { AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { DocsSearchDialog } from "#components/docs-search-dialog";
import type { DocsSearchLabels } from "#components/docs-search-dialog";
import { ClientMessagesProvider } from "#i18n/client";
import type { DocsSearchIndex } from "#lib/docs-search";
import { installDialogMethods } from "#lib/testing/dialog";

const labels: DocsSearchLabels = {
  close: "Close the search",
  english: "In English",
  error: "The search index could not be loaded.",
  hint: "Type what you are looking for.",
  inputLabel: "Search v1.2",
  loading: "Loading the index of v1.2…",
  noResults: "Nothing in v1.2 has all of “{query}”.",
  open: "Search",
  openLabel: "Search the documentation",
  page: "The page itself",
  placeholder: "A task, a setting, an identifier",
  results: "Sections found: {count}",
  resultsLabel: "Sections found",
  retry: "Try again",
  scope: "Titles, headings, and text of v1.2.",
  title: "Search the documentation",
};

const index: DocsSearchIndex = {
  pages: [
    { path: "console/selling-episodes", title: "エピソードの販売" },
    { language: "en", path: "deployments/installing", title: "Installing" },
  ],
  sections: [
    [0, "返金", "返金", "返金すると、支払いは読者に戻ります。"],
    [0, "管理画面からの返金", "管理画面からの返金", "購入を開きます。"],
    [1, "", "", "Set PUBLIRA_DATABASE_URL first."],
  ],
};

const push = vi.fn<AppRouterInstance["push"]>();

const router: AppRouterInstance = {
  bfcacheId: "test",
  back: vi.fn<AppRouterInstance["back"]>(),
  forward: vi.fn<AppRouterInstance["forward"]>(),
  prefetch: vi.fn<AppRouterInstance["prefetch"]>(),
  refresh: vi.fn<AppRouterInstance["refresh"]>(),
  replace: vi.fn<AppRouterInstance["replace"]>(),
  push,
};

interface SearchProps {
  readonly indexHref?: string;
  readonly segment?: string;
}

const Search = ({
  indexHref = "/ja/docs/v1.2/search-index.json",
  segment = "v1.2",
}: SearchProps) => (
  <AppRouterContext value={router}>
    <ClientMessagesProvider locale="ja">
      <DocsSearchDialog
        indexHref={indexHref}
        labels={labels}
        segment={segment}
      />
    </ClientMessagesProvider>
  </AppRouterContext>
);

/** Answers each request for an index with a response of its own. */
const answer = (body: DocsSearchIndex) =>
  vi
    .spyOn(globalThis, "fetch")
    .mockResolvedValueOnce(Response.json(body))
    .mockResolvedValueOnce(Response.json(body));

const getTrigger = () => screen.getByRole("button", { name: labels.openLabel });

const getInput = () =>
  screen.getByRole("searchbox", { name: labels.inputLabel });

const getDialog = () =>
  screen.getByLabelText<HTMLDialogElement>(labels.title, {
    selector: "dialog",
  });

const getResults = () =>
  within(
    screen.getByRole("list", { name: labels.resultsLabel })
  ).queryAllByRole("link");

describe("docs search", () => {
  beforeAll(installDialogMethods);

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    push.mockClear();
  });

  it("loads the index only once it is opened, and shows what to type", async () => {
    const fetch = answer(index);

    render(<Search />);

    expect(fetch).not.toHaveBeenCalled();

    fireEvent.click(getTrigger());

    expect(getDialog().open).toBe(true);
    expect(fetch).toHaveBeenCalledExactlyOnceWith(
      "/ja/docs/v1.2/search-index.json"
    );

    await expect(screen.findByText(labels.hint)).resolves.toBeInstanceOf(
      HTMLElement
    );
  });

  it("opens with Ctrl+K and Cmd+K, and closes back to the control that opened it", async () => {
    answer(index);
    render(<Search indexHref="/ja/docs/v1.2/shortcut.json" />);

    getTrigger().focus();
    fireEvent.keyDown(document, { ctrlKey: true, key: "k" });

    expect(getDialog().open).toBe(true);

    await screen.findByText(labels.hint);
    fireEvent.click(screen.getByRole("button", { name: labels.close }));

    expect(getDialog().open).toBe(false);

    fireEvent.keyDown(document, { key: "K", metaKey: true });

    expect(getDialog().open).toBe(true);
  });

  it("lists the sections found with their page, and keeps the version in their links", async () => {
    answer(index);
    render(<Search indexHref="/ja/docs/v1.2/results.json" />);
    fireEvent.click(getTrigger());
    await screen.findByText(labels.hint);

    fireEvent.change(getInput(), { target: { value: "返金" } });

    expect(getResults().map((link) => link.getAttribute("href"))).toStrictEqual(
      [
        `/ja/docs/v1.2/console/selling-episodes#${encodeURIComponent("返金")}`,
        `/ja/docs/v1.2/console/selling-episodes#${encodeURIComponent("管理画面からの返金")}`,
      ]
    );

    expect(screen.getByText("Sections found: 2")).toBeInstanceOf(HTMLElement);
  });

  it("keeps the URL without a version where the reader is on one, and marks an English article", async () => {
    answer(index);

    render(<Search indexHref="/ja/docs/v1.2/latest.json" segment="latest" />);

    fireEvent.click(getTrigger());
    await screen.findByText(labels.hint);
    fireEvent.change(getInput(), { target: { value: "publira_database_url" } });

    const [result] = getResults();

    expect(result?.getAttribute("href")).toBe(
      "/ja/docs/deployments/installing"
    );
    expect(result?.closest("li")?.getAttribute("lang")).toBe("en");
    expect(result?.textContent).toContain(labels.english);
    expect(result?.textContent).toContain(labels.page);
  });

  it("moves between the field and the results with the arrow keys, and Enter opens the first", async () => {
    answer(index);
    render(<Search indexHref="/ja/docs/v1.2/keys.json" />);
    fireEvent.click(getTrigger());
    await screen.findByText(labels.hint);
    fireEvent.change(getInput(), { target: { value: "返金" } });

    const [first, second] = getResults();

    fireEvent.keyDown(getInput(), { key: "ArrowDown" });

    expect(document.activeElement).toBe(first);

    fireEvent.keyDown(document.activeElement ?? document.body, {
      key: "ArrowDown",
    });

    expect(document.activeElement).toBe(second);

    fireEvent.keyDown(document.activeElement ?? document.body, {
      key: "ArrowUp",
    });

    fireEvent.keyDown(document.activeElement ?? document.body, {
      key: "ArrowUp",
    });

    expect(document.activeElement).toBe(getInput());
  });

  it("opens the first section on Enter, but not while an input method composes", async () => {
    answer(index);
    render(<Search indexHref="/ja/docs/v1.2/enter.json" />);
    fireEvent.click(getTrigger());
    await screen.findByText(labels.hint);
    fireEvent.change(getInput(), { target: { value: "返金" } });

    // Enter that confirms an input method's candidate is not a choice.
    fireEvent.keyDown(getInput(), { isComposing: true, key: "Enter" });

    expect(push).not.toHaveBeenCalled();

    fireEvent.keyDown(getInput(), { key: "Enter" });

    expect(push).toHaveBeenCalledExactlyOnceWith(
      `/ja/docs/v1.2/console/selling-episodes#${encodeURIComponent("返金")}`
    );

    expect(getDialog().open).toBe(false);
  });

  it("closes on Escape from a field that has text", async () => {
    answer(index);
    render(<Search indexHref="/ja/docs/v1.2/escape.json" />);
    fireEvent.click(getTrigger());
    await screen.findByText(labels.hint);
    fireEvent.change(getInput(), { target: { value: "返金" } });
    fireEvent.keyDown(getInput(), { key: "Escape" });

    expect(getDialog().open).toBe(false);

    // The next search starts from an empty field.
    expect(
      screen.getByLabelText<HTMLInputElement>(labels.inputLabel).value
    ).toBe("");
  });

  it("says when nothing is found", async () => {
    answer(index);
    render(<Search indexHref="/ja/docs/v1.2/none.json" />);
    fireEvent.click(getTrigger());
    await screen.findByText(labels.hint);
    fireEvent.change(getInput(), { target: { value: "kubernetes $&" } });

    expect(getResults()).toHaveLength(0);

    expect(
      screen.getByText("Nothing in v1.2 has all of “kubernetes $&”.")
    ).toBeInstanceOf(HTMLElement);
  });

  it("says when the index cannot be loaded, and loads it on another try", async () => {
    const fetch = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(Response.json(index));

    render(<Search indexHref="/ja/docs/v1.2/failing.json" />);
    fireEvent.click(getTrigger());

    await expect(screen.findByText(labels.error)).resolves.toBeInstanceOf(
      HTMLElement
    );

    fireEvent.click(screen.getByRole("button", { name: labels.retry }));

    await expect(screen.findByText(labels.hint)).resolves.toBeInstanceOf(
      HTMLElement
    );

    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("loads another index after a move to another version", async () => {
    const fetch = answer(index);
    const { rerender } = render(<Search indexHref="/ja/docs/v1.2/a.json" />);

    fireEvent.click(getTrigger());
    await screen.findByText(labels.hint);
    fireEvent.click(screen.getByRole("button", { name: labels.close }));

    rerender(<Search indexHref="/ja/docs/v1.1/b.json" segment="v1.1" />);
    fireEvent.click(getTrigger());
    await screen.findByText(labels.hint);

    expect(fetch.mock.calls.map(([href]) => href)).toStrictEqual([
      "/ja/docs/v1.2/a.json",
      "/ja/docs/v1.1/b.json",
    ]);
  });
});

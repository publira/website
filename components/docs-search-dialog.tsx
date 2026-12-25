"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent, RefObject } from "react";

import { Link } from "#components/localized-link";
import { useClientLocale } from "#i18n/client";
import { getPathname } from "#i18n/navigation";
import { getDocsPath } from "#lib/docs-path";
import { searchDocs } from "#lib/docs-search";
import type { DocsSearchIndex, DocsSearchResult } from "#lib/docs-search";
import { countToken, queryToken } from "#lib/docs-search-tokens";

export interface DocsSearchLabels {
  readonly close: string;
  readonly english: string;
  readonly error: string;
  readonly hint: string;
  readonly inputLabel: string;
  readonly loading: string;
  /** Said of a query nothing has, with `{query}` where the query goes. */
  readonly noResults: string;
  readonly open: string;
  readonly openLabel: string;
  /** Names the part of a page before its first heading. */
  readonly page: string;
  readonly placeholder: string;
  /** How many sections were found, with `{count}` where the count goes. */
  readonly results: string;
  readonly resultsLabel: string;
  readonly retry: string;
  readonly scope: string;
  readonly title: string;
}

interface DocsSearchDialogProps {
  /** Where the index of the version being read is, for the reader's locale. */
  readonly indexHref: string;
  readonly labels: DocsSearchLabels;
  /**
   * The version the URL names, which the results keep: `latest` for the
   * newest release reached without one.
   */
  readonly segment: string;
}

type Loading =
  | { readonly status: "error" | "idle" | "loading" }
  | { readonly index: DocsSearchIndex; readonly status: "ready" };

// An index is the same for as long as the page is open, so one that was
// loaded is kept, by its URL, for the next time the search opens.
const loaded = new Map<string, DocsSearchIndex>();

const loadIndex = async (href: string) => {
  const cached = loaded.get(href);

  if (cached) {
    return cached;
  }

  const response = await fetch(href);

  if (!response.ok) {
    throw new Error(`The search index answered ${response.status}`);
  }

  // SAFETY: the route serves what `getDocsSearchIndex` returns.
  const index = (await response.json()) as DocsSearchIndex;

  loaded.set(href, index);

  return index;
};

/** The section a result leads to, under the version the reader is in. */
const getResultHref = (segment: string, { id, page }: DocsSearchResult) => {
  const path = getDocsPath(segment, page.path ? page.path.split("/") : []);

  return id ? `${path}#${encodeURIComponent(id)}` : path;
};

const isShortcut = (event: globalThis.KeyboardEvent) =>
  event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey);

const hasOtherModifier = (event: globalThis.KeyboardEvent) =>
  event.altKey || event.shiftKey;

/** The links of the results, in the order they are listed. */
const getLinks = (list: RefObject<HTMLUListElement | null>) => [
  ...(list.current?.querySelectorAll("a") ?? []),
];

interface StatusProps {
  readonly count: number;
  readonly labels: DocsSearchLabels;
  readonly onRetry: () => void;
  readonly query: string;
  readonly status: Loading["status"];
}

/**
 * What the search has to say besides its results, which a screen reader
 * hears as it changes: that the index is loading or failed to, what to type,
 * how many sections a query found, or that it found none.
 */
const Status = ({ count, labels, onRetry, query, status }: StatusProps) => {
  if (status === "error") {
    return (
      <output className="block">
        {labels.error}
        <button
          className="text-primary mt-2 block font-medium hover:underline"
          onClick={onRetry}
          type="button"
        >
          {labels.retry}
        </button>
      </output>
    );
  }

  const getMessage = () => {
    if (status !== "ready") {
      return labels.loading;
    }

    if (!query) {
      return labels.hint;
    }

    // A function, so that a `$` in the query is not read as a pattern.
    return count === 0
      ? labels.noResults.replace(queryToken, () => query)
      : labels.results.replace(countToken, () => String(count));
  };

  return <output className="block">{getMessage()}</output>;
};

interface ResultProps {
  readonly english: string;
  readonly href: string;
  readonly onFollow: () => void;
  readonly onKeyDown: (event: KeyboardEvent<HTMLAnchorElement>) => void;
  readonly pageLabel: string;
  readonly result: DocsSearchResult;
}

/**
 * One section that was found: its page, its heading, and the text around the
 * match. An article shown in the source locale is marked as that language.
 */
const Result = ({
  english,
  href,
  onFollow,
  onKeyDown,
  pageLabel,
  result: { excerpt, heading, page },
}: ResultProps) => {
  const locale = useClientLocale();

  return (
    <li lang={page.language}>
      <Link
        className="hover:bg-accent focus-visible:bg-accent block rounded-md px-3 py-2"
        href={href}
        onClick={onFollow}
        onKeyDown={onKeyDown}
      >
        <span className="text-muted-foreground block text-xs">
          {page.title}
          {page.language ? <span lang={locale}> · {english}</span> : null}
        </span>
        <span className="text-foreground mt-0.5 block text-sm font-medium wrap-anywhere">
          {heading || <span lang={locale}>{pageLabel}</span>}
        </span>
        {excerpt.length > 0 ? (
          <span className="text-muted-foreground mt-1 line-clamp-2 text-sm leading-snug wrap-anywhere">
            {excerpt.map((part, position) =>
              part.match ? (
                <mark
                  className="text-foreground bg-transparent font-medium underline"
                  // The parts of one excerpt never change order.
                  // oxlint-disable-next-line react/no-array-index-key, react-doctor/no-array-index-as-key
                  key={position}
                >
                  {part.text}
                </mark>
              ) : (
                part.text
              )
            )}
          </span>
        ) : null}
      </Link>
    </li>
  );
};

interface TriggerProps {
  readonly labels: DocsSearchLabels;
  readonly onOpen: () => void;
  readonly ref: RefObject<HTMLButtonElement | null>;
}

/** The control that opens the search, which names its shortcut. */
const Trigger = ({ labels, onOpen, ref }: TriggerProps) => (
  <button
    aria-haspopup="dialog"
    aria-keyshortcuts="Meta+K Control+K"
    aria-label={labels.openLabel}
    className="border-border bg-surface text-muted-foreground hover:text-foreground flex w-full items-center gap-2 rounded-md border px-3 py-2 text-sm"
    onClick={onOpen}
    ref={ref}
    type="button"
  >
    <svg
      aria-hidden="true"
      className="size-4 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.5"
      viewBox="0 0 24 24"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
    <span className="flex-1 text-left">{labels.open}</span>
    <kbd
      aria-hidden="true"
      className="border-border hidden rounded-sm border px-1.5 font-sans text-xs lg:inline"
    >
      ⌘K
    </kbd>
  </button>
);

/**
 * The search of the version being read: a button, and the dialog it opens.
 * The index is asked for when the dialog first opens, so a reader who never
 * searches never loads it, and a failure to load it costs only the search.
 */
export const DocsSearchDialog = ({
  indexHref,
  labels,
  segment,
}: DocsSearchDialogProps) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [query, setQuery] = useState("");
  const router = useRouter();
  const locale = useClientLocale();

  const [loading, setLoading] = useState<Loading & { readonly href: string }>({
    href: indexHref,
    status: "idle",
  });

  // Another version has another index, which is loaded when next asked for.
  const state: Loading =
    loading.href === indexHref ? loading : { status: "idle" };

  const load = async () => {
    setLoading({ href: indexHref, status: "loading" });

    try {
      const index = await loadIndex(indexHref);

      setLoading({ href: indexHref, status: "ready", index });
    } catch {
      setLoading({ href: indexHref, status: "error" });
    }
  };

  const show = () => {
    const dialog = dialogRef.current;

    if (!dialog || dialog.open) {
      return;
    }

    dialog.showModal();

    if (state.status === "idle" || state.status === "error") {
      void load();
    }
  };

  const close = () => dialogRef.current?.close();

  // The shortcut a reader expects of a documentation site, on any keyboard,
  // and a click on the backdrop, which lands on the dialog itself.
  useEffect(() => {
    const dialog = dialogRef.current;

    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (isShortcut(event) && !hasOtherModifier(event)) {
        event.preventDefault();
        // Opens as a click on the control does, with whatever it does then.
        triggerRef.current?.click();
      }
    };

    const onClick = (event: MouseEvent) => {
      if (event.target === dialog) {
        dialog?.close();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    dialog?.addEventListener("click", onClick);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      dialog?.removeEventListener("click", onClick);
    };
  }, [dialogRef, triggerRef]);

  const results =
    state.status === "ready" ? searchDocs(state.index, query) : [];

  const [first] = results;

  // The arrow keys move between the field and the sections found, so the
  // results are reached without leaving the keyboard's home.
  const onInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    // Enter confirms a candidate while an input method is composing.
    if (event.nativeEvent.isComposing) {
      return;
    }

    if (event.key === "Escape") {
      // A search field that has text clears it on Escape and stays open, so
      // the dialog is closed here, as Escape closes it from anywhere else.
      event.preventDefault();
      close();
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      getLinks(listRef)[0]?.focus();
    } else if (event.key === "Enter" && first) {
      event.preventDefault();
      close();
      router.push(getPathname({ href: getResultHref(segment, first), locale }));
    }
  };

  const onResultKeyDown = (event: KeyboardEvent<HTMLAnchorElement>) => {
    const links = getLinks(listRef);
    const at = links.indexOf(event.currentTarget);

    if (event.key === "ArrowDown") {
      event.preventDefault();
      links[at + 1]?.focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      (links[at - 1] ?? inputRef.current)?.focus();
    }
  };

  return (
    <>
      <Trigger labels={labels} onOpen={show} ref={triggerRef} />
      <dialog
        aria-label={labels.title}
        className="border-border bg-popover text-foreground backdrop:bg-foreground/70 open:shadow-dialog mx-auto mt-[8dvh] max-h-[80dvh] w-[min(40rem,calc(100vw-1.5rem))] max-w-none rounded-lg border p-0 open:flex open:flex-col"
        onClose={() => setQuery("")}
        ref={dialogRef}
      >
        <div className="border-border flex items-center gap-2 border-b px-4 py-3">
          <input
            aria-label={labels.inputLabel}
            autoComplete="off"
            // The dialog exists to be typed into, and opens on a deliberate act.
            // oxlint-disable-next-line jsx-a11y/no-autofocus
            autoFocus
            className="placeholder:text-muted-foreground min-w-0 flex-1 bg-transparent py-1 text-base outline-none [&::-webkit-search-cancel-button]:hidden"
            enterKeyHint="search"
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={onInputKeyDown}
            placeholder={labels.placeholder}
            ref={inputRef}
            spellCheck={false}
            type="search"
            value={query}
          />
          <button
            aria-label={labels.close}
            className="text-muted-foreground hover:text-foreground flex size-8 shrink-0 items-center justify-center rounded-sm"
            onClick={close}
            type="button"
          >
            <svg
              aria-hidden="true"
              className="size-4"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeWidth="1.5"
              viewBox="0 0 24 24"
            >
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-2 py-2">
          <div className="text-muted-foreground px-3 py-2 text-sm leading-relaxed">
            <Status
              count={results.length}
              labels={labels}
              onRetry={load}
              query={query.trim()}
              status={state.status}
            />
          </div>
          <ul aria-label={labels.resultsLabel} ref={listRef}>
            {results.map((result) => (
              <Result
                english={labels.english}
                href={getResultHref(segment, result)}
                key={`${result.page.path}#${result.id}`}
                onFollow={close}
                onKeyDown={onResultKeyDown}
                pageLabel={labels.page}
                result={result}
              />
            ))}
          </ul>
        </div>
        <p className="border-border text-muted-foreground border-t px-5 py-2.5 text-xs">
          {labels.scope}
        </p>
      </dialog>
    </>
  );
};

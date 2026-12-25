import { DocsTocList } from "#components/docs-toc-list";
import { getRootLocale } from "#i18n/locale";
import { getMessages } from "#i18n/server";
import {
  getCurrentVersion,
  getDocsMarkdown,
  getDocsPage,
  latestVersion,
} from "#lib/docs";
import { getMarkdownHeadings } from "#lib/docs-headings";
import { getDocsToc } from "#lib/docs-toc";

interface DocsTocProps {
  /**
   * `aside` stands beside the article where the screen has the room, and
   * `disclosure` folds above it where it does not. A page renders both, and
   * the screen's width shows one.
   */
  readonly placement: "aside" | "disclosure";
  readonly slug: readonly string[];
  /** The version the URL names: `latest` for the newest release. */
  readonly version: string;
}

/**
 * The sections of the article the URL serves, read from the headings it
 * renders: the translation's, or the source locale's while there is none.
 * Nothing for an article without sections.
 */
export const DocsToc = async ({
  placement,
  slug,
  version: segment,
}: DocsTocProps) => {
  const [locale, t] = await Promise.all([getRootLocale(), getMessages()]);
  const version = segment === latestVersion ? getCurrentVersion() : segment;
  const found = getDocsPage(version, locale, slug);

  if (!found) {
    return null;
  }

  const items = getDocsToc(
    await getMarkdownHeadings(getDocsMarkdown(found.page))
  );

  if (items.length === 0) {
    return null;
  }

  // The headings of an untranslated article are the source locale's.
  const language = found.language === locale ? undefined : found.language;
  const label = t("docs.toc.label");

  if (placement === "disclosure") {
    return (
      <nav aria-label={label} className="mt-8 xl:hidden">
        <details className="border-border group rounded-md border text-sm">
          <summary className="text-foreground hover:text-primary flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 font-medium [&::-webkit-details-marker]:hidden">
            {label}
            <svg
              aria-hidden="true"
              className="size-4 shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.5"
              viewBox="0 0 24 24"
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </summary>
          <div className="border-border border-t px-4 py-4" lang={language}>
            <DocsTocList items={items} />
          </div>
        </details>
      </nav>
    );
  }

  return (
    <nav
      aria-label={label}
      className="sticky top-24 hidden max-h-[calc(100dvh-8rem)] overflow-y-auto pb-4 text-sm xl:block"
    >
      <p className="text-foreground font-medium">{label}</p>
      <div className="mt-3" lang={language}>
        <DocsTocList items={items} />
      </div>
    </nav>
  );
};

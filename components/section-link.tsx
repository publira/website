"use client";

import { useEffect, useState } from "react";

interface SectionLinkProps {
  /** Announced once the section's URL is on the clipboard. */
  readonly copiedNotice: string;
  /** The heading's `id`. */
  readonly id: string;
  /** The link's accessible name, which names the section. */
  readonly label: string;
}

/** How long the check mark stays after a copy, in milliseconds. */
const copiedFor = 2000;

/**
 * A heading's link to itself. Following it moves the address bar to the
 * section, under the page's own locale and version, and puts that URL on the
 * clipboard; opened in another tab or copied from the context menu, it is the
 * same URL.
 */
export const SectionLink = ({ copiedNotice, id, label }: SectionLinkProps) => {
  const [copied, setCopied] = useState(false);
  const fragment = `#${encodeURIComponent(id)}`;

  useEffect(() => {
    if (!copied) {
      return;
    }

    const timeout = setTimeout(() => setCopied(false), copiedFor);

    return () => clearTimeout(timeout);
  }, [copied]);

  const copy = async () => {
    const url = new URL(fragment, window.location.href);

    try {
      await navigator.clipboard.writeText(url.href);
      setCopied(true);
    } catch {
      // Withheld outside a secure context or by a denied permission. The
      // address bar has the URL all the same.
    }
  };

  return (
    <>
      <a
        aria-label={label}
        className="text-muted-foreground/60 hover:text-primary focus-visible:text-primary ml-2 inline-block align-baseline font-sans text-[0.8em] font-normal no-underline"
        href={fragment}
        onClick={copy}
      >
        <span aria-hidden="true">{copied ? "✓" : "#"}</span>
      </a>
      {/* Outside the link, so that the link keeps its name. */}
      <span aria-live="polite" className="sr-only">
        {copied ? copiedNotice : null}
      </span>
    </>
  );
};

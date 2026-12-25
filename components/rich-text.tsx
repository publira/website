import type { ReactNode } from "react";

// The renderers of the tags most rich messages use. A page adds its own links
// beside them.

/**
 * Inline code in running text, for a rich message's `{#code}` tag. A long
 * path or URL wraps anywhere rather than widening a narrow screen.
 */
export const code = (chunks: ReactNode) => (
  <code className="wrap-anywhere">{chunks}</code>
);

/** Emphasis in running text, for a rich message's `{#strong}` tag. */
export const strong = (chunks: ReactNode) => (
  <strong className="text-foreground font-medium">{chunks}</strong>
);

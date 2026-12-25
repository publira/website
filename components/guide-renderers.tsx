import type { RichMessageRenderer } from "@publira/intl/react";

import { Link } from "#components/localized-link";
import { getRootLocale } from "#i18n/locale";
import { resolveGuides } from "#lib/docs-links";
import type { GuideKey } from "#lib/guides";

/**
 * Renderers for the tags of a rich message that name a guide, such as
 * `{#upgrading}the upgrade guide{/upgrading}`: each links its text to the
 * guide, or leaves the text as it is when the newest release has no such page.
 */
export const getGuideRenderers = async <Key extends GuideKey>(
  keys: readonly Key[]
): Promise<Record<Key, RichMessageRenderer>> => {
  const locale = await getRootLocale();
  const links = await resolveGuides(locale, keys);

  const entries = keys.map((key) => {
    const link = links.get(key);

    const render: RichMessageRenderer = (chunks) =>
      link ? (
        <Link
          className="text-primary underline"
          href={link.href}
          hrefLang={link.language === locale ? undefined : link.language}
        >
          {chunks}
        </Link>
      ) : (
        chunks
      );

    return [key, render] as const;
  });

  // SAFETY: `entries` has one renderer for each of `keys`.
  return Object.fromEntries(entries) as Record<Key, RichMessageRenderer>;
};

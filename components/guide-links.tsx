import { formatRichMessage } from "@publira/intl/react";
import type { ReactNode } from "react";

import { Link } from "#components/localized-link";
import { getRootLocale } from "#i18n/locale";
import type { Locale } from "#i18n/routing";
import { getMessages } from "#i18n/server";
import { resolveGuides } from "#lib/docs-links";
import type { GuideLink } from "#lib/docs-links";
import type { GuideKey } from "#lib/guides";

interface GuideAnchorProps {
  readonly link: GuideLink;
  readonly locale: Locale;
}

/**
 * A link to a guide, named by the title and the heading its article has. An
 * article the locale has no translation of is marked as the language it is in.
 */
const GuideAnchor = async ({ link, locale }: GuideAnchorProps) => {
  const t = await getMessages();
  const language = link.language === locale ? undefined : link.language;

  const article = (chunks: ReactNode) => <span lang={language}>{chunks}</span>;

  return (
    <Link
      className="text-primary hover:underline"
      href={link.href}
      hrefLang={language}
    >
      {link.section
        ? formatRichMessage(
            t,
            "guides.section",
            { article },
            { section: link.section, title: link.title }
          )
        : formatRichMessage(
            t,
            "guides.page",
            { article },
            { title: link.title }
          )}
    </Link>
  );
};

interface GuideLinksProps {
  readonly className?: string;
  readonly keys: readonly GuideKey[];
}

/**
 * The guides for a task, as a list of links into the newest documented
 * release. A guide that release does not have is left out, and so is the list
 * when none is left.
 */
export const GuideLinks = async ({
  className = "mt-4",
  keys,
}: GuideLinksProps) => {
  const locale = await getRootLocale();
  const links = await resolveGuides(locale, keys);

  if (links.size === 0) {
    return null;
  }

  // Where a translation lacks a heading, two guides of an article both lead to
  // the article, which is listed once.
  const listed = new Map(
    keys.flatMap((key) => {
      const link = links.get(key);

      return link ? [[link.href, link] as const] : [];
    })
  );

  return (
    <ul className={`space-y-1 text-sm ${className}`}>
      {[...listed].map(([href, link]) => (
        <li key={href}>
          <GuideAnchor link={link} locale={locale} />
        </li>
      ))}
    </ul>
  );
};

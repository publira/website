import { Link } from "#components/localized-link";
import { getRootLocale } from "#i18n/locale";
import { getMessages } from "#i18n/server";
import { getDocsLandingPath } from "#lib/docs";

const repositories = [
  { href: "https://github.com/publira/publira", name: "publira/publira" },
  {
    href: "https://github.com/publira/comic-viewer",
    name: "publira/comic-viewer",
  },
  { href: "https://github.com/publira/epub", name: "publira/epub" },
  {
    href: "https://github.com/publira/messageformat-dart",
    name: "publira/messageformat-dart",
  },
  { href: "https://github.com/publira/intl", name: "publira/intl" },
  {
    href: "https://github.com/publira/next-cache-handlers",
    name: "publira/next-cache-handlers",
  },
  {
    href: "https://github.com/publira/design-tokens",
    name: "publira/design-tokens",
  },
  { href: "https://github.com/publira/epub-web", name: "publira/epub-web" },
];

// The header hides its navigation below `md`, so a phone reaches the pages here.
const getPages = (docsHref: string) =>
  [
    { href: docsHref, key: "docs" },
    { href: "/libraries", key: "libraries" },
    { href: "/screenshots", key: "screenshots" },
  ] as const;

const policies = ["privacy", "terms"] as const;

interface SiteFooterProps {
  /** A remark about the page above, set apart under the footer. */
  readonly note?: string;
}

export const SiteFooter = async ({ note }: SiteFooterProps) => {
  const [locale, t] = await Promise.all([getRootLocale(), getMessages()]);
  const pages = getPages(await getDocsLandingPath(locale));

  return (
    <footer className="border-border bg-surface border-t">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 sm:grid-cols-2 sm:px-8 lg:grid-cols-[1fr_auto_auto] lg:gap-x-16">
        <div className="sm:col-span-2 lg:col-span-1">
          <p className="font-display text-foreground text-xl">
            {t("site.name")}
          </p>
          <p className="text-muted-foreground mt-3 max-w-sm text-sm leading-relaxed">
            {t("footer.about")}
          </p>
          <nav aria-label={t("footer.pages")}>
            <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
              {pages.map(({ href, key }) => (
                <li key={key}>
                  <Link
                    className="text-primary text-sm hover:underline"
                    href={href}
                  >
                    {t(`footer.${key}`)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <nav aria-label={t("footer.repositories")}>
          <p className="text-muted-foreground text-sm">
            {t("footer.repositories")}
          </p>
          <ul className="mt-4 space-y-2">
            {repositories.map((repository) => (
              <li key={repository.href}>
                <a
                  className="text-primary text-sm hover:underline"
                  href={repository.href}
                  rel="noreferrer"
                  target="_blank"
                >
                  {repository.name}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label={t("footer.policies")}>
          <p className="text-muted-foreground text-sm">
            {t("footer.policies")}
          </p>
          <ul className="mt-4 space-y-2">
            {policies.map((policy) => (
              <li key={policy}>
                <Link
                  className="text-primary text-sm hover:underline"
                  href={`/${policy}`}
                >
                  {t(`footer.${policy}`)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      {note ? (
        <div className="border-border border-t">
          <p className="text-muted-foreground mx-auto max-w-6xl px-5 py-6 text-xs sm:px-8">
            {note}
          </p>
        </div>
      ) : null}
    </footer>
  );
};

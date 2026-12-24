import { formatRichMessage } from "@publira/intl/react";
import type { ReactNode } from "react";

import { Link } from "#components/localized-link";
import { getRootLocale } from "#i18n/locale";
import type { Locale } from "#i18n/routing";
import { getMessages } from "#i18n/server";
import {
  docsSourceLocale,
  getCurrentDocsPath,
  getCurrentVersion,
  getDocsMarkdown,
  getDocsPage,
} from "#lib/docs";
import { getHeadingFragment } from "#lib/docs-headings";

// `hash` is the id rehype-slug gives the heading in the English docs page. A
// translation words the heading, and with it the id, in its own language.
const topics = [
  {
    guides: [
      {
        hash: "health-checks",
        key: "healthChecks",
        slug: ["operations", "monitoring"],
      },
    ],
    key: "health",
  },
  {
    guides: [
      {
        hash: "what-to-alert-on",
        key: "alerts",
        slug: ["operations", "monitoring"],
      },
    ],
    key: "observability",
  },
  {
    guides: [{ key: "backup", slug: ["deployments", "backup-and-restore"] }],
    key: "backup",
  },
  {
    guides: [{ key: "upgrading", slug: ["deployments", "upgrading"] }],
    key: "upgrading",
  },
  {
    guides: [{ key: "scaling", slug: ["deployments", "scaling-out"] }],
    key: "scaling",
  },
  {
    guides: [
      { key: "compose", slug: ["deployments", "docker-compose"] },
      { key: "kubernetes", slug: ["deployments", "kubernetes"] },
      { key: "ecs", slug: ["deployments", "ecs-fargate"] },
    ],
    key: "deployments",
  },
] as const;

const code = (chunks: ReactNode) => <code>{chunks}</code>;

type Guide = (typeof topics)[number]["guides"][number];

/**
 * A guide's link, in the newest version, or `/docs` when it has no page.
 *
 * A link to a heading reads the article the locale serves, its translation or
 * the source locale's while it has none, and names the heading only when that
 * article has it.
 */
const getGuideHref = async (locale: Locale, guide: Guide) => {
  const path = getCurrentDocsPath(guide.slug);

  if (!("hash" in guide)) {
    return path;
  }

  const version = getCurrentVersion();
  const source = getDocsPage(version, docsSourceLocale, guide.slug);
  const served = getDocsPage(version, locale, guide.slug);

  const fragment =
    source && served
      ? await getHeadingFragment(
          getDocsMarkdown(source.page),
          getDocsMarkdown(served.page),
          guide.hash
        )
      : null;

  return fragment ? `${path}#${fragment}` : path;
};

/** The guides, each linking its page in the newest version. */
export const OperatingGuides = async () => {
  const [locale, t] = await Promise.all([getRootLocale(), getMessages()]);

  const guides = topics.flatMap((topic): readonly Guide[] => topic.guides);

  const hrefs = new Map(
    await Promise.all(
      guides.map(
        async (guide) => [guide.key, await getGuideHref(locale, guide)] as const
      )
    )
  );

  return (
    <ul className="border-border bg-border grid gap-px border-y sm:grid-cols-2 lg:grid-cols-3">
      {topics.map((topic) => (
        <li className="bg-background px-5 py-6 sm:px-6" key={topic.key}>
          <h3 className="font-display text-foreground break-phrase text-lg">
            {t(`operating.topics.${topic.key}.title`)}
          </h3>
          <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
            {formatRichMessage(t, `operating.topics.${topic.key}.body`, {
              code,
            })}
          </p>
          <ul className="mt-4 space-y-1 text-sm">
            {topic.guides.map((guide: Guide) => (
              <li key={guide.key}>
                <Link
                  className="text-primary hover:underline"
                  href={hrefs.get(guide.key) ?? "/docs"}
                >
                  {t(`operating.guides.${guide.key}`)}
                </Link>
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
};

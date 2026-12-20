import { formatRichMessage } from "@publira/intl/react";
import type { ReactNode } from "react";

import { Link } from "#components/localized-link";
import { getMessages } from "#i18n/server";
import { getCurrentDocsPath } from "#lib/docs";

// `hash` is the id rehype-slug gives the heading in the docs page.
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

/** A guide's link, in the newest version, or `/docs` when it has no page. */
const getGuideHref = (guide: Guide) => {
  const path = getCurrentDocsPath(guide.slug);

  return "hash" in guide ? `${path}#${guide.hash}` : path;
};

/** The guides, each linking its page in the newest version. */
export const OperatingGuides = async () => {
  const t = await getMessages();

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
                  href={getGuideHref(guide)}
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

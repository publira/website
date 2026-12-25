import { formatRichMessage } from "@publira/intl/react";
import type { Metadata } from "next";
import type { ReactNode } from "react";

import { getGuideRenderers } from "#components/guide-renderers";
import { Link } from "#components/localized-link";
import { ExternalLink, PageShell } from "#components/page-shell";
import { code } from "#components/rich-text";
import { routing } from "#i18n/routing";
import { getMessages } from "#i18n/server";
import { docsSourceLocale, getDocsPath } from "#lib/docs";
import { getPageMetadata } from "#lib/page-metadata";
import { getReleaseSeries, releasesUrl, upgradingSlug } from "#lib/releases";
import type { PlatformRelease, ReleaseSeries } from "#lib/releases";
import type { Page } from "#lib/site";

const page: Page = "/releases";

export const generateMetadata = async (): Promise<Metadata> => {
  const t = await getMessages();

  return getPageMetadata(page, {
    description: t("releases.metadata.description"),
    title: t("releases.metadata.title"),
  });
};

const dateFormatters = Object.fromEntries(
  routing.locales.map((locale) => [
    locale,
    // Constructed once per locale at module initialization.
    // oxlint-disable-next-line react-doctor/js-hoist-intl
    new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }),
  ])
);

// The links the copy names, beside the guides the page resolves on a request.
const links = {
  github: (chunks: ReactNode) => (
    <ExternalLink href={releasesUrl}>{chunks}</ExternalLink>
  ),
  security: (chunks: ReactNode) => (
    <Link className="text-primary underline" href="/security">
      {chunks}
    </Link>
  ),
  code,
};

interface ReleaseItemProps {
  readonly release: PlatformRelease;
}

/** When a release was published, if GitHub's date reads as one. */
const PublishedDate = async ({ release }: ReleaseItemProps) => {
  const t = await getMessages();
  const date = new Date(release.publishedAt);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  const time = (chunks: ReactNode) => (
    <time dateTime={release.publishedAt}>{chunks}</time>
  );

  return (
    <p className="text-sm">
      {formatRichMessage(
        t,
        "releases.release.published",
        { time },
        { date: dateFormatters[t.locale].format(date) }
      )}
    </p>
  );
};

/**
 * What an operator has to act on, as the notes title each change. The titles
 * are the notes' own, in English, and are not translated here.
 */
const UpgradeNotes = async ({ release }: ReleaseItemProps) => {
  const t = await getMessages();
  const { upgradeNotes } = release;

  if (!upgradeNotes) {
    return null;
  }

  if (upgradeNotes.length === 0) {
    return <p>{t("releases.release.noUpgradeNotes")}</p>;
  }

  return (
    <div>
      <p>
        {t("releases.release.upgradeNotes", { count: upgradeNotes.length })}
      </p>
      <ul
        className="mt-2 list-disc space-y-1 pl-5 wrap-anywhere"
        lang={docsSourceLocale}
      >
        {upgradeNotes.map((title) => (
          <li key={title}>{title}</li>
        ))}
      </ul>
    </div>
  );
};

/** One release: its exact tag, its date, and what its notes say at a glance. */
const ReleaseItem = async ({ release }: ReleaseItemProps) => {
  const t = await getMessages();
  const { advisories, changes, href, tag } = release;

  return (
    <li className="py-6" id={tag}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h3 className="text-foreground font-mono text-lg font-medium">{tag}</h3>
        <PublishedDate release={release} />
      </div>
      <div className="mt-3 space-y-3 text-sm leading-relaxed">
        <UpgradeNotes release={release} />
        {changes === null ? null : (
          <p>{t("releases.release.changes", { count: changes })}</p>
        )}
        {advisories.length > 0 ? (
          <p>
            {t("releases.release.advisories")}{" "}
            {advisories.map(({ href: advisory, id }, index) => (
              <span key={id}>
                {index > 0 ? ", " : null}
                <ExternalLink href={advisory}>{id}</ExternalLink>
              </span>
            ))}
          </p>
        ) : null}
        <p>
          <a
            aria-label={t("releases.release.notesLabel", { tag })}
            className="text-primary font-medium hover:underline"
            href={href}
            rel="noreferrer"
            target="_blank"
          >
            {t("releases.release.notes")}
          </a>
        </p>
      </div>
    </li>
  );
};

interface SeriesProps {
  readonly series: ReleaseSeries;
}

/** The documentation the site has for a series, and the patch it describes. */
const SeriesDocs = async ({ series: { docs, name } }: SeriesProps) => {
  const t = await getMessages();

  if (!docs) {
    return <p>{t("releases.series.noDocs", { series: name })}</p>;
  }

  const docsLink = (chunks: ReactNode) => (
    <Link className="text-primary underline" href={getDocsPath(name)}>
      {chunks}
    </Link>
  );

  return (
    <p>
      {formatRichMessage(
        t,
        "releases.series.docs",
        { code, docs: docsLink },
        { ref: docs.ref, series: name }
      )}
      {docs.upgrading ? (
        <>
          {" "}
          <Link
            className="text-primary underline"
            href={getDocsPath(name, upgradingSlug)}
          >
            {t("releases.series.upgrading", { series: name })}
          </Link>
        </>
      ) : null}
    </p>
  );
};

/** A minor version: its documentation, then its releases, newest first. */
const Series = ({ series }: SeriesProps) => (
  <section className="mt-14" id={series.name}>
    <h2 className="font-display text-foreground text-2xl sm:text-3xl">
      {series.name}
    </h2>
    <div className="mt-3 text-sm leading-relaxed">
      <SeriesDocs series={series} />
    </div>
    <ul className="border-border divide-border mt-6 divide-y border-y">
      {series.releases.map((release) => (
        <ReleaseItem key={release.tag} release={release} />
      ))}
    </ul>
  </section>
);

/** Where every release is when the build read none: on GitHub. */
const Unavailable = async () => {
  const t = await getMessages();

  return (
    <section className="border-border mt-14 rounded-md border px-5 py-5">
      <h2 className="text-foreground font-medium">
        {t("releases.unavailable.title")}
      </h2>
      <p className="mt-2 text-sm leading-relaxed">
        {formatRichMessage(t, "releases.unavailable.body", links)}
      </p>
    </section>
  );
};

const Releases = async () => {
  const [t, guides] = await Promise.all([
    getMessages(),
    getGuideRenderers(["releasePolicy", "upgrading"]),
  ]);

  const series = getReleaseSeries();
  const renderers = { ...guides, ...links };

  return (
    <PageShell
      lead={t("releases.lead")}
      name={t("releases.metadata.title")}
      page={page}
      title={t("releases.title")}
    >
      <div className="text-muted-foreground">
        <div className="mt-8 max-w-2xl space-y-4 leading-relaxed">
          <p>{formatRichMessage(t, "releases.skipping", renderers)}</p>
          <p>{formatRichMessage(t, "releases.docsNote", renderers)}</p>
          <p>{formatRichMessage(t, "releases.security", renderers)}</p>
          <p>{formatRichMessage(t, "releases.source", renderers)}</p>
        </div>
        {series ? (
          series.map((group) => <Series key={group.name} series={group} />)
        ) : (
          <Unavailable />
        )}
        <p className="mt-12">
          <a
            className="border-primary text-primary hover:bg-accent inline-block rounded-sm border px-5 py-2.5 text-sm font-medium"
            href={releasesUrl}
            rel="noreferrer"
            target="_blank"
          >
            {t("releases.all")}
          </a>
        </p>
      </div>
    </PageShell>
  );
};

export default Releases;

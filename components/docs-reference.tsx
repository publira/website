import { formatRichMessage } from "@publira/intl/react";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { DocsVersionNotice } from "#components/docs-page";
import { Link } from "#components/localized-link";
import { getRootLocale } from "#i18n/locale";
import { getMessages } from "#i18n/server";
import {
  docsSourceLocale,
  getCurrentVersion,
  getDocsPath,
  getDocsVersions,
  latestVersion,
  nextVersion,
} from "#lib/docs";
import { docsRepository } from "#lib/docs-path";
import { docsReferenceSlug } from "#lib/docs-reference";
import { getReferenceIndex } from "#lib/docs-reference-links";
import type { ReferenceLink } from "#lib/docs-reference-links";

import { headingClassNames } from "../mdx-components";

const code = (chunks: ReactNode) => (
  <code className="wrap-anywhere">{chunks}</code>
);

const repository = (chunks: ReactNode) => (
  <a
    className="text-primary underline"
    href={`https://github.com/${docsRepository}`}
    rel="noreferrer"
    target="_blank"
  >
    {chunks}
  </a>
);

interface ItemProps {
  readonly link: ReferenceLink;
  /** The branch or tag the version was read from. */
  readonly sourceRef: string;
  readonly version: string;
}

/** Marks what is not in the reader's language, where that is not English. */
const EnglishMark = async () => {
  const [locale, t] = await Promise.all([getRootLocale(), getMessages()]);

  if (locale === docsSourceLocale) {
    return null;
  }

  return (
    <span className="border-border text-muted-foreground ml-2 rounded-sm border px-1.5 py-0.5 text-xs whitespace-nowrap">
      {t("docs.reference.english")}
    </span>
  );
};

/** Where an item leads, or that the version has nothing there. */
const ItemTarget = async ({ link, sourceRef, version }: ItemProps) => {
  const [locale, t] = await Promise.all([getRootLocale(), getMessages()]);

  if (link.kind === "guide") {
    const { href, language, section, title } = link.guide;
    const translated = language === locale;

    return (
      <>
        <Link
          className="text-primary font-medium underline"
          href={href}
          lang={translated ? undefined : language}
        >
          {section ? `${title} › ${section}` : title}
        </Link>
        {translated ? null : <EnglishMark />}
      </>
    );
  }

  if (link.kind === "source") {
    return (
      <>
        <a
          className="text-primary font-mono text-sm font-medium wrap-anywhere underline"
          href={link.href}
        >
          {link.path}
        </a>
        <EnglishMark />
      </>
    );
  }

  return (
    <span className="text-muted-foreground">
      {link.target === "guide"
        ? t("docs.reference.missing.guide", { version })
        : formatRichMessage(
            t,
            "docs.reference.missing.source",
            { code },
            { path: link.path, ref: sourceRef }
          )}
    </span>
  );
};

const slug = [docsReferenceSlug];

interface DocsReferenceProps {
  /** The version the URL names: `latest` for the newest release. */
  readonly version: string;
}

/**
 * The reference index of a version: where its commands, settings, contracts,
 * and events are defined, each at that version. What the version does not
 * have is said to be missing rather than linked somewhere else.
 */
export const DocsReference = async ({
  version: segment,
}: DocsReferenceProps) => {
  const [locale, t] = await Promise.all([getRootLocale(), getMessages()]);
  const latest = getCurrentVersion();
  const version = segment === latestVersion ? latest : segment;
  const served = getDocsVersions().find(({ name }) => name === version);
  const sections = await getReferenceIndex(version, segment, locale);

  if (!(served && sections)) {
    notFound();
  }

  return (
    <div className="max-w-3xl min-w-0">
      {version === latest ? null : (
        <div className="mb-8">
          <DocsVersionNotice
            href={getDocsPath(latest, slug)}
            latest={latest}
            version={version}
          />
        </div>
      )}
      <article className="text-muted-foreground leading-relaxed">
        <h1 className="font-display text-foreground break-phrase text-3xl text-balance sm:text-4xl">
          {t("docs.reference.title")}
        </h1>
        <p className="mt-6">{t("docs.reference.lead")}</p>
        <p className="mt-4">
          {formatRichMessage(
            t,
            version === nextVersion
              ? "docs.reference.scope.next"
              : "docs.reference.scope.release",
            { code, repository },
            { ref: served.ref, version }
          )}{" "}
          {locale === docsSourceLocale
            ? null
            : t("docs.reference.sourceLanguage")}
        </p>
        {sections.map((section) => (
          <section aria-labelledby={section.key} key={section.key}>
            <h2 className={headingClassNames.h2} id={section.key}>
              {t(`docs.reference.sections.${section.key}.title`)}
            </h2>
            <p className="mt-4">
              {t(`docs.reference.sections.${section.key}.body`)}
            </p>
            {section.groups.map((group) => (
              <div key={group.key}>
                <h3 className={headingClassNames.h3} id={group.key}>
                  {t(`docs.reference.groups.${group.key}`)}
                </h3>
                <ul className="divide-border border-border mt-3 divide-y border-y">
                  {group.items.map((link) => (
                    <li className="py-3" key={link.key}>
                      <p>
                        <ItemTarget
                          link={link}
                          sourceRef={served.ref}
                          version={version}
                        />
                      </p>
                      <p className="mt-1 text-sm">
                        {t(`docs.reference.items.${link.key}`)}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>
        ))}
      </article>
    </div>
  );
};

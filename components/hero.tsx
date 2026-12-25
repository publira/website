import { formatRichMessage } from "@publira/intl/react";
import Image from "next/image";
import type { ReactNode } from "react";

import heroImage from "#assets/screenshots/host/catalog-plain.png";
import { BrowserFrame } from "#components/browser-frame";
import { Link } from "#components/localized-link";
import { getRootLocale } from "#i18n/locale";
import { getMessages } from "#i18n/server";
import { getDocsLandingPath, getLatestRelease } from "#lib/docs";

const facts = [
  "nextApps",
  "goProcesses",
  "mobileClient",
  "readerLanguages",
  "license",
] as const;

const publishersLink = (chunks: ReactNode) => (
  <Link className="text-primary underline" href="/publishers">
    {chunks}
  </Link>
);

/** Where development stands, naming the newest documented release. */
const Status = async ({ release }: { readonly release: string | null }) => {
  const t = await getMessages();

  return (
    <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
      {t("hero.status.body", { version: release ?? "none" })}
    </p>
  );
};

export const Hero = async () => {
  const [locale, t] = await Promise.all([getRootLocale(), getMessages()]);
  const docsHref = await getDocsLandingPath(locale);

  return (
    <section>
      <div className="mx-auto max-w-6xl px-5 pt-16 pb-20 sm:px-8 sm:pt-24">
        <h1 className="font-display text-foreground break-phrase max-w-4xl text-4xl leading-[1.15] text-balance sm:text-5xl">
          {t("hero.title")}
        </h1>
        <p className="text-muted-foreground mt-6 max-w-2xl text-lg leading-relaxed">
          {t("hero.lead")}
        </p>
        <p className="text-muted-foreground mt-3 max-w-2xl leading-relaxed">
          {formatRichMessage(t, "hero.publishers", { link: publishersLink })}
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <a
            className="bg-secondary text-secondary-foreground hover:bg-foreground rounded-sm px-5 py-2.5 text-sm font-medium"
            href="https://github.com/publira/publira"
            rel="noreferrer"
            target="_blank"
          >
            {t("hero.github")}
          </a>
          <Link
            className="border-primary text-primary hover:bg-accent rounded-sm border px-5 py-2.5 text-sm font-medium"
            href={docsHref}
          >
            {t("hero.docs")}
          </Link>
          <Link
            className="border-primary text-primary hover:bg-accent rounded-sm border px-5 py-2.5 text-sm font-medium"
            href="/screenshots"
          >
            {t("hero.screens")}
          </Link>
        </div>

        <dl className="border-border mt-12 max-w-2xl border-t text-sm">
          {facts.map((fact) => (
            <div
              className="border-border flex items-baseline justify-between gap-4 border-b py-2.5 last:border-b-0"
              key={fact}
            >
              <dt className="text-muted-foreground">
                {t(`hero.facts.${fact}.label`)}
              </dt>
              <dd className="text-foreground tabular-nums">
                {t(`hero.facts.${fact}.value`)}
              </dd>
            </div>
          ))}
        </dl>

        <div className="border-border mt-10 max-w-2xl border-t pt-6">
          <p className="text-foreground text-sm font-medium">
            {t("hero.status.title")}
          </p>
          <Status release={getLatestRelease()} />
        </div>

        <figure className="mt-14">
          <BrowserFrame address="publisher.example / catalog">
            <Image
              alt={t("hero.screenshot.alt")}
              className="w-full"
              placeholder="blur"
              priority
              sizes="(min-width: 1280px) 1152px, 100vw"
              src={heroImage}
            />
          </BrowserFrame>
          <figcaption className="text-muted-foreground mt-3 text-sm">
            {t("hero.screenshot.caption")}
          </figcaption>
        </figure>
      </div>
    </section>
  );
};

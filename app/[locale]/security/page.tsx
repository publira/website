import { formatRichMessage } from "@publira/intl/react";
import type { Metadata } from "next";
import type { ReactNode } from "react";

import { getGuideRenderers } from "#components/guide-renderers";
import { Link } from "#components/localized-link";
import { ExternalLink, PageSection, PageShell } from "#components/page-shell";
import { code, strong } from "#components/rich-text";
import { getMessages } from "#i18n/server";
import { getPageMetadata } from "#lib/page-metadata";
import {
  organizationSecurityPolicyUrl,
  platformRepository,
  repositories,
  websiteRepository,
} from "#lib/repositories";
import type { Page } from "#lib/site";

const page: Page = "/security";

const advisoriesUrl = `${platformRepository.href}/security/advisories`;
const reportUrl = `${platformRepository.href}/security/advisories/new`;

// What an operator looking for a fix reads, in the order they need it.
const operatorSteps = [
  "advisories",
  "supported",
  "notes",
  "upgrading",
] as const;

// What the organization's policy asks a report to carry.
const reportContents = ["repository", "steps", "impact"] as const;

export const generateMetadata = async (): Promise<Metadata> => {
  const t = await getMessages();

  return getPageMetadata(page, {
    description: t("security.metadata.description"),
    title: t("security.metadata.title"),
  });
};

// The links the copy names, beside the guides the page resolves on a request.
const links = {
  advisories: (chunks: ReactNode) => (
    <ExternalLink href={advisoriesUrl}>{chunks}</ExternalLink>
  ),
  policy: (chunks: ReactNode) => (
    <ExternalLink href={organizationSecurityPolicyUrl}>{chunks}</ExternalLink>
  ),
  releases: (chunks: ReactNode) => (
    <Link className="text-primary underline" href="/releases">
      {chunks}
    </Link>
  ),
  report: (chunks: ReactNode) => (
    <ExternalLink href={reportUrl}>{chunks}</ExternalLink>
  ),
  code,
  strong,
};

const Security = async () => {
  const [t, guides] = await Promise.all([
    getMessages(),
    getGuideRenderers(["supportedReleases", "upgrading"]),
  ]);

  const renderers = { ...guides, ...links };

  return (
    <PageShell
      lead={t("security.lead")}
      name={t("security.metadata.title")}
      page={page}
      title={t("security.title")}
    >
      <PageSection
        id="fixes"
        lead={t("security.fixes.lead")}
        title={t("security.fixes.title")}
      >
        <ol className="text-muted-foreground list-decimal space-y-3 pl-6 leading-relaxed">
          {operatorSteps.map((step) => (
            <li className="pl-1" key={step}>
              {formatRichMessage(t, `security.fixes.steps.${step}`, renderers)}
            </li>
          ))}
        </ol>
      </PageSection>

      <PageSection
        id="reporting"
        lead={t("security.reporting.lead")}
        title={t("security.reporting.title")}
      >
        <div className="text-muted-foreground space-y-4 leading-relaxed">
          <p>{formatRichMessage(t, "security.reporting.private", renderers)}</p>
          <p className="border-border text-foreground rounded-md border px-4 py-3 text-sm">
            {formatRichMessage(t, "security.reporting.notPublic", renderers)}
          </p>
          <p>
            {formatRichMessage(t, "security.reporting.fallback", renderers)}
          </p>
          <p>{t("security.reporting.include")}</p>
          <ul className="list-disc space-y-2 pl-6">
            {reportContents.map((item) => (
              <li className="pl-1" key={item}>
                {t(`security.reporting.contents.${item}`)}
              </li>
            ))}
          </ul>
        </div>
        <h3 className="text-foreground mt-8 font-medium">
          {t("security.reporting.repositories")}
        </h3>
        <ul className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
          {[...repositories, websiteRepository].map((repository) => (
            <li key={repository.href}>
              <a
                className="text-primary hover:underline"
                href={`${repository.href}/security`}
                rel="noreferrer"
                target="_blank"
              >
                {repository.name}
              </a>
            </li>
          ))}
        </ul>
      </PageSection>

      <PageSection id="policies" title={t("security.policies.title")}>
        <div className="text-muted-foreground space-y-4 leading-relaxed">
          <p>{formatRichMessage(t, "security.policies.platform", renderers)}</p>
          <p>{formatRichMessage(t, "security.policies.others", renderers)}</p>
        </div>
      </PageSection>
    </PageShell>
  );
};

export default Security;

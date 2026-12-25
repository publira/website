import colors from "@publira/design-tokens/tokens/color.tokens.json";
import { formatRichMessage } from "@publira/intl/react";
import type { Metadata } from "next";
import type { ReactNode } from "react";

import { getGuideRenderers } from "#components/guide-renderers";
import { Link } from "#components/localized-link";
import { ExternalLink, PageSection, PageShell } from "#components/page-shell";
import { code } from "#components/rich-text";
import { getMessages } from "#i18n/server";
import { getPageMetadata } from "#lib/page-metadata";
import type { Page } from "#lib/site";

const page: Page = "/brand";

const designTokensUrl = "https://github.com/publira/design-tokens";

// The name as it is written, and the ways it is not. The strings are the
// examples themselves, so they are the same in every locale.
const correctNames = [
  { example: "Publira", key: "project" },
  { example: "publira/publira", key: "repository" },
  { example: "@publira/comic-viewer", key: "package" },
] as const;

const incorrectNames = [
  { example: "PUBLIRA", key: "capitals" },
  { example: "Publi-ra", key: "hyphen" },
  { example: "Publi Ra", key: "space" },
  { example: "publira", key: "lowercase" },
] as const;

type Role = Exclude<keyof typeof colors.color, "$type">;

// Each fill with the role that is drawn on it, in the order the tokens define
// them. The status colors and the form roles are left to the package's README.
const palette = [
  ["background", "foreground"],
  ["surface", "surface-foreground"],
  ["card", "card-foreground"],
  ["primary", "primary-foreground"],
  ["secondary", "secondary-foreground"],
  ["accent", "accent-foreground"],
  ["muted", "muted-foreground"],
  ["border"],
] as const satisfies readonly (readonly [Role, ...Role[]])[];

const getHex = (role: Role) => colors.color[role].$value.hex;

// The tags of the rich messages that do not depend on the request.
const staticRenderers = {
  code,
  screenshots: (chunks: ReactNode) => (
    <Link className="text-primary underline" href="/screenshots">
      {chunks}
    </Link>
  ),
  tokens: (chunks: ReactNode) => (
    <ExternalLink href={designTokensUrl}>{chunks}</ExternalLink>
  ),
};

export const generateMetadata = async (): Promise<Metadata> => {
  const t = await getMessages();

  return getPageMetadata(page, {
    description: t("brand.metadata.description"),
    title: t("brand.metadata.title"),
  });
};

const Brand = async () => {
  const [t, guides] = await Promise.all([
    getMessages(),
    getGuideRenderers(["branding"]),
  ]);

  const renderers = { ...guides, ...staticRenderers };

  return (
    <PageShell
      lead={t("brand.lead")}
      name={t("brand.metadata.title")}
      page={page}
      title={t("brand.title")}
    >
      <PageSection
        id="name"
        lead={t("brand.name.lead")}
        title={t("brand.name.title")}
      >
        <div className="text-muted-foreground space-y-4 leading-relaxed">
          <p>{formatRichMessage(t, "brand.name.rule", renderers)}</p>
          <p>{t("brand.name.otherLanguages")}</p>
        </div>
        <div className="mt-8 grid gap-8 sm:grid-cols-2">
          <div>
            <h3 className="text-foreground font-medium">
              {t("brand.name.correct.title")}
            </h3>
            <ul className="text-muted-foreground mt-3 space-y-3 text-sm leading-relaxed">
              {correctNames.map(({ example, key }) => (
                <li key={key}>
                  <code className="text-foreground wrap-anywhere">
                    {example}
                  </code>
                  <span className="block">
                    {t(`brand.name.correct.items.${key}`)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-foreground font-medium">
              {t("brand.name.incorrect.title")}
            </h3>
            <ul className="text-muted-foreground mt-3 space-y-3 text-sm leading-relaxed">
              {incorrectNames.map(({ example, key }) => (
                <li key={key}>
                  {/* Struck through, so the example is not read as a spelling
                      to copy. */}
                  <code className="text-foreground wrap-anywhere">
                    <del>{example}</del>
                  </code>
                  <span className="block">
                    {t(`brand.name.incorrect.items.${key}`)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <p className="text-muted-foreground mt-8 leading-relaxed">
          {t("brand.name.license")}
        </p>
      </PageSection>

      <PageSection
        id="colors"
        lead={t("brand.colors.lead")}
        title={t("brand.colors.title")}
      >
        <div className="text-muted-foreground space-y-4 leading-relaxed">
          <p>{formatRichMessage(t, "brand.colors.source", renderers)}</p>
          <p>{formatRichMessage(t, "brand.colors.scope", renderers)}</p>
        </div>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2">
          {palette.map((roles) => {
            const [fill] = roles;

            return (
              <li
                className="border-border bg-card overflow-hidden rounded-md border"
                key={fill}
              >
                <div aria-hidden="true" className="border-border flex border-b">
                  {roles.map((role) => (
                    // A swatch shows a value instead of playing a role, so it
                    // is the one place a color is set inline rather than
                    // through a token's class.
                    <span
                      className="h-16 flex-1"
                      key={role}
                      style={{ backgroundColor: getHex(role) }}
                    />
                  ))}
                </div>
                <div className="px-4 py-3 text-sm">
                  <dl className="space-y-1">
                    {roles.map((role) => (
                      <div
                        className="flex flex-wrap justify-between gap-x-4"
                        key={role}
                      >
                        <dt>
                          <code className="text-foreground wrap-anywhere">
                            {role}
                          </code>
                        </dt>
                        <dd className="text-muted-foreground font-mono select-all">
                          {getHex(role)}
                        </dd>
                      </div>
                    ))}
                  </dl>
                  <p className="text-muted-foreground mt-3 leading-relaxed">
                    {t(`brand.colors.roles.${fill}`)}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      </PageSection>

      <PageSection
        id="samples"
        lead={t("brand.samples.lead")}
        title={t("brand.samples.title")}
      >
        <div className="text-muted-foreground space-y-4 leading-relaxed">
          <p>{formatRichMessage(t, "brand.samples.seed", renderers)}</p>
          <p>{formatRichMessage(t, "brand.samples.tenant", renderers)}</p>
        </div>
      </PageSection>
    </PageShell>
  );
};

export default Brand;

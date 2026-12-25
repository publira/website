import colors from "@publira/design-tokens/tokens/color.tokens.json";
import { formatRichMessage } from "@publira/intl/react";
import type { Metadata } from "next";
import type { ReactNode } from "react";

import { getGuideRenderers } from "#components/guide-renderers";
import { Link } from "#components/localized-link";
import { ExternalLink, PageSection, PageShell } from "#components/page-shell";
import { code, strong } from "#components/rich-text";
import { getMessages } from "#i18n/server";
import { getPageMetadata } from "#lib/page-metadata";
import type { Page } from "#lib/site";
import { organizationGitHubUrl } from "#lib/structured-data";

const page: Page = "/brand";

const platformRepository = {
  href: "https://github.com/publira/publira",
  name: "publira/publira",
};

const designTokensUrl = "https://github.com/publira/design-tokens";

// Every file is linked where it is maintained, on `main` of the platform's
// repository, so the page never serves a copy that has fallen behind.
const rawUrl = `https://raw.githubusercontent.com/${platformRepository.name}/main`;
const markPath = "assets/brand/logo-mark.svg";
const iconsPath = "packages/brand/logo-mark";

const markUrl = `${rawUrl}/${markPath}`;
const markPageUrl = `${platformRepository.href}/blob/main/${markPath}`;
const iconsUrl = `${platformRepository.href}/tree/main/${iconsPath}`;

/** The Issue the commissioned logo is tracked in. */
const commissionUrl = `${platformRepository.href}/issues/3406`;
const issuesUrl = `${platformRepository.href}/issues`;

// The side of the square the SVG is drawn on, in its own units. A string, so
// that no locale groups its digits the way it would a quantity.
const markSize = "1280";

// The icons `@publira/brand` exports, as its README lists them.
const packageIcons = [
  { corners: "rounded", file: "icon-32.png", size: 32 },
  { corners: "rounded", file: "icon-192.png", size: 192 },
  { corners: "square", file: "apple-icon-180.png", size: 180 },
] as const;

// What `app/icon.tsx` and `app/apple-icon.tsx` serve. Both sit outside the
// locale prefix.
const siteIcons = [
  { href: "/icon", key: "icon", size: 32 },
  { href: "/apple-icon", key: "appleIcon", size: 180 },
] as const;

// The name as it is written, and the ways it is not. The strings are the
// examples themselves, so they are the same in every locale.
const correctNames = [
  { example: "Publira", key: "project" },
  { example: platformRepository.name, key: "repository" },
  { example: "@publira/comic-viewer", key: "package" },
] as const;

const incorrectNames = [
  { example: "PUBLIRA", key: "capitals" },
  { example: "Publi-ra", key: "hyphen" },
  { example: "Publi Ra", key: "space" },
  { example: "publira", key: "lowercase" },
] as const;

// What is confirmed about using the name and the mark, the absence first.
const termItems = ["none", "license", "font", "logo"] as const;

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
  strong,
  commission: (chunks: ReactNode) => (
    <ExternalLink href={commissionUrl}>{chunks}</ExternalLink>
  ),
  issues: (chunks: ReactNode) => (
    <ExternalLink href={issuesUrl}>{chunks}</ExternalLink>
  ),
  // The glyph is Japanese whatever language the sentence around it is in.
  ja: (chunks: ReactNode) => <span lang="ja">{chunks}</span>,
  organization: (chunks: ReactNode) => (
    <ExternalLink href={organizationGitHubUrl}>{chunks}</ExternalLink>
  ),
  screenshots: (chunks: ReactNode) => (
    <Link className="text-primary underline" href="/screenshots">
      {chunks}
    </Link>
  ),
  terms: (chunks: ReactNode) => (
    <a className="text-primary underline" href="#terms">
      {chunks}
    </a>
  ),
  tokens: (chunks: ReactNode) => (
    <ExternalLink href={designTokensUrl}>{chunks}</ExternalLink>
  ),
};

interface FileLinkProps {
  readonly children: ReactNode;
  readonly href: string;
}

/** A file, or its page, where it is maintained. */
const FileLink = ({ children, href }: FileLinkProps) => (
  <a
    className="text-primary hover:underline"
    href={href}
    rel="noreferrer"
    target="_blank"
  >
    {children}
  </a>
);

interface MarkPreviewProps {
  readonly alt: string;
  readonly caption: string;
  /** The classes of the ground the mark is shown on. */
  readonly className: string;
}

const MarkPreview = ({ alt, caption, className }: MarkPreviewProps) => (
  <li>
    <figure>
      <div
        className={`flex justify-center rounded-md border px-4 py-8 ${className}`}
      >
        {/* The SVG as its repository serves it, which `next/image` would
            only pass through. */}
        {/* oxlint-disable-next-line nextjs/no-img-element, react-doctor/nextjs-no-img-element */}
        <img
          alt={alt}
          className="size-24"
          height={96}
          loading="lazy"
          src={markUrl}
          width={96}
        />
      </div>
      <figcaption className="text-muted-foreground mt-2 text-sm">
        {caption}
      </figcaption>
    </figure>
  </li>
);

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
      <p className="border-border text-foreground mt-8 rounded-md border px-4 py-3 text-sm leading-relaxed">
        {formatRichMessage(t, "brand.notice", renderers)}
      </p>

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
      </PageSection>

      <PageSection
        id="mark"
        lead={t("brand.mark.lead")}
        title={t("brand.mark.title")}
      >
        <p className="border-border text-foreground rounded-md border px-4 py-3 text-sm leading-relaxed">
          {formatRichMessage(t, "brand.mark.provisional", renderers)}
        </p>
        <ul className="mt-6 grid grid-cols-2 gap-4">
          <MarkPreview
            alt={t("brand.mark.previews.light.alt")}
            caption={t("brand.mark.previews.light.caption")}
            className="border-border bg-card"
          />
          <MarkPreview
            alt={t("brand.mark.previews.dark.alt")}
            caption={t("brand.mark.previews.dark.caption")}
            className="border-foreground bg-foreground"
          />
        </ul>
        <p className="text-muted-foreground mt-6 leading-relaxed">
          {formatRichMessage(t, "brand.mark.description", renderers)}
        </p>
        <h3 className="text-foreground mt-8 font-medium">
          {t("brand.mark.source.title")}
        </h3>
        <p className="text-muted-foreground mt-3 leading-relaxed">
          {t("brand.mark.source.body")}
        </p>
        <ul className="mt-3 space-y-2 text-sm">
          <li>
            <FileLink href={markUrl}>
              {t("brand.mark.source.files.svg", { size: markSize })}
            </FileLink>
          </li>
          <li>
            <FileLink href={markPageUrl}>
              {t("brand.mark.source.files.page")}
            </FileLink>
          </li>
        </ul>
      </PageSection>

      <PageSection
        id="icons"
        lead={t("brand.icons.lead")}
        title={t("brand.icons.title")}
      >
        <h3 className="text-foreground font-medium">
          {t("brand.icons.package.title")}
        </h3>
        <p className="text-muted-foreground mt-3 leading-relaxed">
          {formatRichMessage(t, "brand.icons.package.body", renderers)}
        </p>
        <ul className="mt-3 space-y-2 text-sm">
          {packageIcons.map(({ corners, file, size }) => (
            <li key={file}>
              <FileLink href={`${rawUrl}/${iconsPath}/${file}`}>
                {t(`brand.icons.package.files.${corners}`, { size })}
              </FileLink>
            </li>
          ))}
          <li>
            <FileLink href={iconsUrl}>
              {t("brand.icons.package.directory")}
            </FileLink>
          </li>
        </ul>
        <h3 className="text-foreground mt-8 font-medium">
          {t("brand.icons.site.title")}
        </h3>
        <p className="text-muted-foreground mt-3 leading-relaxed">
          {formatRichMessage(t, "brand.icons.site.body", renderers)}
        </p>
        <ul className="mt-3 space-y-2 text-sm">
          {siteIcons.map(({ href, key, size }) => (
            <li key={key}>
              <FileLink href={href}>
                {t(`brand.icons.site.files.${key}`, { size })}
              </FileLink>
            </li>
          ))}
        </ul>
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
        id="terms"
        lead={t("brand.terms.lead")}
        title={t("brand.terms.title")}
      >
        <ul className="text-muted-foreground list-disc space-y-3 pl-6 leading-relaxed">
          {termItems.map((item) => (
            <li className="pl-1" key={item}>
              {formatRichMessage(t, `brand.terms.items.${item}`, renderers)}
            </li>
          ))}
        </ul>
        <p className="text-muted-foreground mt-6 leading-relaxed">
          {formatRichMessage(t, "brand.terms.ask", renderers)}
        </p>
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

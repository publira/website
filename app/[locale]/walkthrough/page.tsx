import { formatRichMessage } from "@publira/intl/react";
import type { Metadata } from "next";
import Image from "next/image";
import { Fragment } from "react";
import type { ReactNode } from "react";

import { BrowserFrame } from "#components/browser-frame";
import { GuideLinks } from "#components/guide-links";
import { getGuideRenderers } from "#components/guide-renderers";
import { Link } from "#components/localized-link";
import { PageSection, PageShell } from "#components/page-shell";
import { PhoneFrame } from "#components/phone-frame";
import { code, strong } from "#components/rich-text";
import { ScreenshotDialog } from "#components/screenshot-dialog";
import type { Messages } from "#i18n/messages";
import { getMessages } from "#i18n/server";
import type { GuideKey } from "#lib/guides";
import { getPageMetadata } from "#lib/page-metadata";
import { getScreenshotView } from "#lib/screenshots";
import type { Page } from "#lib/site";

const page: Page = "/walkthrough";

// Where each app's screens are seen, as `/screenshots` frames them, so a
// picture here and the same picture there read as one screen.
const surfaces = {
  admin: { address: "admin.publisher.example", frame: "browser" },
  host: { address: "publisher.example", frame: "browser" },
  mobile: { frame: "phone" },
  platform: { address: "platform.publira.example", frame: "browser" },
} as const;

type Surface = keyof typeof surfaces;

type ScreenKey = Parameters<typeof getScreenshotView>[1];

/**
 * A picture and the app it is of. The key names that app first, so a picture
 * filed under the wrong app fails the type check.
 */
type Screen = {
  [S in Surface]: {
    readonly key: Extract<ScreenKey, `${S}.${string}`>;
    readonly surface: S;
  };
}[Surface];

type WalkthroughMessages = Messages["walkthrough"];

type Actor = Exclude<
  keyof WalkthroughMessages["example"]["actors"],
  "roles" | "title"
>;

// A path's key in the catalog is also its section's fragment, the same in
// every locale.
type PathId = "branding" | "publishing" | "royalties" | "selling";

/** A step's key in the catalog, such as `publishing.steps.authors`. */
type StepKey = {
  [P in PathId]: `${P}.steps.${keyof WalkthroughMessages[P]["steps"] & string}`;
}[PathId];

interface Step {
  /** Who acts, by the name the catalog gives them. */
  readonly actor: Actor;
  /** The guides that hold the step's procedure, most relevant first. */
  readonly guides?: readonly GuideKey[];
  readonly key: StepKey;
  /** The screen the step happens on, or the one its result shows on. */
  readonly screen?: Screen;
}

interface Path {
  readonly id: PathId;
  readonly steps: readonly Step[];
}

// Each path's steps in the order the guides have the work done. A publisher's
// staff hold one of three roles, and the actor of a step is the least of them
// the documentation lets do it.
const publishing: Path = {
  id: "publishing",
  steps: [
    {
      actor: "editor",
      guides: ["authors"],
      key: "publishing.steps.authors",
      screen: { key: "admin.authors.views.roles", surface: "admin" },
    },
    {
      actor: "editor",
      guides: ["creatingSeries", "authorCredits"],
      key: "publishing.steps.series",
      screen: { key: "admin.series.views.form", surface: "admin" },
    },
    {
      actor: "editor",
      guides: ["creatingEpisode", "episodePages"],
      key: "publishing.steps.pages",
      screen: { key: "admin.episodes.views.pages", surface: "admin" },
    },
    {
      actor: "editor",
      guides: ["schedulingEpisode"],
      key: "publishing.steps.schedule",
      screen: { key: "admin.episodes.views.schedule", surface: "admin" },
    },
    {
      actor: "editor",
      guides: ["releaseCalendar"],
      key: "publishing.steps.calendar",
      screen: { key: "admin.episodes.views.calendar", surface: "admin" },
    },
    {
      actor: "editor",
      guides: ["scheduledPublication"],
      key: "publishing.steps.storefront",
      screen: { key: "host.seriesDetail", surface: "host" },
    },
  ],
};

const selling: Path = {
  id: "selling",
  steps: [
    {
      actor: "editor",
      guides: ["pricing"],
      key: "selling.steps.price",
      screen: { key: "admin.episodes.views.list", surface: "admin" },
    },
    {
      actor: "revenue",
      guides: ["paymentProviders"],
      key: "selling.steps.provider",
      screen: { key: "admin.payments.views.checkout", surface: "admin" },
    },
    {
      actor: "reader",
      guides: ["buyingAndReading"],
      key: "selling.steps.buy",
    },
    {
      actor: "reader",
      key: "selling.steps.read",
      screen: { key: "host.viewer.views.spread", surface: "host" },
    },
    {
      actor: "reader",
      key: "selling.steps.bookshelf",
      screen: { key: "host.account.views.purchases", surface: "host" },
    },
    {
      actor: "reader",
      key: "selling.steps.app",
      screen: { key: "mobile.library.views.purchases", surface: "mobile" },
    },
    {
      actor: "revenue",
      guides: ["refundingFromConsole", "purchasesCsv"],
      key: "selling.steps.locate",
      screen: { key: "admin.payments.views.purchases", surface: "admin" },
    },
  ],
};

const royalties: Path = {
  id: "royalties",
  steps: [
    {
      actor: "revenue",
      guides: ["authorShares"],
      key: "royalties.steps.shares",
    },
    {
      actor: "revenue",
      guides: ["revenue", "reportCsv"],
      key: "royalties.steps.revenue",
      screen: { key: "admin.reports.views.revenue", surface: "admin" },
    },
    {
      actor: "revenue",
      guides: ["openMonth"],
      key: "royalties.steps.openMonth",
      screen: { key: "admin.reports.views.royalties", surface: "admin" },
    },
    {
      actor: "revenue",
      guides: ["closingMonth"],
      key: "royalties.steps.close",
    },
    {
      actor: "revenue",
      guides: ["statementCsv"],
      key: "royalties.steps.statement",
      screen: { key: "admin.reports.views.statement", surface: "admin" },
    },
    {
      actor: "revenue",
      guides: ["royalties", "royaltyTax"],
      key: "royalties.steps.pay",
    },
  ],
};

const branding: Path = {
  id: "branding",
  steps: [
    {
      actor: "operator",
      guides: ["objectStorage", "platformEmail"],
      key: "branding.steps.install",
      screen: { key: "platform.settings.views.storage", surface: "platform" },
    },
    {
      actor: "operator",
      guides: ["creatingTenant", "tenantDomain", "tenantStaff"],
      key: "branding.steps.tenant",
      screen: { key: "platform.tenants.views.profile", surface: "platform" },
    },
    {
      actor: "admin",
      guides: ["branding"],
      key: "branding.steps.look",
      screen: { key: "admin.theme.views.preview", surface: "admin" },
    },
    {
      actor: "reader",
      key: "branding.steps.site",
      screen: { key: "host.catalog", surface: "host" },
    },
    {
      actor: "operator",
      guides: ["appManifest", "mobileBuilding", "storeSubmission"],
      key: "branding.steps.app",
    },
    {
      actor: "reader",
      key: "branding.steps.appBrand",
      screen: { key: "mobile.catalog", surface: "mobile" },
    },
  ],
};

// The paths in the order a series goes through them, which is also the order
// of the links at the top of the page.
const paths = [publishing, selling, royalties, branding] as const;

// What the example is made of, from the publisher down to the one sale.
const exampleFacts = [
  "publisher",
  "series",
  "episode",
  "sale",
  "reports",
] as const;

// Everyone a step can name, the operator last.
const actors = [
  "editor",
  "reader",
  "revenue",
  "admin",
  "operator",
] as const satisfies readonly Actor[];

// Each party's part of the setup, in the order the last path meets it.
const operatorSetup = ["tenant", "domain", "storage", "mail", "app"] as const;

const publisherSetup = ["brand", "pages", "staff", "accounts"] as const;

const nextPages = ["screenshots", "publishers", "gettingStarted"] as const;

// The guides the running text names, each by a tag of its key.
const inlineGuides = [
  "authorStatements",
  "gettingStarted",
  "tenantStaff",
] as const satisfies readonly GuideKey[];

export const generateMetadata = async (): Promise<Metadata> => {
  const t = await getMessages();

  return getPageMetadata(page, {
    description: t("walkthrough.metadata.description"),
    title: t("walkthrough.metadata.title"),
  });
};

// The links the copy names, beside the guides the page resolves on a request.
const links = {
  publishers: (chunks: ReactNode) => (
    <Link className="text-primary underline" href="/publishers">
      {chunks}
    </Link>
  ),
  screenshots: (chunks: ReactNode) => (
    <Link className="text-primary underline" href="/screenshots">
      {chunks}
    </Link>
  ),
  code,
  strong,
};

const getRenderers = async () => ({
  ...(await getGuideRenderers(inlineGuides)),
  ...links,
});

// A part is handed what the page read once, rather than reading the catalog
// and resolving the guides again for itself.
interface PartProps {
  readonly renderers: Awaited<ReturnType<typeof getRenderers>>;
  readonly t: Awaited<ReturnType<typeof getMessages>>;
}

interface StepScreenProps extends Pick<PartProps, "t"> {
  /** What the step's text says the picture shows, for the enlarged view. */
  readonly caption: string;
  readonly screen: Screen;
}

/**
 * The gallery's picture of a step's screen, in the frame of the app it is of.
 * Selecting it opens it at full size, as it does in the gallery.
 */
const StepScreen = ({ caption, screen, t }: StepScreenProps) => {
  const view = getScreenshotView(t, screen.key);
  const surface = surfaces[screen.surface];

  const address =
    "address" in surface ? surface.address : t("screens.mobile.address");

  // A screen with one picture is named by its title alone.
  const openLabel =
    view.label === view.title
      ? t("screens.dialog.open", { address, title: view.title })
      : t("screens.dialog.openView", {
          address,
          title: view.title,
          view: view.label,
        });

  const dialog = {
    caption,
    closeLabel: t("screens.dialog.close"),
    thumbnailsLabel: t("screens.dialog.thumbnails", { title: view.title }),
    title: view.label,
    views: [
      {
        openLabel,
        image: view.image,
        label: view.label,
        position: t("screens.dialog.position", { current: 1, total: 1 }),
      },
    ],
  };

  if (surface.frame === "phone") {
    return (
      <div className="mx-auto max-w-60">
        <ScreenshotDialog {...dialog} orientation="portrait">
          <PhoneFrame>
            <Image
              alt={view.label}
              className="w-full"
              placeholder="blur"
              sizes="240px"
              src={view.image}
            />
          </PhoneFrame>
        </ScreenshotDialog>
      </div>
    );
  }

  return (
    <ScreenshotDialog {...dialog} orientation="landscape">
      <BrowserFrame address={address}>
        <Image
          alt={view.label}
          className="w-full"
          placeholder="blur"
          sizes="(min-width: 1024px) 615px, 100vw"
          src={view.image}
        />
      </BrowserFrame>
    </ScreenshotDialog>
  );
};

interface StepItemProps extends PartProps {
  /** The step's place in its path, counted from one. */
  readonly number: number;
  readonly step: Step;
}

/**
 * One step: who acts, what they do, and what appears, with the guides for the
 * procedure. Where the step has a picture, the text is the picture's caption,
 * beside it on a wide screen and above it on a narrow one.
 */
const StepItem = ({ number, renderers, step, t }: StepItemProps) => {
  const text = (
    <>
      <h3 className="font-display text-foreground flex gap-3 text-xl">
        <span className="text-primary tabular-nums">{number}</span>
        <span className="break-phrase text-balance">
          {t(`walkthrough.${step.key}.title`)}
        </span>
      </h3>
      <dl className="mt-4 grid grid-cols-1 gap-x-5 leading-relaxed sm:grid-cols-[auto_1fr] sm:gap-y-3">
        <dt className="text-foreground font-medium">
          {t("walkthrough.step.who")}
        </dt>
        <dd className="text-foreground">
          {t(`walkthrough.example.actors.${step.actor}.name`)}
        </dd>
        <dt className="text-foreground mt-3 font-medium sm:mt-0">
          {t("walkthrough.step.action")}
        </dt>
        <dd className="text-muted-foreground">
          {formatRichMessage(t, `walkthrough.${step.key}.action`, renderers)}
        </dd>
        <dt className="text-foreground mt-3 font-medium sm:mt-0">
          {t("walkthrough.step.result")}
        </dt>
        <dd className="text-muted-foreground">
          {formatRichMessage(t, `walkthrough.${step.key}.result`, renderers)}
        </dd>
      </dl>
      {step.guides ? <GuideLinks keys={step.guides} /> : null}
    </>
  );

  return (
    <li className="border-border border-t pt-8">
      {step.screen ? (
        <figure className="grid gap-8 lg:grid-cols-12 lg:gap-12">
          <figcaption className="lg:col-span-5">{text}</figcaption>
          <div className="lg:col-span-7">
            <StepScreen
              caption={t(`walkthrough.${step.key}.result`)}
              screen={step.screen}
              t={t}
            />
          </div>
        </figure>
      ) : (
        <div className="max-w-2xl">{text}</div>
      )}
    </li>
  );
};

interface PathSectionProps extends PartProps {
  /** What follows the steps, such as who else reads their result. */
  readonly children?: ReactNode;
  /** What has to be said before the first step. */
  readonly notice?: ReactNode;
  readonly path: Path;
}

/** A path as a section: its steps, numbered in the order they are done. */
const PathSection = ({
  children,
  notice,
  path,
  renderers,
  t,
}: PathSectionProps) => (
  <PageSection
    id={path.id}
    lead={t(`walkthrough.${path.id}.lead`)}
    title={t(`walkthrough.${path.id}.title`)}
  >
    {notice}
    <ol className="mt-8 space-y-10">
      {path.steps.map((step, index) => (
        <StepItem
          key={step.key}
          number={index + 1}
          renderers={renderers}
          step={step}
          t={t}
        />
      ))}
    </ol>
    {children}
  </PageSection>
);

interface SetupListProps<Key extends string> {
  readonly keys: readonly Key[];
  /** The text of the item `key` names. */
  readonly text: (key: Key) => ReactNode;
  readonly title: string;
}

/** One party's part of the setup, in a frame beside the other's. */
const SetupList = <Key extends string>({
  keys,
  text,
  title,
}: SetupListProps<Key>) => (
  <div className="border-border rounded-md border px-5 py-4">
    <h4 className="text-foreground font-medium">{title}</h4>
    <ul className="text-muted-foreground mt-3 list-disc space-y-2 pl-6 leading-relaxed">
      {keys.map((key) => (
        <li className="pl-1" key={key}>
          {text(key)}
        </li>
      ))}
    </ul>
  </div>
);

const Example = ({ renderers, t }: PartProps) => (
  <PageSection
    id="example"
    lead={t("walkthrough.example.lead")}
    title={t("walkthrough.example.title")}
  >
    <ul className="text-muted-foreground max-w-3xl list-disc space-y-2 pl-6 leading-relaxed">
      {exampleFacts.map((fact) => (
        <li className="pl-1" key={fact}>
          {formatRichMessage(t, `walkthrough.example.facts.${fact}`, renderers)}
        </li>
      ))}
    </ul>
    <h3 className="text-foreground mt-8 font-medium">
      {t("walkthrough.example.actors.title")}
    </h3>
    <dl className="mt-3 grid max-w-3xl grid-cols-1 gap-x-6 leading-relaxed sm:grid-cols-[auto_1fr] sm:gap-y-3">
      {actors.map((actor) => (
        <Fragment key={actor}>
          <dt className="text-foreground mt-3 font-medium first:mt-0 sm:mt-0">
            {t(`walkthrough.example.actors.${actor}.name`)}
          </dt>
          <dd className="text-muted-foreground">
            {t(`walkthrough.example.actors.${actor}.role`)}
          </dd>
        </Fragment>
      ))}
    </dl>
    <p className="text-muted-foreground mt-6 max-w-3xl leading-relaxed">
      {formatRichMessage(t, "walkthrough.example.actors.roles", renderers)}{" "}
      {t("walkthrough.guidesNote")}
    </p>
  </PageSection>
);

const Walkthrough = async () => {
  const [t, renderers] = await Promise.all([getMessages(), getRenderers()]);

  return (
    <PageShell
      lead={t("walkthrough.lead")}
      name={t("walkthrough.metadata.title")}
      note={t("footer.seedData")}
      page={page}
      title={t("walkthrough.title")}
      width="wide"
    >
      <nav aria-label={t("walkthrough.pathsLabel")} className="mt-10">
        <ol className="grid gap-4 sm:grid-cols-2">
          {paths.map((path, index) => (
            <li key={path.id}>
              <a
                className="border-border hover:border-primary block h-full rounded-md border px-5 py-4"
                href={`#${path.id}`}
              >
                <span className="font-display text-primary flex gap-3 text-lg">
                  <span className="tabular-nums">{index + 1}</span>
                  <span className="break-phrase">
                    {t(`walkthrough.${path.id}.title`)}
                  </span>
                </span>
                <span className="text-muted-foreground mt-1 block text-sm leading-relaxed">
                  {t(`walkthrough.${path.id}.summary`)}
                </span>
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <Example renderers={renderers} t={t} />

      <PathSection path={publishing} renderers={renderers} t={t} />
      <PathSection path={selling} renderers={renderers} t={t} />
      <PathSection
        notice={
          <p className="border-border text-foreground max-w-3xl rounded-md border px-4 py-3 leading-relaxed">
            {t("walkthrough.royalties.boundary")}
          </p>
        }
        path={royalties}
        renderers={renderers}
        t={t}
      >
        <p className="text-muted-foreground border-border mt-10 max-w-3xl border-t pt-8 leading-relaxed">
          {formatRichMessage(t, "walkthrough.royalties.authors", renderers)}
        </p>
      </PathSection>
      <PathSection path={branding} renderers={renderers} t={t}>
        <div className="border-border mt-10 border-t pt-8">
          <h3 className="text-foreground font-medium">
            {t("walkthrough.branding.split.title")}
          </h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <SetupList
              keys={operatorSetup}
              text={(item) =>
                t(`walkthrough.branding.split.operator.items.${item}`)
              }
              title={t("walkthrough.branding.split.operator.title")}
            />
            <SetupList
              keys={publisherSetup}
              text={(item) =>
                t(`walkthrough.branding.split.publisher.items.${item}`)
              }
              title={t("walkthrough.branding.split.publisher.title")}
            />
          </div>
          <p className="text-muted-foreground mt-6 max-w-3xl leading-relaxed">
            {formatRichMessage(t, "walkthrough.branding.split.more", renderers)}
          </p>
        </div>
      </PathSection>

      <PageSection id="next" title={t("walkthrough.next.title")}>
        <ul className="text-muted-foreground max-w-3xl list-disc space-y-2 pl-6 leading-relaxed">
          {nextPages.map((item) => (
            <li className="pl-1" key={item}>
              {formatRichMessage(
                t,
                `walkthrough.next.items.${item}`,
                renderers
              )}
            </li>
          ))}
        </ul>
      </PageSection>
    </PageShell>
  );
};

export default Walkthrough;

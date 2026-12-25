// The documentation pages the rest of the site links to by name: a screenshot
// to the guide for the task it shows, a step of the walkthrough to its
// procedure. A guide is a page's URL below the version and, for a heading, the
// id rehype-slug gives it in the English article; a translation words the
// heading, and with it the id, in its own language, which `resolveGuide`
// follows. Neither the page titles nor the headings are repeated here or in
// the catalogs: a link shows the text the documentation itself has in the
// reader's language.

export interface Guide {
  readonly hash?: string;
  /** The URL segments below the version: `["deployments", "overview"]`. */
  readonly slug: readonly string[];
}

const at = (path: string, hash?: string): Guide => ({
  hash,
  slug: path.split("/"),
});

// The pages more than one guide leads into.
const consoleApiKeysAndWebhooksPage = "console/api-keys-and-webhooks";
const consoleCatalogAuthorsPage = "console/catalog/authors";
const consoleCatalogEpisodesPage = "console/catalog/episodes";
const consoleReportsAndRoyaltiesPage = "console/reports-and-royalties";
const consoleSellingEpisodesPage = "console/selling-episodes";
const deploymentsReleasesPage = "deployments/releases";
const mobileAppAppManifestPage = "mobile-app/app-manifest";

export const guides = {
  announcements: at("console/setup/announcements"),
  apiKeys: at(consoleApiKeysAndWebhooksPage, "api-keys"),
  appLinks: at("mobile-app/app-links"),
  appManifest: at(mobileAppAppManifestPage),
  auditLog: at("console/setup/audit-log"),
  authorCredits: at(consoleCatalogAuthorsPage, "crediting-authors"),
  authorShares: at(consoleReportsAndRoyaltiesPage, "what-an-author-is-owed"),
  authorStatements: at(
    consoleReportsAndRoyaltiesPage,
    "what-a-linked-author-reads-of-a-statement"
  ),
  authors: at(consoleCatalogAuthorsPage),
  branding: at("console/setup/branding"),
  buyingAndReading: at(consoleSellingEpisodesPage, "buying-and-reading"),
  closingMonth: at(consoleReportsAndRoyaltiesPage, "closing-a-month"),
  contactMessages: at("console/readers/contact-messages"),
  creatingEpisode: at(consoleCatalogEpisodesPage, "creating-an-episode"),
  creatingSeries: at("console/catalog/series", "creating-a-series"),
  creatingTenant: at("operations/tenants", "creating-a-tenant"),
  episodePages: at(consoleCatalogEpisodesPage, "adding-the-pages"),
  gettingStarted: at("getting-started"),
  mobileBuilding: at("mobile-app/building"),
  objectStorage: at("operations/object-storage"),
  openMonth: at(consoleReportsAndRoyaltiesPage, "reading-the-open-month"),
  paymentProviders: at(
    consoleSellingEpisodesPage,
    "choosing-a-payment-provider"
  ),
  platformConsole: at("operations/platform-console"),
  platformEmail: at("operations/email"),
  pricing: at(consoleSellingEpisodesPage, "price-and-reading-period"),
  purchasesCsv: at(consoleSellingEpisodesPage, "downloading-the-purchases"),
  refundingFromConsole: at(
    consoleSellingEpisodesPage,
    "refunding-from-the-console"
  ),
  releaseCalendar: at(consoleCatalogEpisodesPage, "what-goes-out-when"),
  releasePolicy: at(deploymentsReleasesPage),
  reportCsv: at(consoleReportsAndRoyaltiesPage, "downloading-a-report-as-csv"),
  revenue: at(consoleReportsAndRoyaltiesPage, "revenue"),
  royalties: at(consoleReportsAndRoyaltiesPage, "royalties"),
  royaltyTax: at(consoleReportsAndRoyaltiesPage, "tax-and-withholding"),
  scheduledPublication: at(
    consoleCatalogEpisodesPage,
    "when-a-scheduled-episode-appears"
  ),
  schedulingEpisode: at(consoleCatalogEpisodesPage, "setting-the-time"),
  sellingInApp: at(consoleSellingEpisodesPage, "selling-in-the-app"),
  signInProviders: at("console/sign-in"),
  sitePages: at("console/setup/pages"),
  statementCsv: at(
    consoleReportsAndRoyaltiesPage,
    "exporting-a-statement-as-csv"
  ),
  storeSubmission: at("mobile-app/store-submission"),
  subscriptionPlans: at("console/subscription-plans"),
  supportedReleases: at(
    deploymentsReleasesPage,
    "which-releases-receive-fixes"
  ),
  tenantDomain: at("deployments/edge", "adding-a-tenant"),
  tenantStaff: at("operations/tenant-staff"),
  upgrading: at("deployments/upgrading"),
  users: at("operations/users"),
  webPush: at("operations/web-push"),
  webhooks: at(consoleApiKeysAndWebhooksPage, "webhook-endpoints"),
} satisfies Record<string, Guide>;

export type GuideKey = keyof typeof guides;

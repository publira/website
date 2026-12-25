// The documentation pages the rest of the site links to by name, such as a
// screenshot to the guide for the task it shows. A guide is a page's URL below the
// version and, for a heading, the id rehype-slug gives it in the English
// article; a translation words the heading, and with it the id, in its own
// language, which `resolveGuide` follows. Neither the page titles nor the
// headings are repeated here or in the catalogs: a link shows the text the
// documentation itself has in the reader's language.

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

export const guides = {
  announcements: at("console/setup/announcements"),
  apiKeys: at(consoleApiKeysAndWebhooksPage, "api-keys"),
  appLinks: at("mobile-app/app-links"),
  auditLog: at("console/setup/audit-log"),
  authorCredits: at(consoleCatalogAuthorsPage, "crediting-authors"),
  authors: at(consoleCatalogAuthorsPage),
  branding: at("console/setup/branding"),
  closingMonth: at(consoleReportsAndRoyaltiesPage, "closing-a-month"),
  contactMessages: at("console/readers/contact-messages"),
  creatingSeries: at("console/catalog/series", "creating-a-series"),
  creatingTenant: at("operations/tenants", "creating-a-tenant"),
  episodePages: at(consoleCatalogEpisodesPage, "adding-the-pages"),
  objectStorage: at("operations/object-storage"),
  paymentProviders: at(
    consoleSellingEpisodesPage,
    "choosing-a-payment-provider"
  ),
  platformConsole: at("operations/platform-console"),
  platformEmail: at("operations/email"),
  releasePolicy: at(deploymentsReleasesPage),
  revenue: at(consoleReportsAndRoyaltiesPage, "revenue"),
  schedulingEpisode: at(consoleCatalogEpisodesPage, "setting-the-time"),
  sellingInApp: at(consoleSellingEpisodesPage, "selling-in-the-app"),
  signInProviders: at("console/sign-in"),
  sitePages: at("console/setup/pages"),
  subscriptionPlans: at("console/subscription-plans"),
  supportedReleases: at(
    deploymentsReleasesPage,
    "which-releases-receive-fixes"
  ),
  tenantStaff: at("operations/tenant-staff"),
  upgrading: at("deployments/upgrading"),
  users: at("operations/users"),
  webPush: at("operations/web-push"),
  webhooks: at(consoleApiKeysAndWebhooksPage, "webhook-endpoints"),
} satisfies Record<string, Guide>;

export type GuideKey = keyof typeof guides;

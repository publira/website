import type { GuideKey } from "#lib/guides";
import type { ScreenshotKey } from "#lib/screenshots";

/**
 * The guides that tell how to do what a screen shows. A screen readers use,
 * which the documentation has no procedure for, has none, and neither does a
 * screen whose only match would be a landing page.
 */
export const screenshotGuides: Partial<
  Record<ScreenshotKey, readonly GuideKey[]>
> = {
  "admin.auditLog": ["auditLog"],
  "admin.authors": ["authors", "authorCredits"],
  "admin.contact": ["contactMessages"],
  "admin.episodes": ["schedulingEpisode", "episodePages"],
  "admin.integrations": ["apiKeys", "webhooks"],
  "admin.payments": ["paymentProviders", "sellingInApp", "subscriptionPlans"],
  "admin.reports": ["revenue", "closingMonth"],
  "admin.series": ["creatingSeries"],
  "admin.signIn": ["signInProviders", "appLinks"],
  "admin.site": ["sitePages", "announcements"],
  "admin.theme": ["branding"],
  "mail.announcement": ["announcements"],
  "mail.contactMessage": ["contactMessages"],
  "platform.dashboard": ["platformConsole"],
  "platform.settings": ["objectStorage", "platformEmail", "webPush"],
  "platform.tenants": ["creatingTenant", "tenantStaff"],
  "platform.users": ["users"],
};

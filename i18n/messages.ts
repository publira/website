import type { Locale } from "#i18n/routing";
import type reference from "#messages/en.json";

export type Messages = typeof reference;

// Typing each catalog as the source's shape fails the build when a
// translation is missing a key the source has.
const load = async (catalog: Promise<{ default: Messages }>) => {
  const { default: messages } = await catalog;

  return messages;
};

const catalogs: Record<Locale, () => Promise<Messages>> = {
  en: () => load(import("#messages/en.json", { with: { type: "json" } })),
  ja: () => load(import("#messages/ja.json", { with: { type: "json" } })),
  ko: () => load(import("#messages/ko.json", { with: { type: "json" } })),
  "zh-Hans": () =>
    load(import("#messages/zh-Hans.json", { with: { type: "json" } })),
  "zh-Hant": () =>
    load(import("#messages/zh-Hant.json", { with: { type: "json" } })),
};

export const loadMessages = (locale: Locale) => catalogs[locale]();

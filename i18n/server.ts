import { createServerMessages } from "@publira/intl/server";

import { getRootLocale } from "#i18n/locale";
import { loadMessages } from "#i18n/messages";
import type { Locale } from "#i18n/routing";

export const { getMessages } = createServerMessages(
  async (locale: Locale) => ({
    catalog: await loadMessages(locale),
    locale,
  }),
  getRootLocale
);

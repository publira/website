import { validateCatalogs } from "@publira/intl/validation";

import { loadMessages } from "#i18n/messages";
import { routing } from "#i18n/routing";

const catalogs = await Promise.all(
  routing.locales.map(
    async (locale) => [locale, await loadMessages(locale)] as const
  )
);

const errors = validateCatalogs(Object.fromEntries(catalogs));

if (errors.length > 0) {
  throw new Error(
    errors
      .map(
        ({ key, locale, message }) => `${locale} ${key || "(root)"}: ${message}`
      )
      .join("\n")
  );
}

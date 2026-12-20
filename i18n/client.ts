"use client";

import { createClientMessages } from "@publira/intl/client";

import type { Locale } from "#i18n/routing";

export const { ClientMessagesProvider, useClientLocale } = createClientMessages<
  never,
  Locale
>();

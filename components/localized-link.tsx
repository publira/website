"use client";

import NextLink from "next/link";
import { usePathname as useNextPathname } from "next/navigation";
import type { ComponentProps } from "react";

import { useClientLocale } from "#i18n/client";
import { getPathname } from "#i18n/navigation";
import { stripLocalePrefix } from "#i18n/routing";
import type { Locale } from "#i18n/routing";

export const usePathname = () => {
  const locale = useClientLocale();

  return stripLocalePrefix(useNextPathname(), locale);
};

interface LinkProps extends Omit<ComponentProps<typeof NextLink>, "href"> {
  readonly href: string;
  readonly locale?: Locale;
}

export const Link = ({
  href,
  hrefLang,
  locale,
  prefetch,
  ...props
}: LinkProps) => {
  const current = useClientLocale();
  const localized = getPathname({ href, locale: locale ?? current });

  const changesLocale = locale !== undefined && locale !== current;

  return (
    <NextLink
      {...props}
      href={localized}
      hrefLang={hrefLang ?? (changesLocale ? locale : undefined)}
      prefetch={changesLocale ? false : prefetch}
    />
  );
};

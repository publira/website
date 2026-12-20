import { renderOpenGraphImage, toLocale } from "#components/open-graph-image";
import type { Locale } from "#i18n/routing";
import { routing } from "#i18n/routing";
import { getMessages } from "#i18n/server";

export const generateStaticParams = () =>
  routing.locales.map((locale) => ({ locale }));

const getTitle = async (locale: Locale) => {
  const t = await getMessages(locale);

  return t("metadata.title", { name: t("site.name") });
};

const image = async ({ params }: { params: Promise<{ locale: string }> }) => {
  const { locale: requested } = await params;
  const locale = toLocale(requested);

  return renderOpenGraphImage(locale, await getTitle(locale));
};

export default image;

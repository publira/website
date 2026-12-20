import { renderOpenGraphImage, toLocale } from "#components/open-graph-image";
import { routing } from "#i18n/routing";
import { getMessages } from "#i18n/server";

export const generateStaticParams = () =>
  routing.locales.map((locale) => ({ locale }));

const image = async ({ params }: { params: Promise<{ locale: string }> }) => {
  const { locale: requested } = await params;
  const locale = toLocale(requested);
  const t = await getMessages(locale);

  return renderOpenGraphImage(locale, t("docs.versions.metadata.title"));
};

export default image;

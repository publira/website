import { Link } from "#components/localized-link";
import { getMessages } from "#i18n/server";

interface ScreenPathsProps {
  readonly className?: string;
}

/**
 * The way past a gallery of screens: the walkthrough, which follows a series
 * through them in order.
 */
export const ScreenPaths = async ({ className = "" }: ScreenPathsProps) => {
  const t = await getMessages();

  return (
    <Link
      className={`border-border hover:bg-accent block max-w-xl rounded-md border px-5 py-4 ${className}`}
      href="/walkthrough"
    >
      <span className="text-primary block font-medium">
        {t("screens.paths.walkthrough.title")}
      </span>
      <span className="text-muted-foreground mt-1 block text-sm leading-relaxed">
        {t("screens.paths.walkthrough.body")}
      </span>
    </Link>
  );
};

import type { Metadata } from "next";

import { JsonLd } from "#components/json-ld";
import { LibraryDetail } from "#components/library-detail";
import { SiteFooter } from "#components/site-footer";
import { SiteHeader } from "#components/site-header";
import { getRootLocale } from "#i18n/locale";
import { getAlternates, getOpenGraph } from "#i18n/metadata";
import { getMessages } from "#i18n/server";
import type { Page } from "#lib/site";
import { getPageUrl } from "#lib/structured-data";

const page: Page = "/libraries";

const comicViewerPoints = [
  "headless",
  "spreads",
  "virtualization",
  "plugins",
  "direction",
  "resolvePage",
] as const;

const epubPoints = [
  "filesystem",
  "failFast",
  "memory",
  "naming",
  "fixedLayout",
  "landmarks",
] as const;

const messageFormatPoints = [
  "pureDart",
  "conformance",
  "functions",
  "dateTime",
  "parts",
  "errors",
] as const;

const intlPoints = [
  "typed",
  "validation",
  "appRouter",
  "richMessages",
  "client",
] as const;

const nextCacheHandlersPoints = [
  "both",
  "images",
  "redisProtocol",
  "keySpaces",
  "environment",
] as const;

const designTokensPoints = [
  "roles",
  "fonts",
  "extends",
  "dtcg",
  "noBuild",
] as const;

// What a reader opens in a browser instead of installing. `kind` tells an
// application, which can also be run, from a demo of a library above.
const applications = [
  {
    key: "epubWeb",
    kind: "application",
    links: [
      {
        href: "https://epub.publira.dev/",
        label: "libraries.applications.items.epubWeb.links.open",
      },
      {
        href: "https://github.com/publira/epub-web",
        label: "libraries.applications.items.epubWeb.links.source",
      },
    ],
  },
  {
    key: "comicViewerDemo",
    kind: "demo",
    links: [
      {
        href: "https://demo.comic-viewer.publira.dev/",
        label: "libraries.applications.items.comicViewerDemo.links.open",
      },
    ],
  },
  {
    key: "comicViewerTailwindDemo",
    kind: "demo",
    links: [
      {
        href: "https://demo-tw.comic-viewer.publira.dev/",
        label:
          "libraries.applications.items.comicViewerTailwindDemo.links.open",
      },
    ],
  },
] as const;

const comicViewerCode = `import * as ComicViewer from "@publira/comic-viewer";
import "@publira/comic-viewer/default.css";

export function Reader({ pages }: ReaderProps) {
  return (
    <ComicViewer.Root
      initialReadingDirection="rtl"
      pages={pages}
    >
      <ComicViewer.Viewport />
      <ComicViewer.Toolbar />
      <ComicViewer.PageNavigation />
    </ComicViewer.Root>
  );
}`;

const epubCode = `f, err := os.Open("book.epub")
if err != nil {
	log.Fatal(err)
}
defer f.Close()

st, err := f.Stat()
if err != nil {
	log.Fatal(err)
}

opt := epub.WithCompliance(epub.LevelEBPAJ)
doc, err := epub.Decode(f, st.Size(), opt)
if err != nil {
	log.Fatal(err)
}

if err := epub.Encode(out, doc); err != nil {
	log.Fatal(err)
}`;

const messageFormatCode = `import 'package:messageformat/messageformat.dart';

final mf = MessageFormat(
  'en',
  r'''
.input {$count :number}
.match $count
0   {{No episodes}}
one {{{$count} episode}}
*   {{{$count} episodes}}
''',
  options: const MessageFormatOptions(
    bidiIsolation: BidiIsolation.none,
  ),
);

mf.format({'count': 0}); // 'No episodes'
mf.format({'count': 1}); // '1 episode'
mf.format({'count': 1000}); // '1,000 episodes'`;

const intlCode = `import { bindMessages } from "@publira/intl";

const catalog = {
  cart: { greeting: "Hello, {$name}!" },
};

const t = bindMessages(catalog, "en-US");

t("cart.greeting", { name: "Ada" }); // "Hello, Ada!"
t.getSource("cart.greeting"); // "Hello, {$name}!"
t.locale; // "en-US"`;

const nextCacheHandlersCode = `import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  cacheHandler: import.meta.resolve(
    "@publira/next-cache-handlers/incremental"
  ),
  cacheHandlers: {
    default: import.meta.resolve(
      "@publira/next-cache-handlers/use-cache"
    ),
    remote: import.meta.resolve(
      "@publira/next-cache-handlers/use-cache"
    ),
  },
  cacheMaxMemorySize: 0,
  output: "standalone",
};

export default nextConfig;`;

const designTokensCode = `@import "tailwindcss";
@import "@publira/design-tokens/theme.css";

.notice {
  background-color: var(--color-accent);
  color: var(--color-accent-foreground);
}`;

export const generateMetadata = async (): Promise<Metadata> => {
  const [locale, t] = await Promise.all([getRootLocale(), getMessages()]);
  const title = t("libraries.metadata.title");

  return {
    alternates: getAlternates(page, locale),
    description: t("libraries.metadata.description"),
    openGraph: getOpenGraph(page, locale, {
      siteName: t("site.name"),
      title,
    }),
    title,
  };
};

const Libraries = async () => {
  const [locale, t] = await Promise.all([getRootLocale(), getMessages()]);

  return (
    <>
      <JsonLd
        graph={[
          {
            "@type": "BreadcrumbList",
            itemListElement: [
              { item: getPageUrl("/", locale), name: t("site.name") },
              {
                item: getPageUrl(page, locale),
                name: t("libraries.metadata.title"),
              },
            ].map((crumb, index) => ({
              ...crumb,
              "@type": "ListItem",
              position: index + 1,
            })),
          },
        ]}
      />
      <SiteHeader section="libraries" />
      <main className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-24">
        <h1 className="font-display text-foreground break-phrase max-w-3xl text-4xl text-balance sm:text-5xl">
          {t("libraries.title")}
        </h1>
        <p className="text-muted-foreground mt-4 max-w-2xl leading-relaxed">
          {t("libraries.lead")}
        </p>
        <div className="mt-12 space-y-16">
          <LibraryDetail
            code={comicViewerCode}
            codeLabel="app/reader.tsx"
            codeLang="typescript"
            href="https://github.com/publira/comic-viewer"
            id="comic-viewer"
            install="npm install @publira/comic-viewer"
            links={[
              {
                href: "https://www.npmjs.com/package/@publira/comic-viewer",
                label: t("libraries.comicViewer.links.npm"),
              },
              {
                href: "https://github.com/publira/comic-viewer/blob/main/packages/core/CHANGELOG.md",
                label: t("libraries.comicViewer.links.changelog"),
              },
              {
                href: "https://demo.comic-viewer.publira.dev/",
                label: t("libraries.comicViewer.links.demo"),
              },
              {
                href: "https://demo-tw.comic-viewer.publira.dev/",
                label: t("libraries.comicViewer.links.demoTailwind"),
              },
            ]}
            name="@publira/comic-viewer"
            note={t("libraries.comicViewer.note")}
            points={comicViewerPoints.map((point) =>
              t(`libraries.comicViewer.points.${point}`)
            )}
            tagline={t("libraries.comicViewer.tagline")}
          />
          <LibraryDetail
            code={epubCode}
            codeLabel="main.go"
            codeLang="go"
            href="https://github.com/publira/epub"
            id="epub"
            install="go get github.com/publira/epub"
            links={[
              {
                href: "https://pkg.go.dev/github.com/publira/epub",
                label: t("libraries.epub.links.pkgGoDev"),
              },
              {
                href: "https://epub.publira.dev/",
                label: t("libraries.epub.links.epubWeb"),
              },
            ]}
            name="publira/epub"
            note={t("libraries.epub.note")}
            points={epubPoints.map((point) =>
              t(`libraries.epub.points.${point}`)
            )}
            tagline={t("libraries.epub.tagline")}
          />
          <LibraryDetail
            code={messageFormatCode}
            codeLabel="main.dart"
            codeLang="dart"
            href="https://github.com/publira/messageformat-dart"
            id="messageformat"
            install="dart pub add messageformat"
            links={[
              {
                href: "https://pub.dev/packages/messageformat",
                label: t("libraries.messageFormat.links.pubDev"),
              },
              {
                href: "https://pub.dev/packages/messageformat_datetime",
                label: t("libraries.messageFormat.links.dateTime"),
              },
            ]}
            name="publira/messageformat-dart"
            note={t("libraries.messageFormat.note")}
            points={messageFormatPoints.map((point) =>
              t(`libraries.messageFormat.points.${point}`)
            )}
            tagline={t("libraries.messageFormat.tagline")}
          />
          <LibraryDetail
            code={intlCode}
            codeLabel="messages.ts"
            codeLang="typescript"
            href="https://github.com/publira/intl"
            id="intl"
            install="npm install @publira/intl"
            links={[
              {
                href: "https://www.npmjs.com/package/@publira/intl",
                label: t("libraries.intl.links.npm"),
              },
            ]}
            name="@publira/intl"
            note={t("libraries.intl.note")}
            points={intlPoints.map((point) =>
              t(`libraries.intl.points.${point}`)
            )}
            tagline={t("libraries.intl.tagline")}
          />
          <LibraryDetail
            code={nextCacheHandlersCode}
            codeLabel="next.config.ts"
            codeLang="typescript"
            href="https://github.com/publira/next-cache-handlers"
            id="next-cache-handlers"
            install="pnpm add @publira/next-cache-handlers"
            links={[
              {
                href: "https://www.npmjs.com/package/@publira/next-cache-handlers",
                label: t("libraries.nextCacheHandlers.links.npm"),
              },
            ]}
            name="@publira/next-cache-handlers"
            note={t("libraries.nextCacheHandlers.note")}
            points={nextCacheHandlersPoints.map((point) =>
              t(`libraries.nextCacheHandlers.points.${point}`)
            )}
            tagline={t("libraries.nextCacheHandlers.tagline")}
          />
          <LibraryDetail
            code={designTokensCode}
            codeLabel="app/globals.css"
            codeLang="css"
            href="https://github.com/publira/design-tokens"
            id="design-tokens"
            install="pnpm add -D @publira/design-tokens"
            links={[
              {
                href: "https://www.npmjs.com/package/@publira/design-tokens",
                label: t("libraries.designTokens.links.npm"),
              },
            ]}
            name="@publira/design-tokens"
            note={t("libraries.designTokens.note")}
            points={designTokensPoints.map((point) =>
              t(`libraries.designTokens.points.${point}`)
            )}
            tagline={t("libraries.designTokens.tagline")}
          />
        </div>
        <section className="mt-24" id="applications">
          <h2 className="font-display text-foreground break-phrase max-w-3xl text-3xl text-balance sm:text-4xl">
            {t("libraries.applications.title")}
          </h2>
          <p className="text-muted-foreground mt-4 max-w-2xl leading-relaxed">
            {t("libraries.applications.lead")}
          </p>
          <ul className="mt-10 grid gap-x-6 gap-y-10 md:grid-cols-3">
            {applications.map((application) => (
              <li
                className="border-border flex flex-col border-l pl-5"
                key={application.key}
              >
                <span className="text-muted-foreground text-sm">
                  {t(`libraries.applications.kinds.${application.kind}`)}
                </span>
                <h3 className="font-display text-foreground break-phrase mt-2 text-xl">
                  {t(`libraries.applications.items.${application.key}.name`)}
                </h3>
                <p className="text-muted-foreground mt-3 flex-1 text-sm leading-relaxed">
                  {t(`libraries.applications.items.${application.key}.body`)}
                </p>
                <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-1">
                  {application.links.map((link) => (
                    <li key={link.href}>
                      <a
                        className="text-primary text-sm hover:underline"
                        href={link.href}
                        rel="noreferrer"
                        target="_blank"
                      >
                        {t(link.label)}
                      </a>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <SiteFooter />
    </>
  );
};

export default Libraries;

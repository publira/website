# Publira Website

The public site for [Publira](https://github.com/publira/publira), the open-source multi-tenant publishing platform. It introduces the platform, the libraries the project publishes, and the application built on them:

- Libraries: [`publira/comic-viewer`](https://github.com/publira/comic-viewer), [`publira/epub`](https://github.com/publira/epub), [`publira/messageformat-dart`](https://github.com/publira/messageformat-dart), [`publira/intl`](https://github.com/publira/intl), [`publira/next-cache-handlers`](https://github.com/publira/next-cache-handlers), and [`publira/design-tokens`](https://github.com/publira/design-tokens).
- Application: [`publira/epub-web`](https://github.com/publira/epub-web).

The same list is the `repositoryGroups` of `app/[locale]/page.tsx`, the sections of `app/[locale]/libraries/page.tsx`, and the repositories of `components/site-footer.tsx`. A project added to one is added to all three, and to every catalog under `messages/`.

Built with Next.js (App Router), React, and Tailwind CSS.

## Getting started

```bash
pnpm install
pnpm dev
```

The site is then served on `http://localhost:3000`. A Dev Container definition is included and provisions the toolchain for you. `pnpm dev` and `pnpm build` first read the release metadata and documentation (see [Documentation](#documentation)), so they need network access to GitHub.

| Command | What it does |
| --- | --- |
| `pnpm dev` | Read the documentation, then start the development server |
| `pnpm build` | Read the documentation, then produce the production build and type-check the project |
| `pnpm start` | Serve a production build |
| `pnpm check` | Verify formatting and lint rules with [Ultracite] (oxfmt + oxlint) |
| `pnpm fix` | Apply the formatting and lint fixes `pnpm check` reports |
| `pnpm test` | Run the unit tests once with Vitest |
| `pnpm test:watch` | Rerun the unit tests when files change |
| `pnpm typecheck` | Generate the route types and type-check the project without building it |

Vitest runs library tests in Node and component tests in jsdom. The test suite needs no GitHub credentials or downloaded documentation.

`pnpm install` also installs the [lefthook] git hooks, so committing formats the staged files with oxfmt and commits the result. It reformats nothing you have left unstaged, and `git commit --no-verify` skips it. A `commit-msg` hook checks the commit message against [`@publira/commitlint-config`](https://github.com/publira/commitlint-config/tree/main/packages/commitlint-config#readme). Lint rules and the type check are not part of the hook: run `pnpm check`, `pnpm typecheck`, `pnpm test`, and `pnpm build` before opening a pull request. A type error surfaces in `pnpm typecheck` and `pnpm build`, not in `pnpm check`. CI runs `pnpm check`, `pnpm typecheck`, and `pnpm test`; the build runs in Vercel's preview deployment of the pull request.

[Ultracite]: https://www.ultracite.ai/
[lefthook]: https://lefthook.dev/

## Project structure

```
app/          The global stylesheet, the routes and layouts under app/[locale]/,
              and the Route Handlers for the sitemap, the GitHub webhook, and the
              scheduled documentation check
components/   Presentational building blocks
lib/          Data shared across components
i18n/         The locales, the navigation helpers, and the request configuration
messages/     Every string the site shows, one catalog per locale
content/      Long-form documents in Markdown, one directory per locale
assets/       Images imported by the code
scripts/      fetch-docs.ts, which reads the documentation before a build
proxy.ts      Serves a path without a locale prefix in English, docs included
mdx-components.tsx  The site's styles for the elements Markdown produces
```

## Links to the documentation

`lib/guides.ts` is the registry of the documentation pages and headings the rest of the site links to, by a key of this site's own. `resolveGuide` in `lib/docs-links.ts` resolves a key in the newest documented release and the reader's locale: it follows a renamed page through `redirect_from`, falls back to the English article, and returns `null` where that release has no such page, so a link is left out rather than broken. Link a guide through `GuideLinks` from `#components/guide-links` instead of writing a `/docs/...` path in a component or a message. `lib/docs-links.test.ts` checks every key against the documentation that was read, when a snapshot is there.

A test that needs documentation hands `lib/docs.ts` a snapshot with `provideDocsSnapshot`, built by `createDocsSnapshot` from `#lib/testing/docs-snapshot`, in place of the file the fetch script writes.

What the site says about how far the platform has come follows the newest published release: `getReleaseStage` in `lib/release-stage.ts` reads it from the snapshot, and the copy selects on it (`pre`, `stable`, or unknown), so a `1.0.0` release changes the wording with no edit here.

`/releases` lists the published releases by series from the documentation snapshot, with what each release's notes ask of an upgrade (`lib/release-notes.ts`); it copies no release notes, and links each to GitHub.

## Localization

The site is served in English at `/`, and in Japanese, Korean, Simplified Chinese, and Traditional Chinese at `/ja`, `/ko`, `/zh-Hans`, and `/zh-Hant`. `proxy.ts` resolves the language from the URL alone, redirects explicit `/en` URLs to their unprefixed form, and rewrites unprefixed paths to the English routes. Server Components read the `[locale]` root param from `next/root-params`, so each locale can prerender.

The catalogs in `messages/*.json` use Unicode MessageFormat 2. Server Components read typed message keys with `getMessages` from `#i18n/server`, which loads the selected catalog through [@publira/intl]. For rich messages, write tags such as `{#link}guide{/link}` and supply the React renderer at the call site. Keep keys and variable names aligned with the English reference. `pnpm check:messages` validates all five catalogs and runs as part of `pnpm check` and `pnpm build`.

The root layout passes only the locale to the client provider. Client Components receive translated text from their Server Components as props. Use `Link` from `#components/localized-link` for internal links, including language switches, and `getPathname` from `#i18n/navigation` when building a localized URL outside a component.

[@publira/intl]: https://github.com/publira/intl

## Documentation

`/docs` serves the user documentation that [publira/publira](https://github.com/publira/publira) keeps under `docs/<locale>/`, laid out as its `docs/README.md` describes: `/docs/next/...` from `main`, and `/docs/vX.Y/...` from the highest published, non-prerelease `vX.Y.Z` release of each minor version whose Git tree has `docs/en/`. A URL without a version (`/docs`, `/docs/<slug>`) serves the newest release, links its pages without a version too, and names the versioned URL as its canonical one. If there is no stable documentation, the unversioned URL redirects to the matching URL under `/docs/next`. Every locale is served under its prefix (`/ja/docs/...`): a page its tree lacks shows the English one there, marked `lang="en"` under a notice that it is not translated yet, and names the English URL as its canonical one. A URL a version has no page at, but that one of its pages lists in its `redirect_from` frontmatter as a URL it was published at before, redirects to that page in the same version and locale; any other shows the not-found page. The redirect answers 308, and the not-found page 404 with `noindex`.

When the newest release has no index page, the build generates a 307 redirect from `/docs` and its localized equivalents to the first page. The redirect and the direct links in the header, footer, and home page share the same destination from the docs snapshot. Without a stable release, the entry point leads to the index or first page under `/docs/next`.

`pnpm dev` and `pnpm build` first run `scripts/fetch-docs.ts` as their `predev` and `prebuild` scripts, which lists published stable release tags using [GitHub's Releases API](https://docs.github.com/en/rest/releases/releases#list-releases), then keeps a partial clone of publira/publira (`--filter=blob:none`) in `.docs/`, fetches the Markdown and images of every served version in one request, and writes what `lib/docs.ts` reads to `.docs/snapshot.json`: the versions, their trees, the Markdown, each image's size, and the published releases with a summary of their notes. `git` over HTTPS does not count against the GitHub API's rate limit, and the build uses the API only for release metadata. The home page uses the same snapshot as `/docs` to name the release and link to its installation artifacts. Every version's pages are prerendered in every locale through `generateStaticParams`, together with the former URLs that redirect, so a page is served from the static output. `ensureStatic = "navigation"` on the version's layout makes a URL the build did not list wait for its complete render instead of a fallback shell, so it answers 404 rather than 200; it renders from the snapshot, which is traced into that function. `components/docs-content.tsx` compiles each page as plain Markdown with the styles in `mdx-components.tsx`. A page's relative link to a `.md` file leads to that page in the same version and locale, and its image loads through `next/image` from `raw.githubusercontent.com` at the commit the version was read from, which `images.remotePatterns` allows. Its link to a file or directory at `https://github.com/publira/publira/blob/main/...` or `tree/main/...` leads to the same path at the version's tag, such as `v0.5.2` for `v0.5`, so a release's documentation points at the source it describes.

A Vercel preview build (`VERCEL_ENV=preview`) reads only the two newest documented release series, so that its cost does not grow with every release. `next` and the older series are absent from its snapshot, and so from the version menu, `/docs/versions`, the sitemap, and the prerendered pages; their URLs show the not-found page. With one documented series the preview has that one, and with none it has `next`. To check `next`, an older series, or anything else that depends on the full set, set `DOCS_ALL_VERSIONS=true` for the Preview environment in the Vercel project, limited to the branch, and redeploy. Production and local builds always read every version; `VERCEL_ENV=preview pnpm build` reproduces a preview's selection locally.

`/schemas/app-manifest/v<N>.json` serves the JSON Schema of the app manifest's format `N`, its `schemaVersion`, from `mobile/config/app.schema.v<N>.json` on `main`, so a tenant's `app.yaml` names it in its `$schema` line across releases. A format with no such file answers 404. The route sits outside `[locale]` and has no localized path.

The documentation changes with a deployment, and every production deployment, whatever started it, reads the current `main` and Release list.

`/docs/next` is refreshed once a day rather than on every push. [Vercel Schedules](https://vercel.com/docs/schedules) invokes `app/api/schedules/docs/route.ts` on the production deployment, which compares the Git tree of `docs/` its snapshot was read from with the one at the head of `main`, and POSTs to the Deploy Hook in `VERCEL_DEPLOY_HOOK_URL` only when they differ. The comparison is always with the deployment being served, so a check that fails, or whose deployment fails, is made up for by the next one. The schedule is `refresh-next-docs` under `schedules` in `vercel.json`, a cron expression and its timezone: `0 18 * * *` is daily, and `0 18 * * 0` would be weekly. The function's `schedule/v1beta` trigger in the same file makes it private, so only the scheduler can invoke it, and it does nothing outside production. A change takes effect with the next production deployment. To publish documentation sooner, redeploy the current production deployment from the Vercel dashboard, or POST to the Deploy Hook (`curl -X POST "$VERCEL_DEPLOY_HOOK_URL"`).

publira/publira's webhook, `/api/webhooks/github`, handles the rest. A push to `main` that changes a file under `mobile/config/` revalidates the schemas; one that changes `docs/` starts nothing. A stable release being published, unpublished, deleted, or moved into or out of prerelease POSTs to the Deploy Hook at once, which refreshes the stable docs and home page. Edits to published releases also trigger reconciliation because their tag and prerelease status can change. The build checks the current Release list on each deployment. A tag push leaves the release set alone, since the images are pushed before the Release is published.

An article's `h2` and `h3` headings each carry a link to themselves that also copies the URL (`components/section-link.tsx`), and `components/docs-toc.tsx` lists them as "On this page": beside the article from the `xl` breakpoint, where it marks the section being read, and as a disclosure above it on a narrower screen. The list is built from the same parse of the Markdown that gives the headings their ids (`lib/docs-headings.ts`), so the two cannot disagree.

The search of a version (`components/docs-search-dialog.tsx`, opened from the sidebar or with Ctrl+K or ⌘K) runs in the browser against a static index. `lib/docs-search-index.ts` builds one index for each version and locale from the snapshot: every page the locale serves, the English articles it falls back to included and marked as English, cut into sections at their headings. `app/[locale]/docs/[version]/search-index.json/route.ts` prerenders it, and the browser asks for it only when the search is first opened. `searchDocs` in `lib/docs-search.ts` matches every word of a query as a substring, after folding case and character width, so it needs no word segmentation for Japanese, Korean, or Chinese and finds an identifier such as an environment variable inside a table or a code block. `latest` searches the index of the release it stands for and keeps the URLs without a version in its results.

The build, the webhook, and the scheduled check use these environment variables:

| Variable | What it is for |
| --- | --- |
| `DOCS_ALL_VERSIONS` | `true` makes a preview build read every documentation version instead of the two newest release series. Preview only |
| `GITHUB_APP_ID` | The ID of the GitHub App the site reads publira/publira as, with an installation token |
| `GITHUB_APP_PRIVATE_KEY` | A private key of that App, in PEM; line breaks may be written as `\n` |
| `GITHUB_WEBHOOK_SECRET` | The webhook's secret, which signs each delivery. Without it every delivery is rejected |
| `VERCEL_DEPLOY_HOOK_URL` | The URL of the `docs-webhook` Deploy Hook (branch `main`), which the webhook and the scheduled check POST to. Production only |

Without the App, the site reads the Release list and the schemas with `GITHUB_TOKEN` instead, or without a token, which GitHub allows 60 requests an hour. Locally, `GITHUB_TOKEN=$(gh auth token) pnpm dev` does the same.

## Subpath imports

Modules are addressed through the `imports` field of `package.json` rather than by relative path:

```ts
import cover from "#assets/screenshots/host/catalog.png";
import { CodeBlock } from "#components/code-block";
import { routing } from "#i18n/routing";
import { getScreenshots } from "#lib/screenshots";
import messages from "#messages/en.json";
```

`#components/*`, `#i18n/*`, and `#lib/*` map to targets that carry an explicit extension. TypeScript does not probe for extensions when it resolves a subpath import, so leaving them off resolves under Turbopack but fails type-checking with `TS2307`. `#assets/*`, `#content/*`, and `#messages/*` need none, because the importing side already writes one.

## Images

Images are imported from `assets/` rather than served from a `public/` directory, so that Next.js derives their intrinsic size and blur placeholder at build time.

Screenshots of the platform come from the development seed data, and the scenario seeds, that ship with its repository, and the site says so where it shows them. Never present seeded records as a real publisher's catalog. They live under `assets/screenshots/<surface>/`, one file per view, and `lib/screenshots.ts` lists each screen's views in the order its dialog shows them. `getScreenshotView` there returns one of the pictures by its key, for a page that shows a screen outside the gallery.

The web screens are photographed at 1440×817 in one browser, the mail at 640 pixels wide as the development stack's mail catcher renders it, and the app screens with `task mobile:screenshot` on an Android emulator with the Pixel 7 hardware profile, its status bar held in demo mode so the clock and the signal read the same in every shot. Keeping each set to one setup is what lets one of them be refreshed without the others looking out of place beside it.

## Styling

Colors and fonts come from [`@publira/design-tokens`](https://github.com/publira/design-tokens), which the other Publira web projects share; use its roles (`bg-primary`, `text-muted-foreground`, …) rather than a one-off hex in a class. Spacing is Tailwind's own. `app/globals.css` adds only what this site alone needs, and styles an element through utility classes on it rather than a rule in the stylesheet. A value Tailwind has no utility for becomes a `@theme` token (`--shadow-dialog`) or an `@utility` (`break-phrase`) and is used as a class like any other. `@layer base` holds only the defaults every element of a kind shares, written with `@apply`, and the custom properties Sugar High reads.

## Writing for the site

Every string a reader sees lives in `messages/`, never as a literal under `app/`, `components/`, or `lib/`. That includes `alt` text and `aria-label`s. `messages/en.json` is the source and the other catalogs its translations; the catalogs are what a translation tool such as Crowdin reads and writes, so strings do not go into per-locale TypeScript modules. Messages use ICU MessageFormat, and inline markup such as `<code>` is written as a tag in the message and rendered with `t.rich`. Where a list is shown in order, the order and the message keys live in the code and each item's text in the catalog. Code samples, including their comments, commands, and the names of packages and repositories stay in the code.

In Japanese, leave no space between Latin letters or digits and Japanese text (`Next.jsアプリ`, `32バイト`): spacing between scripts is the font rendering's job. Parentheses are half-width, with a space outside each one that touches text, as in English (`設定 (オブジェクトストレージ、メール) を管理`). Korean and Chinese follow the conventions of the catalogs in `publira/publira`: Korean follows standard Korean orthography: a space between a Latin word and a Korean one (`Next.js 앱`), and parentheses attached to the word before them, with any particle attached after (`설정(메일)은`). Chinese puts a space between Latin or digits and Chinese (`Next.js 应用`) and uses full-width punctuation, but its parentheses are half-width with a space outside, as in Japanese (`设置 (邮件) 由`). Traditional Chinese uses the terms in use in Taiwan (`主控台`, `軟體`), not a character-by-character conversion of the Simplified text.

The message keys are typed from `messages/en.json`, and the build fails when a translation is missing a key the source has. Add a key to every catalog in the same change.

A long document, such as the privacy policy and the terms of use, is a Markdown file under `content/<locale>/` instead of a run of messages, so a translation tool segments it by paragraph. `@next/mdx` compiles it with `format: "detect"`, so a `.md` file is plain Markdown: no JSX, no imports, and no expressions. Its frontmatter carries the page's `title` and `description`, and `mdx-components.tsx` gives each element the site's styles. `lib/documents.ts` lists every document for every locale, so a translation that is missing fails the type check. Link from one document to another with a relative path (`./privacy`), which stays in the reader's locale. The Japanese text of each document is the original: every other locale shows a notice under the title that it is a reference translation, with a link to the Japanese version, which prevails where the two differ.

Write about Publira at the level someone deploying or evaluating it would see. The platform's own README is written for contributors, so content taken from it needs that filter rather than being transcribed:

- Name the requirement, not the local stand-in. A deployment substitutes its own services for the ones development brings up, so say "S3-compatible object storage" and "an SMTP relay".
- Leave out internal port numbers. Nobody operating the platform thinks in them.
- Leave out Dev Container specifics. They are setup mechanics for contributors, not properties of the product.

## License

[Apache License 2.0](LICENSE).

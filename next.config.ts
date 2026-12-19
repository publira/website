import createMDX from "@next/mdx";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin();

const withMDX = createMDX({
  extension: /\.mdx?$/u,
  options: {
    // `.md` is parsed as plain Markdown, so a stray `<` or `{` in a
    // translation is text rather than JSX.
    format: "detect",
    // Turbopack takes plugins by name, since functions cannot cross into Rust.
    // `components/docs-content.tsx` parses the documentation the same way.
    remarkPlugins: [
      "remark-frontmatter",
      "remark-gfm",
      "remark-mdx-frontmatter",
    ],
  },
});

const nextConfig: NextConfig = {
  cacheComponents: true,
  experimental: {
    turbopackRustReactCompiler: true,
    useOffline: true,
    useTypeScriptCli: true,
  },
  images: {
    // AVIF where the browser takes it, about a quarter smaller than WebP.
    formats: ["image/avif", "image/webp"],
    // The docs images, at the commit their version was read from.
    remotePatterns: [
      {
        hostname: "raw.githubusercontent.com",
        pathname: "/publira/publira/*/docs/**",
        protocol: "https",
        search: "",
      },
    ],
  },
  // Only the snapshot is needed at runtime. Keep the build-time clone out of bundles.
  outputFileTracingExcludes: {
    "/**": [".docs/publira.git/**"],
  },
  // A docs URL the build did not list renders on request from the snapshot.
  outputFileTracingIncludes: {
    "/\\[locale\\]/docs/**": [".docs/snapshot.json"],
  },
  partialPrefetching: true,
  reactCompiler: true,
  // See `app/api/sitemap/route.ts` (vercel/next.js#99055).
  rewrites: () => [{ destination: "/api/sitemap", source: "/sitemap.xml" }],
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"] },
    },
  },
};

export default withNextIntl(withMDX(nextConfig));

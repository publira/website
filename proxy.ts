import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { getPathname } from "#i18n/navigation";
import { routing, stripLocalePrefix } from "#i18n/routing";

// The segments below `/docs` that are not a page's.
const docsSegment = /^(?:next|latest|versions|v\d+\.\d+)$/u;

const getAlternateLinks = (request: NextRequest, pathname: string) => {
  const url = request.nextUrl.clone();

  const host =
    request.headers.get("x-forwarded-host") ?? request.headers.get("host");

  if (host) {
    url.port = "";
    url.host = host;
  }

  url.protocol = request.headers.get("x-forwarded-proto") ?? url.protocol;
  url.search = "";

  return [...routing.locales, "x-default" as const]
    .map((language) => {
      const locale =
        language === "x-default" ? routing.defaultLocale : language;

      url.pathname = getPathname({ href: pathname, locale });

      return `<${url.href}>; rel="alternate"; hreflang="${language}"`;
    })
    .join(", ");
};

const proxy = (request: NextRequest) => {
  const url = request.nextUrl.clone();
  let pathname: string;

  try {
    pathname = decodeURI(url.pathname)
      .replaceAll("\\", "%5C")
      .replaceAll(/[\t\n\r]/gu, "");
  } catch {
    return NextResponse.next();
  }

  const [, prefix] = pathname.split("/");

  const matched = routing.locales.find(
    (locale) => locale.toLowerCase() === prefix?.toLowerCase()
  );

  if (matched && prefix !== matched) {
    url.pathname = `/${matched}${pathname.slice(matched.length + 1)}`;

    return NextResponse.redirect(url);
  }

  const localPath = matched ? stripLocalePrefix(pathname, matched) : pathname;

  if (matched === routing.defaultLocale) {
    url.pathname = localPath;

    return NextResponse.redirect(url);
  }

  const locale = matched ?? routing.defaultLocale;
  const [, root, segment = ""] = localPath.split("/");
  const unversionedDocs = root === "docs" && !docsSegment.test(segment);

  const internalPath = unversionedDocs
    ? `/${locale}/docs/latest${localPath.slice("/docs".length)}`
    : `/${locale}${localPath === "/" ? "" : localPath}`;

  const rewrite = internalPath !== url.pathname;
  url.pathname = internalPath;

  const response = rewrite ? NextResponse.rewrite(url) : NextResponse.next();

  // Latest docs provide their versioned alternates in the page metadata.
  if (root !== "docs" || (!unversionedDocs && segment !== "latest")) {
    response.headers.set("link", getAlternateLinks(request, localPath));
  }

  return response;
};

export default proxy;

export const config = {
  matcher: [
    // Skip Next.js internals, the Route Handlers under `/api/`, anything with
    // a file extension, and the icons, which live outside `[locale]`.
    "/((?!_next|api/|icon$|apple-icon$|.*\\..*).*)",
    // A docs version has a dot (`/docs/v1.2/...`).
    "/docs/:path*",
    "/:locale/docs/:path*",
  ],
};

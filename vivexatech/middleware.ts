import { NextResponse, type NextRequest } from "next/server";

const CRAWLER_USER_AGENTS = [
  "googlebot",
  "bingbot",
  "slurp",
  "duckduckbot",
  "baiduspider",
  "yandexbot",
  "sogou",
  "exabot",
  "facebot",
  "facebookexternalhit",
  "twitterbot",
  "linkedinbot",
  "embedly",
  "quora link preview",
  "pinterest",
  "slackbot",
  "whatsapp",
  "applebot",
];

const GEO_MAP: Record<string, string> = {
  GB: "uk",
  UK: "uk",
  US: "us",
  CA: "ca",
  AU: "au",
  IN: "in",
};

const SUPPORTED_COUNTRY_SLUGS = new Set(["uk", "us", "ca", "au"]);

export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  // 1. Skip static assets, internal Next.js routes, and API endpoints
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api") ||
    pathname.includes(".") ||
    pathname === "/favicon.ico"
  ) {
    return NextResponse.next();
  }

  // 2. Allow crawlers/bots without redirection to safeguard SEO indexing
  const userAgent = request.headers.get("user-agent")?.toLowerCase() || "";
  const isCrawler = CRAWLER_USER_AGENTS.some((bot) => userAgent.includes(bot));
  if (isCrawler) {
    return NextResponse.next();
  }

  // 3. Handle /in and /in/* routes -> redirect to canonical India equivalents
  const segments = pathname.split("/").filter(Boolean);
  const firstSegment = segments[0]?.toLowerCase();

  if (firstSegment === "in") {
    const remaining = segments.slice(1).join("/");
    const destination = remaining ? `/${remaining}${search}` : `/${search}`;
    const url = new URL(destination, request.url);
    const response = NextResponse.redirect(url, 301);
    response.cookies.set("vivexa_country", "in", {
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
      sameSite: "lax",
    });
    return response;
  }

  // 4. Handle direct visits to any supported country route (e.g. /uk, /uk/about, /us/services)
  if (firstSegment && SUPPORTED_COUNTRY_SLUGS.has(firstSegment)) {
    const response = NextResponse.next();
    response.cookies.set("vivexa_country", firstSegment, {
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
      sameSite: "lax",
    });
    return response;
  }

  // 5. Handle root path /
  if (pathname === "/") {
    const cookieCountry = request.cookies.get("vivexa_country")?.value?.toLowerCase();

    // If query contains explicit stay or country override, stay on / and remember choice
    const explicitCountryParam = request.nextUrl.searchParams.get("country")?.toLowerCase();
    if (explicitCountryParam === "in" || request.nextUrl.searchParams.has("stay")) {
      const response = NextResponse.next();
      response.cookies.set("vivexa_country", "in", {
        path: "/",
        maxAge: 60 * 60 * 24 * 365,
        sameSite: "lax",
      });
      return response;
    }

    // A. Visitor has an active preference cookie for a supported international country
    if (cookieCountry && SUPPORTED_COUNTRY_SLUGS.has(cookieCountry)) {
      const targetUrl = new URL(`/${cookieCountry}${search}`, request.url);
      return NextResponse.redirect(targetUrl, 307);
    }

    // B. First-time visitor (no cookie): detect country via hosting headers
    if (!cookieCountry) {
      const geoCode =
        request.headers.get("x-vercel-ip-country") ||
        request.headers.get("cf-ipcountry") ||
        request.headers.get("x-country-code");

      if (geoCode) {
        const detectedSlug = GEO_MAP[geoCode.toUpperCase()];
        if (detectedSlug && SUPPORTED_COUNTRY_SLUGS.has(detectedSlug)) {
          const targetUrl = new URL(`/${detectedSlug}${search}`, request.url);
          const response = NextResponse.redirect(targetUrl, 307);
          response.cookies.set("vivexa_country", detectedSlug, {
            path: "/",
            maxAge: 60 * 60 * 24 * 365,
            sameSite: "lax",
          });
          return response;
        }
      }
    }

    // Default: Indian visitors or unmapped regions stay on / (default India experience)
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    "/((?!api|_next/static|_next/image|favicon.ico).*)",
  ],
};

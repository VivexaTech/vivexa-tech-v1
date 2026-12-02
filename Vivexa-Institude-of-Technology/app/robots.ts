import type { MetadataRoute } from "next";
import { SITE } from "@/lib/siteConfig";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/portal/",
          "/portal/*",
          "/api/",
          "/api/*",
          "/_next/",
          "/delete-account",
        ],
      },
      {
        userAgent: "Googlebot",
        allow: "/",
        disallow: [
          "/portal/",
          "/portal/*",
          "/api/",
          "/api/*",
          "/delete-account",
        ],
      },
    ],
    sitemap: `${SITE.url}/sitemap.xml`,
    host: SITE.url,
  };
}

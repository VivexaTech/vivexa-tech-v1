import { SITE } from "@/lib/siteConfig";

export interface IntegrationStatus {
  name: string;
  category: "Analytics" | "Search Console" | "Performance" | "Heatmaps";
  envVar: string;
  isConfigured: boolean;
  currentValuePreview?: string;
  description: string;
  docsUrl: string;
  actionUrl?: string;
}

export function getIntegrationsStatus(): IntegrationStatus[] {
  const gaId = process.env.NEXT_PUBLIC_GA_ID;
  const clarityId = process.env.NEXT_PUBLIC_CLARITY_ID;
  const gscVerification = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION;
  const bingVerification = process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION;
  const pagespeedKey = process.env.GOOGLE_PAGESPEED_API_KEY;

  const mask = (val?: string) => {
    if (!val) return "Not Configured";
    if (val.length <= 6) return `${val.slice(0, 2)}***`;
    return `${val.slice(0, 3)}***${val.slice(-3)}`;
  };

  return [
    {
      name: "Google Analytics 4 (GA4)",
      category: "Analytics",
      envVar: "NEXT_PUBLIC_GA_ID",
      isConfigured: Boolean(gaId && gaId.startsWith("G-")),
      currentValuePreview: mask(gaId),
      description: "Tracks visitors, sessions, geographic locations, course views, and conversion events.",
      docsUrl: "https://analytics.google.com/",
    },
    {
      name: "Google Search Console",
      category: "Search Console",
      envVar: "NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION",
      isConfigured: Boolean(gscVerification),
      currentValuePreview: mask(gscVerification),
      description: "Monitors Google search performance, index coverage, search impressions, and sitemaps.",
      docsUrl: "https://search.google.com/search-console",
    },
    {
      name: "Microsoft Clarity",
      category: "Heatmaps",
      envVar: "NEXT_PUBLIC_CLARITY_ID",
      isConfigured: Boolean(clarityId),
      currentValuePreview: mask(clarityId),
      description: "Free session recordings, heatmaps, scroll depth, and user interaction insights.",
      docsUrl: "https://clarity.microsoft.com/",
    },
    {
      name: "Bing Webmaster Tools",
      category: "Search Console",
      envVar: "NEXT_PUBLIC_BING_SITE_VERIFICATION",
      isConfigured: Boolean(bingVerification),
      currentValuePreview: mask(bingVerification),
      description: "Powers search indexing and rich snippets for Bing, Yahoo, and DuckDuckGo.",
      docsUrl: "https://www.bing.com/webmasters",
    },
    {
      name: "Google PageSpeed Insights",
      category: "Performance",
      envVar: "GOOGLE_PAGESPEED_API_KEY",
      isConfigured: Boolean(pagespeedKey),
      currentValuePreview: mask(pagespeedKey),
      description: "Analyzes Core Web Vitals (LCP, FID/INP, CLS) on mobile and desktop.",
      docsUrl: "https://pagespeed.web.dev/",
      actionUrl: `https://pagespeed.web.dev/analysis?url=${encodeURIComponent(SITE.url)}`,
    },
  ];
}

import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { getPublicProjects } from "@/lib/projects";
import { getPublicServices } from "@/lib/services";
import { getPublicBlogs } from "@/lib/blogs";
import { getPublicCountries } from "@/lib/countries";

function safeDate(value?: string) {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

const SUBPAGE_PATHS = [
  { path: "/about", priority: 0.8 },
  { path: "/services", priority: 0.8 },
  { path: "/work", priority: 0.8 },
  { path: "/team", priority: 0.7 },
  { path: "/careers", priority: 0.7 },
  { path: "/blog", priority: 0.7 },
  { path: "/contact", priority: 0.7 },
  { path: "/faq", priority: 0.6 },
  { path: "/privacy-policy", priority: 0.3 },
  { path: "/terms", priority: 0.3 },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [projects, services, blogs, countries] = await Promise.all([
    getPublicProjects(),
    getPublicServices(),
    getPublicBlogs(),
    getPublicCountries(),
  ]);

  const publishedCountries = countries.filter(
    (c) => c.slug !== "in" && c.status === "published",
  );

  // 1. India / Default Root Routes
  const rootRoutes: MetadataRoute.Sitemap = [
    {
      url: SITE_URL,
      changeFrequency: "weekly" as const,
      priority: 1,
    },
    ...SUBPAGE_PATHS.map(({ path, priority }) => ({
      url: `${SITE_URL}${path}`,
      changeFrequency: "weekly" as const,
      priority,
    })),
  ];

  // 2. Country Landing & Subpages
  const countryRoutes: MetadataRoute.Sitemap = [];
  for (const c of publishedCountries) {
    // Landing page
    countryRoutes.push({
      url: `${SITE_URL}/${c.slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.9,
    });

    // Subpages
    for (const { path, priority } of SUBPAGE_PATHS) {
      countryRoutes.push({
        url: `${SITE_URL}/${c.slug}${path}`,
        changeFrequency: "weekly" as const,
        priority: Math.max(0.2, priority - 0.05),
      });
    }

    // Dynamic country services
    for (const service of services) {
      countryRoutes.push({
        url: `${SITE_URL}/${c.slug}/services/${service.slug}`,
        changeFrequency: "weekly" as const,
        priority: 0.75,
      });
    }

    // Dynamic country projects
    for (const project of projects) {
      countryRoutes.push({
        url: `${SITE_URL}/${c.slug}/projects/web-design/${project.slug}`,
        changeFrequency: "monthly" as const,
        priority: 0.55,
      });
    }

    // Dynamic country blog posts
    for (const post of blogs) {
      countryRoutes.push({
        url: `${SITE_URL}/${c.slug}/blog/${post.slug}`,
        lastModified: safeDate(post.updatedAt) || safeDate(post.publishedAt),
        changeFrequency: "monthly" as const,
        priority: 0.55,
      });
    }
  }

  // 3. Root Dynamic Routes (India / Global)
  const dynamicRootRoutes: MetadataRoute.Sitemap = [
    ...services.map((service) => ({
      url: `${SITE_URL}/services/${service.slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...projects.map((project) => ({
      url: `${SITE_URL}/projects/web-design/${project.slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
    ...blogs.map((post) => ({
      url: `${SITE_URL}/blog/${post.slug}`,
      lastModified: safeDate(post.updatedAt) || safeDate(post.publishedAt),
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];

  return [...rootRoutes, ...countryRoutes, ...dynamicRootRoutes];
}

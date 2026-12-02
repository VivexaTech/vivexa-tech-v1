import type { Metadata } from "next";
import { SITE } from "@/lib/siteConfig";

export interface SeoProps {
  title: string;
  description: string;
  path?: string;
  keywords?: string[];
  ogImage?: string;
  ogType?: "website" | "article";
  noIndex?: boolean;
}

export function generateSeoMetadata({
  title,
  description,
  path = "",
  keywords = [],
  ogImage = "/icon1.png",
  ogType = "website",
  noIndex = false,
}: SeoProps): Metadata {
  const cleanPath = path ? (path.startsWith("/") ? path : `/${path}`) : "";
  const canonicalUrl = `${SITE.url}${cleanPath}`;
  const fullTitle = title.includes(SITE.shortName) || title.includes(SITE.name)
    ? title
    : `${title} | ${SITE.name}`;

  const allKeywords = Array.from(
    new Set([...keywords, ...SITE.keywords])
  );

  const imageUrl = ogImage.startsWith("http") ? ogImage : `${SITE.url}${ogImage.startsWith("/") ? ogImage : `/${ogImage}`}`;

  return {
    title,
    description,
    keywords: allKeywords,
    alternates: {
      canonical: canonicalUrl,
    },
    robots: {
      index: !noIndex,
      follow: !noIndex,
      googleBot: {
        index: !noIndex,
        follow: !noIndex,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
    openGraph: {
      title: fullTitle,
      description,
      url: canonicalUrl,
      siteName: SITE.name,
      locale: "en_IN",
      type: ogType,
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: fullTitle,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [imageUrl],
      creator: "@vivexatech",
    },
  };
}

export function sanitizeJsonLd(obj: unknown): string {
  return JSON.stringify(obj).replace(/</g, "\\u003c");
}

export function buildLocalBusinessSchema(overrides: Record<string, unknown> = {}) {
  return {
    "@context": "https://schema.org",
    "@type": ["LocalBusiness", "EducationalOrganization"],
    "@id": `${SITE.url}/#localbusiness`,
    name: SITE.name,
    alternateName: [SITE.shortName, "Vivexa Tech", "VIT Computer Institute"],
    url: SITE.url,
    telephone: SITE.phoneTel,
    email: SITE.email,
    priceRange: SITE.priceRange,
    image: `${SITE.url}/icon1.png`,
    logo: `${SITE.url}/icon1.png`,
    description: SITE.description,
    address: {
      "@type": "PostalAddress",
      streetAddress: SITE.address.street,
      addressLocality: SITE.address.locality,
      addressRegion: SITE.address.region,
      postalCode: SITE.address.postalCode,
      addressCountry: SITE.address.country,
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: SITE.geo.latitude,
      longitude: SITE.geo.longitude,
    },
    openingHoursSpecification: SITE.openingHoursSpecification,
    areaServed: SITE.serviceAreas.map((area) => ({
      "@type": "AdministrativeArea",
      name: area,
    })),
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "Computer & IT Certification Courses",
      itemListElement: [
        {
          "@type": "Offer",
          itemOffered: {
            "@type": "Course",
            name: "DCA (Diploma in Computer Applications)",
            description: "Fundamental to advanced computer applications, MS Office, and internet utilities.",
          },
        },
        {
          "@type": "Offer",
          itemOffered: {
            "@type": "Course",
            name: "ADCA (Advanced Diploma in Computer Applications)",
            description: "Comprehensive 1-year computer diploma covering office productivity, accounting, and web basics.",
          },
        },
        {
          "@type": "Offer",
          itemOffered: {
            "@type": "Course",
            name: "Tally Prime with GST",
            description: "Professional accounting, inventory management, e-invoicing, and GST return filing.",
          },
        },
        {
          "@type": "Offer",
          itemOffered: {
            "@type": "Course",
            name: "Full Stack Web Development",
            description: "Modern HTML, CSS, JavaScript, React, Node.js, and live project deployment.",
          },
        },
        {
          "@type": "Offer",
          itemOffered: {
            "@type": "Course",
            name: "Data Analytics & Python",
            description: "Data analysis, Excel analytics, SQL, Python programming, and dashboards.",
          },
        },
      ],
    },
    hasMap: SITE.googleBusinessProfile,
    sameAs: [
      SITE.googleBusinessProfile,
      SITE.social.instagram,
      SITE.social.linkedin,
      SITE.social.twitter,
    ].filter(Boolean),
    ...overrides,
  };
}

export function buildCourseSchema({
  name,
  description,
  courseCode,
  duration,
  educationalLevel = "Beginner to Advanced",
  url,
  providerName = SITE.name,
}: {
  name: string;
  description: string;
  courseCode?: string;
  duration?: string;
  educationalLevel?: string;
  url: string;
  providerName?: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Course",
    name,
    description,
    courseCode: courseCode || name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    educationalLevel,
    timeRequired: duration,
    url,
    provider: {
      "@type": "EducationalOrganization",
      name: providerName,
      sameAs: SITE.url,
      address: {
        "@type": "PostalAddress",
        streetAddress: SITE.address.street,
        addressLocality: SITE.address.locality,
        addressRegion: SITE.address.region,
        postalCode: SITE.address.postalCode,
        addressCountry: SITE.address.country,
      },
    },
    hasCourseInstance: {
      "@type": "CourseInstance",
      courseMode: ["In-Person", "Blended"],
      location: {
        "@type": "Place",
        name: SITE.name,
        address: SITE.addressFormatted,
      },
    },
  };
}

export function buildFAQSchema(faqs: Array<{ q: string; a: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.a,
      },
    })),
  };
}

export function buildBreadcrumbSchema(items: Array<{ name: string; url: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url.startsWith("http") ? item.url : `${SITE.url}${item.url.startsWith("/") ? item.url : `/${item.url}`}`,
    })),
  };
}

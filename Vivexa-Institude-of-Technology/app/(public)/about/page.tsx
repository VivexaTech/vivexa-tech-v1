import type { Metadata } from "next";
import AboutClient from "@/app/about/AboutClient";
import { generateSeoMetadata, buildBreadcrumbSchema, sanitizeJsonLd } from "@/lib/seo";

export const metadata: Metadata = generateSeoMetadata({
  title: "About Us | Vivexa Institute of Technology Gurugram",
  description:
    "Learn about Vivexa Institute of Technology, our practical computer training methodology, experienced IT faculty, state-of-the-art computer labs, and student success in Gurugram.",
  path: "/about",
  keywords: [
    "About Vivexa Institute",
    "Computer Institute Gurugram",
    "IT Training Center Gurugram",
    "Practical Computer Education Haryana",
  ],
});

export default function AboutPage() {
  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: "About Us", url: "/about" },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: sanitizeJsonLd(breadcrumbSchema),
        }}
      />
      <AboutClient />
    </>
  );
}

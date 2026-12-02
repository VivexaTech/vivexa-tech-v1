import type { Metadata } from "next";
import ContactClient from "@/app/contact/ContactClient";
import { generateSeoMetadata, buildBreadcrumbSchema, sanitizeJsonLd } from "@/lib/seo";

export const metadata: Metadata = generateSeoMetadata({
  title: "Contact Us & Campus Directions | Vivexa Institute of Technology Gurugram",
  description:
    "Contact Vivexa Institute of Technology for admissions, free counseling, and demo classes. Located at Plot no E1-7, 1st floor, DD Complex, Bajghera Chowk, Palam Vihar Phase 1, Gurgaon, Haryana 122017.",
  path: "/contact",
  keywords: [
    "Contact Vivexa Institute",
    "Computer Institute Address Gurugram",
    "VIT Gurugram Phone Number",
    "Computer Institute Ashok Vihar Gurugram",
    "Computer Institute near Bajghera Chowk",
  ],
});

export default function ContactPage() {
  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: "Contact Us", url: "/contact" },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: sanitizeJsonLd(breadcrumbSchema),
        }}
      />
      <ContactClient />
    </>
  );
}

import type { Metadata } from "next";
import AdmissionClient from "@/app/admissions/AdmissionClient";
import { generateSeoMetadata, buildBreadcrumbSchema, sanitizeJsonLd } from "@/lib/seo";

export const metadata: Metadata = generateSeoMetadata({
  title: "Admissions Open 2026-2027 | Vivexa Institute of Technology Gurugram",
  description:
    "Apply online for computer diploma and certification courses at Vivexa Institute of Technology Gurugram. Fast admission process, flexible batches, and 100% practical lab training.",
  path: "/admissions",
  keywords: [
    "Computer Course Admission Gurugram",
    "DCA Admission 2026",
    "ADCA Admission Gurugram",
    "Tally Prime GST Admission",
    "Computer Institute Admission near Palam Vihar",
  ],
});

export default function AdmissionPage() {
  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: "Admissions", url: "/admissions" },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: sanitizeJsonLd(breadcrumbSchema),
        }}
      />
      <AdmissionClient />
    </>
  );
}

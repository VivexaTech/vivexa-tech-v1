import type { Metadata } from "next";
import { Suspense } from "react";
import VerifyClient from "@/app/verify/VerifyClient";
import { generateSeoMetadata, buildBreadcrumbSchema, sanitizeJsonLd } from "@/lib/seo";

export const metadata: Metadata = generateSeoMetadata({
  title: "Online Certificate Verification | Vivexa Institute of Technology",
  description:
    "Verify the authenticity of IT and computer training certificates issued by Vivexa Institute of Technology Gurugram. Instant online credential verification for students and employers.",
  path: "/verify",
  keywords: [
    "Verify Certificate",
    "Vivexa Certificate Verification",
    "VIT Certificate Check Online",
    "Computer Diploma Verification Gurugram",
  ],
});

export default function VerifyPage() {
  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: "Verify Certificate", url: "/verify" },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: sanitizeJsonLd(breadcrumbSchema),
        }}
      />
      <Suspense fallback={<main className="min-h-screen grid place-items-center">Loading verification…</main>}>
        <VerifyClient />
      </Suspense>
    </>
  );
}

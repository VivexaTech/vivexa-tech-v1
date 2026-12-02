import type { Metadata } from "next";
import FaqClient from "@/app/faq/FaqClient";
import Breadcrumbs from "@/components/Breadcrumbs";
import { INSTITUTE_FAQS } from "@/lib/faqsData";
import { generateSeoMetadata, buildFAQSchema, buildBreadcrumbSchema, sanitizeJsonLd } from "@/lib/seo";

export const metadata: Metadata = generateSeoMetadata({
  title: "Frequently Asked Questions (59 FAQs) | Vivexa Institute of Technology Gurugram",
  description:
    "Comprehensive FAQ knowledge base for Vivexa Institute of Technology. Find answers regarding DCA, ADCA, Tally Prime GST, web development, fees, admission, certificates, and campus directions in Gurugram.",
  path: "/faq",
  keywords: [
    "Vivexa Institute FAQs",
    "Computer Course Questions Gurugram",
    "DCA vs ADCA difference",
    "Tally Prime GST classes Gurugram",
    "Computer institute admission Gurugram",
    "Computer institute near Palam Vihar",
  ],
});

export default function FaqPage() {
  const faqSchema = buildFAQSchema(
    INSTITUTE_FAQS.map((f) => ({ q: f.question, a: f.answer }))
  );

  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: "FAQs", url: "/faq" },
  ]);

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 pb-20 pt-28">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: sanitizeJsonLd(faqSchema),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: sanitizeJsonLd(breadcrumbSchema),
        }}
      />

      <div className="container mx-auto px-6 max-w-5xl mb-6">
        <Breadcrumbs items={[{ name: "FAQs & Knowledge Base", url: "/faq" }]} />
      </div>

      <FaqClient />
    </main>
  );
}

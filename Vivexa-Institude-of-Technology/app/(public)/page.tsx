import type { Metadata } from "next";
import HomeClient from "@/app/HomeClient";
import { getPublicCourses } from "@/lib/getPublicCourses";
import { generateSeoMetadata, buildFAQSchema, sanitizeJsonLd } from "@/lib/seo";
import { INSTITUTE_FAQS } from "@/lib/faqsData";

export const metadata: Metadata = generateSeoMetadata({
  title: "Vivexa Institute of Technology | Best Computer Institute in Gurugram",
  description:
    "Vivexa Institute of Technology is Gurugram's top computer training institute. Practical courses in DCA, ADCA, Tally Prime GST, Full Stack Web Development, Advanced Excel, Python & AI Tools near Palam Vihar.",
  path: "/",
  keywords: [
    "Computer Institute Gurugram",
    "Best Computer Classes Palam Vihar",
    "Computer Center near Bajghera Chowk",
    "DCA Course Gurugram",
    "ADCA Diploma Gurugram",
    "Tally Prime with GST Training Gurugram",
    "Web Development Institute Gurugram",
    "Computer Institute Sector 23 Gurugram",
    "IT Training Dwarka Expressway",
  ],
});

export default async function HomePage() {
  const courses = await getPublicCourses();
  const topFaqs = INSTITUTE_FAQS.slice(0, 10).map((f) => ({
    q: f.question,
    a: f.answer,
  }));
  const faqSchema = buildFAQSchema(topFaqs);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: sanitizeJsonLd(faqSchema),
        }}
      />
      <HomeClient initialCourses={courses} />
    </>
  );
}

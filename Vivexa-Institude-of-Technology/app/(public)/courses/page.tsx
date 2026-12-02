import type { Metadata } from "next";
import CoursesClient from "@/app/courses/CoursesClient";
import { getPublicCourses } from "@/lib/getPublicCourses";
import { generateSeoMetadata, buildBreadcrumbSchema, sanitizeJsonLd } from "@/lib/seo";

export const metadata: Metadata = generateSeoMetadata({
  title: "Professional Computer Courses in Gurugram | DCA, Tally, Coding | VIT",
  description:
    "Explore job-ready computer courses at Vivexa Institute of Technology Gurugram. DCA, ADCA, Tally Prime GST, Full Stack Web Development, Advanced Excel, Python & AI Tools.",
  path: "/courses",
  keywords: [
    "Computer Courses Gurugram",
    "DCA Course Gurugram",
    "ADCA Course Gurugram",
    "Tally Prime GST Classes Gurugram",
    "Web Development Course Gurugram",
    "Advanced Excel Course Palam Vihar",
  ],
});

export default async function CoursesPage() {
  const courses = await getPublicCourses();
  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: "Courses", url: "/courses" },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: sanitizeJsonLd(breadcrumbSchema),
        }}
      />
      <CoursesClient initialCourses={courses} />
    </>
  );
}

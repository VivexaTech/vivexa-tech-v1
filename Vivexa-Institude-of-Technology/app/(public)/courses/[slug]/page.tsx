import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { 
  Clock, BarChart, CheckCircle2, ArrowRight, Award, 
  BookOpen, Briefcase, GraduationCap, Users, ShieldCheck, 
  Calendar, Phone, HelpCircle
} from "lucide-react";
import Breadcrumbs from "@/components/Breadcrumbs";
import { DETAILED_COURSES, type DetailedCourse } from "@/lib/coursesData";
import { SITE } from "@/lib/siteConfig";
import { generateSeoMetadata, buildCourseSchema, buildFAQSchema, sanitizeJsonLd } from "@/lib/seo";
import { getCourseIcon } from "@/lib/courseIcons";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return DETAILED_COURSES.map((course) => ({
    slug: course.slug,
  }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const course = DETAILED_COURSES.find((c) => c.slug === slug);

  if (!course) {
    return {
      title: "Course Not Found",
      description: "The requested computer course was not found.",
    };
  }

  return generateSeoMetadata({
    title: course.metaTitle,
    description: course.metaDescription,
    path: `/courses/${course.slug}`,
    keywords: [
      course.title,
      `${course.shortTitle} Gurugram`,
      `${course.shortTitle} near Palam Vihar`,
      `${course.category} course`,
      "Computer Institute Gurugram",
    ],
  });
}

export default async function CourseDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const course = DETAILED_COURSES.find((c) => c.slug === slug);

  if (!course) {
    notFound();
  }

  const Icon = getCourseIcon(course.title, course.category);
  const courseUrl = `${SITE.url}/courses/${course.slug}`;

  const courseSchema = buildCourseSchema({
    name: course.title,
    description: course.description,
    courseCode: course.slug.toUpperCase(),
    duration: course.duration,
    educationalLevel: course.level,
    url: courseUrl,
  });

  const faqSchema = buildFAQSchema(course.faqs);

  const relatedCourses = DETAILED_COURSES.filter((c) => c.slug !== course.slug).slice(0, 3);

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 pb-20 pt-28">
      {/* JSON-LD Schemas */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: sanitizeJsonLd(courseSchema),
        }}
      />
      {course.faqs.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: sanitizeJsonLd(faqSchema),
          }}
        />
      )}

      {/* Breadcrumb Header */}
      <div className="container mx-auto px-6 max-w-6xl mb-6">
        <Breadcrumbs
          items={[
            { name: "Courses", url: "/courses" },
            { name: course.shortTitle, url: `/courses/${course.slug}` },
          ]}
        />
      </div>

      {/* Hero Section */}
      <section className="container mx-auto px-6 max-w-6xl mb-12">
        <div className="bg-white rounded-[2rem] border border-slate-200 p-8 md:p-12 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-br from-blue-600/10 via-cyan-400/10 to-transparent rounded-full blur-3xl pointer-events-none" />

          <div className="flex flex-wrap items-center gap-3 mb-6 relative z-10">
            <span className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
              {course.category}
            </span>
            <span className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
              <Clock size={14} className="text-blue-500" />
              Duration: {course.duration}
            </span>
            <span className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
              <BarChart size={14} className="text-cyan-500" />
              Level: {course.level}
            </span>
          </div>

          <h1 className="text-3xl md:text-5xl font-black text-slate-900 mb-6 tracking-tight relative z-10">
            {course.title}
          </h1>

          <p className="text-lg md:text-xl text-slate-600 mb-8 max-w-3xl leading-relaxed relative z-10 font-medium">
            {course.tagline}
          </p>

          <div className="flex flex-wrap gap-4 relative z-10">
            <Link
              href={`/admissions?course=${encodeURIComponent(course.title)}`}
              className="px-8 py-3.5 rounded-xl bg-blue-600 text-white font-bold hover:bg-blue-700 transition-all flex items-center gap-2 shadow-lg shadow-blue-500/25"
            >
              Enroll in This Course
              <ArrowRight size={18} />
            </Link>
            <a
              href={`tel:${SITE.phoneTel}`}
              className="px-6 py-3.5 rounded-xl bg-slate-100 text-slate-800 font-bold hover:bg-slate-200 transition-colors flex items-center gap-2"
            >
              <Phone size={18} className="text-blue-600" />
              Call Counselor
            </a>
          </div>
        </div>
      </section>

      {/* Main Content Grid */}
      <div className="container mx-auto px-6 max-w-6xl grid grid-cols-1 lg:grid-cols-3 gap-10">
        {/* Left 2 Columns: Overview, Syllabus, Outcomes */}
        <div className="lg:col-span-2 space-y-10">
          {/* About this course */}
          <section className="bg-white rounded-3xl border border-slate-200 p-8">
            <h2 className="text-2xl font-black text-slate-900 mb-4">
              About the Course
            </h2>
            <p className="text-slate-600 leading-relaxed mb-6">
              {course.longDescription}
            </p>
            <div className="bg-blue-50/60 rounded-2xl p-5 border border-blue-100">
              <h3 className="font-bold text-slate-900 text-sm mb-1 flex items-center gap-2">
                <Users size={16} className="text-blue-600" />
                Prerequisites & Eligibility
              </h3>
              <p className="text-slate-600 text-sm">
                {course.prerequisites}
              </p>
            </div>
          </section>

          {/* Detailed Syllabus */}
          <section className="bg-white rounded-3xl border border-slate-200 p-8">
            <h2 className="text-2xl font-black text-slate-900 mb-6 flex items-center gap-2.5">
              <BookOpen className="text-blue-600" size={26} />
              Detailed Course Curriculum
            </h2>
            <div className="space-y-4">
              {course.curriculum.map((mod, index) => (
                <div
                  key={index}
                  className="rounded-2xl border border-slate-200/80 p-5 bg-slate-50/50 hover:bg-slate-50 transition-colors"
                >
                  <h3 className="font-bold text-slate-900 text-lg mb-3 flex items-center gap-2">
                    <span className="w-7 h-7 rounded-lg bg-blue-100 text-blue-700 text-xs font-black flex items-center justify-center shrink-0">
                      0{index + 1}
                    </span>
                    {mod.module}
                  </h3>
                  <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 pl-9">
                    {mod.topics.map((topic, tIndex) => (
                      <li key={tIndex} className="text-slate-600 text-sm flex items-start gap-2">
                        <span className="text-cyan-500 font-bold">•</span>
                        <span>{topic}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          {/* Learning Outcomes */}
          <section className="bg-white rounded-3xl border border-slate-200 p-8">
            <h2 className="text-2xl font-black text-slate-900 mb-6 flex items-center gap-2.5">
              <CheckCircle2 className="text-emerald-500" size={26} />
              What You Will Achieve
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {course.learningOutcomes.map((outcome, idx) => (
                <div key={idx} className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                  <CheckCircle2 size={18} className="text-emerald-600 shrink-0 mt-0.5" />
                  <span className="text-slate-700 text-sm font-medium leading-snug">{outcome}</span>
                </div>
              ))}
            </div>
          </section>

          {/* Career Opportunities */}
          <section className="bg-white rounded-3xl border border-slate-200 p-8">
            <h2 className="text-2xl font-black text-slate-900 mb-4 flex items-center gap-2.5">
              <Briefcase className="text-indigo-600" size={26} />
              Career & Job Roles
            </h2>
            <p className="text-slate-600 text-sm mb-6">
              Completing this course with Vivek Institute of Technology qualifies you for roles across corporate offices, SMBs, and IT agencies in Gurugram:
            </p>
            <div className="flex flex-wrap gap-2.5">
              {course.careerRoles.map((role, idx) => (
                <span
                  key={idx}
                  className="px-4 py-2 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-800 text-sm font-semibold"
                >
                  {role}
                </span>
              ))}
            </div>
          </section>

          {/* Course FAQs */}
          {course.faqs.length > 0 && (
            <section className="bg-white rounded-3xl border border-slate-200 p-8">
              <h2 className="text-2xl font-black text-slate-900 mb-6 flex items-center gap-2.5">
                <HelpCircle className="text-blue-600" size={26} />
                Frequently Asked Questions
              </h2>
              <div className="space-y-4">
                {course.faqs.map((faq, i) => (
                  <div key={i} className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80">
                    <h3 className="font-bold text-slate-900 mb-2">{faq.q}</h3>
                    <p className="text-slate-600 text-sm leading-relaxed">{faq.a}</p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Right 1 Column: Sticky Details Card, Certification, Location CTA */}
        <div className="space-y-6">
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm sticky top-24">
            <h3 className="font-black text-xl text-slate-900 mb-6 pb-4 border-b border-slate-100">
              Course Highlights
            </h3>

            <div className="space-y-4 mb-8 text-sm">
              <div className="flex justify-between items-center py-1 border-b border-slate-100">
                <span className="text-slate-500 flex items-center gap-2">
                  <Clock size={16} className="text-blue-500" /> Duration
                </span>
                <span className="font-bold text-slate-800">{course.duration}</span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-slate-100">
                <span className="text-slate-500 flex items-center gap-2">
                  <BarChart size={16} className="text-cyan-500" /> Skill Level
                </span>
                <span className="font-bold text-slate-800">{course.level}</span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-slate-100">
                <span className="text-slate-500 flex items-center gap-2">
                  <Users size={16} className="text-indigo-500" /> Batch Mode
                </span>
                <span className="font-bold text-slate-800">Classroom / 1:1 Lab</span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-slate-100">
                <span className="text-slate-500 flex items-center gap-2">
                  <Calendar size={16} className="text-emerald-500" /> New Batches
                </span>
                <span className="font-bold text-emerald-600">Starting Weekly</span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-slate-100">
                <span className="text-slate-500 flex items-center gap-2">
                  <Award size={16} className="text-amber-500" /> Certificate
                </span>
                <span className="font-bold text-slate-800">Online Verifiable</span>
              </div>
            </div>

            <Link
              href={`/admissions?course=${encodeURIComponent(course.title)}`}
              className="w-full py-4 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-bold text-center block shadow-md hover:shadow-lg transition-all mb-3"
            >
              Apply For Admission
            </Link>

            <Link
              href="/contact"
              className="w-full py-3 rounded-xl bg-slate-100 text-slate-700 font-semibold text-center block hover:bg-slate-200 transition-colors text-sm"
            >
              Book a Free Demo Class
            </Link>

            {/* Certification Badge */}
            <div className="mt-8 pt-6 border-t border-slate-100 text-center">
              <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 mx-auto mb-3 flex items-center justify-center">
                <ShieldCheck size={28} />
              </div>
              <h4 className="font-bold text-slate-900 text-sm mb-1">
                Official VIT Certification
              </h4>
              <p className="text-slate-500 text-xs leading-relaxed">
                {course.certificationDetails}
              </p>
            </div>
          </div>

          {/* Service Area Card */}
          <div className="bg-gradient-to-br from-slate-900 to-blue-950 text-white rounded-3xl p-6">
            <h4 className="font-bold text-base mb-2 flex items-center gap-2">
              <GraduationCap className="text-cyan-400" size={20} />
              Serving Gurugram Students
            </h4>
            <p className="text-slate-300 text-xs mb-4 leading-relaxed">
              Our campus is located in Ashok Vihar Ph 3 Ext, easily accessible from Palam Vihar, Bajghera Chowk, Dwarka Expressway, and Sector 23.
            </p>
            <Link
              href="/locations"
              className="inline-flex items-center gap-1.5 text-xs text-cyan-400 font-bold hover:underline"
            >
              Find directions from your sector
              <ArrowRight size={14} />
            </Link>
          </div>

          {/* Related Courses */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6">
            <h4 className="font-black text-slate-900 text-base mb-4">
              Related Courses
            </h4>
            <div className="space-y-3">
              {relatedCourses.map((rel) => (
                <Link
                  key={rel.slug}
                  href={`/courses/${rel.slug}`}
                  className="block p-3 rounded-xl border border-slate-100 hover:border-blue-200 hover:bg-blue-50/30 transition-all group"
                >
                  <p className="font-bold text-slate-900 text-sm group-hover:text-blue-600 transition-colors">
                    {rel.shortTitle}
                  </p>
                  <p className="text-xs text-slate-500 flex items-center gap-2 mt-1">
                    <span>{rel.duration}</span>
                    <span>•</span>
                    <span>{rel.category}</span>
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

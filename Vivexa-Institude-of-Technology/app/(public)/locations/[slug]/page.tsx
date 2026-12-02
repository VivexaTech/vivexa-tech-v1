import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { 
  MapPin, Navigation, Clock, CheckCircle2, ArrowRight, 
  Phone, Bus, Car, GraduationCap, Quote, HelpCircle, 
  Building2, Sparkles, Compass
} from "lucide-react";
import Breadcrumbs from "@/components/Breadcrumbs";
import { GURUGRAM_LOCATIONS, type LocationInfo } from "@/lib/locationsData";
import { DETAILED_COURSES } from "@/lib/coursesData";
import { SITE } from "@/lib/siteConfig";
import { generateSeoMetadata, buildLocalBusinessSchema, buildFAQSchema, sanitizeJsonLd } from "@/lib/seo";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return GURUGRAM_LOCATIONS.map((loc) => ({
    slug: loc.slug,
  }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const location = GURUGRAM_LOCATIONS.find((l) => l.slug === slug);

  if (!location) {
    return {
      title: "Location Not Found",
      description: "The requested Gurugram service location was not found.",
    };
  }

  return generateSeoMetadata({
    title: location.metaTitle,
    description: location.metaDescription,
    path: `/locations/${location.slug}`,
    keywords: [
      `Computer Institute in ${location.name}`,
      `Computer Classes near ${location.name}`,
      `DCA Course ${location.name}`,
      `Tally Prime GST ${location.name}`,
      `IT Training ${location.name}`,
      "Computer Institute Gurugram",
    ],
  });
}

export default async function LocationDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const location = GURUGRAM_LOCATIONS.find((l) => l.slug === slug);

  if (!location) {
    notFound();
  }

  const localBusinessSchema = buildLocalBusinessSchema({
    "@id": `${SITE.url}/locations/${location.slug}#localbusiness`,
    name: `${SITE.name} - Serving ${location.name}`,
    description: location.metaDescription,
    areaServed: {
      "@type": "AdministrativeArea",
      name: location.name,
      postalCode: location.pincode,
    },
  });

  const faqSchema = buildFAQSchema(location.localFaqs);

  // Find popular course cards
  const topCourses = DETAILED_COURSES.slice(0, 4);

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 pb-20 pt-28">
      {/* JSON-LD Schemas */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: sanitizeJsonLd(localBusinessSchema),
        }}
      />
      {location.localFaqs.length > 0 && (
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
            { name: "Locations", url: "/locations" },
            { name: location.name, url: `/locations/${location.slug}` },
          ]}
        />
      </div>

      {/* Hero Section */}
      <section className="container mx-auto px-6 max-w-6xl mb-12">
        <div className="bg-white rounded-[2rem] border border-slate-200 p-8 md:p-12 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-br from-blue-600/10 via-cyan-400/10 to-transparent rounded-full blur-3xl pointer-events-none" />

          <div className="flex flex-wrap items-center gap-3 mb-6 relative z-10">
            <span className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
              <MapPin size={14} />
              {location.name}
            </span>
            <span className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
              <Navigation size={14} className="text-cyan-500" />
              {location.distanceFromCampus} from Campus
            </span>
            <span className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
              <Clock size={14} className="text-blue-500" />
              ~{location.approxTravelTime} Commute
            </span>
            <span className="text-xs font-semibold bg-slate-100 text-slate-600 px-3 py-1.5 rounded-full">
              PIN: {location.pincode}
            </span>
          </div>

          <h1 className="text-3xl md:text-5xl font-black text-slate-900 mb-6 tracking-tight relative z-10">
            Computer & IT Training for Students in{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-cyan-500">
              {location.name}
            </span>
          </h1>

          <p className="text-lg md:text-xl text-slate-600 mb-8 max-w-3xl leading-relaxed relative z-10 font-medium">
            {location.subTitle}. Just {location.approxTravelTime} away at DD Complex, Bajghera Chowk, Palam Vihar Phase 1, Gurgaon.
          </p>

          <div className="flex flex-wrap gap-4 relative z-10">
            <Link
              href="/admissions"
              className="px-8 py-3.5 rounded-xl bg-blue-600 text-white font-bold hover:bg-blue-700 transition-all flex items-center gap-2 shadow-lg shadow-blue-500/25"
            >
              Apply for Admission
              <ArrowRight size={18} />
            </Link>
            <a
              href={`tel:${SITE.phoneTel}`}
              className="px-6 py-3.5 rounded-xl bg-slate-100 text-slate-800 font-bold hover:bg-slate-200 transition-colors flex items-center gap-2"
            >
              <Phone size={18} className="text-blue-600" />
              Call: {SITE.phone}
            </a>
          </div>
        </div>
      </section>

      {/* Main Content Grid */}
      <div className="container mx-auto px-6 max-w-6xl grid grid-cols-1 lg:grid-cols-3 gap-10">
        {/* Left 2 Columns: Commute, Why Choose Us, Popular Courses, FAQs */}
        <div className="lg:col-span-2 space-y-10">
          {/* Commute & Connectivity Info */}
          <section className="bg-white rounded-3xl border border-slate-200 p-8">
            <h2 className="text-2xl font-black text-slate-900 mb-4 flex items-center gap-2.5">
              <Navigation className="text-blue-600" size={24} />
              How to Reach Vivexa Institute from {location.name}
            </h2>
            <p className="text-slate-600 leading-relaxed mb-6">
              {location.connectivityNotes}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-100">
                <p className="text-xs font-bold text-blue-700 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                  <Bus size={14} /> Recommended Transport
                </p>
                <p className="text-sm text-slate-700 font-medium">
                  {location.bestTransportMode}
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-cyan-50/60 border border-cyan-100">
                <p className="text-xs font-bold text-cyan-700 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                  <Compass size={14} /> Estimated Travel Time
                </p>
                <p className="text-sm text-slate-700 font-medium">
                  {location.approxTravelTime} ({location.distanceFromCampus})
                </p>
              </div>
            </div>

            <div className="mt-6 pt-6 border-t border-slate-100">
              <h3 className="font-bold text-slate-900 text-sm mb-3">
                Key Landmarks En Route & Nearby:
              </h3>
              <div className="flex flex-wrap gap-2">
                {location.nearbyLandmarks.map((landmark, idx) => (
                  <span
                    key={idx}
                    className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium"
                  >
                    📍 {landmark}
                  </span>
                ))}
              </div>
            </div>
          </section>

          {/* Why Students from this area Choose Us */}
          <section className="bg-white rounded-3xl border border-slate-200 p-8">
            <h2 className="text-2xl font-black text-slate-900 mb-6 flex items-center gap-2.5">
              <Sparkles className="text-amber-500" size={24} />
              Why Students from {location.name} Choose Vivexa
            </h2>
            <div className="space-y-3.5">
              {location.whyStudentsChooseUs.map((reason, idx) => (
                <div key={idx} className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                  <CheckCircle2 size={18} className="text-blue-600 shrink-0 mt-0.5" />
                  <span className="text-slate-700 text-sm font-medium leading-relaxed">{reason}</span>
                </div>
              ))}
            </div>
          </section>

          {/* Popular Courses for this Area */}
          <section className="bg-white rounded-3xl border border-slate-200 p-8">
            <h2 className="text-2xl font-black text-slate-900 mb-4 flex items-center gap-2.5">
              <GraduationCap className="text-indigo-600" size={24} />
              Popular Courses for Learners from {location.name}
            </h2>
            <p className="text-slate-600 text-sm mb-6">
              Our students from {location.name} frequently choose these career-oriented certifications:
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {topCourses.map((c) => (
                <Link
                  key={c.slug}
                  href={`/courses/${c.slug}`}
                  className="p-5 rounded-2xl border border-slate-200 hover:border-blue-500/50 hover:bg-blue-50/20 transition-all group block"
                >
                  <span className="text-xs font-bold text-blue-600 uppercase tracking-wider block mb-1">
                    {c.duration} • {c.level}
                  </span>
                  <h3 className="font-bold text-slate-900 text-base mb-2 group-hover:text-blue-600 transition-colors">
                    {c.title}
                  </h3>
                  <p className="text-xs text-slate-600 line-clamp-2 mb-3">
                    {c.description}
                  </p>
                  <span className="text-xs font-bold text-blue-600 flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                    View Course Details <ArrowRight size={12} />
                  </span>
                </Link>
              ))}
            </div>
          </section>

          {/* Local Testimonial */}
          <section className="bg-gradient-to-br from-blue-900 to-indigo-950 text-white rounded-3xl p-8 relative overflow-hidden">
            <div className="w-12 h-12 rounded-2xl bg-white/10 text-cyan-400 flex items-center justify-center mb-4">
              <Quote size={24} />
            </div>
            <p className="text-slate-100 text-base md:text-lg leading-relaxed mb-6 italic">
              "{location.localTestimonial.feedback}"
            </p>
            <div>
              <p className="font-bold text-white text-base">
                {location.localTestimonial.name}
              </p>
              <p className="text-cyan-300 text-xs">
                {location.localTestimonial.course} • Resident of {location.localTestimonial.locality}
              </p>
            </div>
          </section>

          {/* Local FAQs */}
          {location.localFaqs.length > 0 && (
            <section className="bg-white rounded-3xl border border-slate-200 p-8">
              <h2 className="text-2xl font-black text-slate-900 mb-6 flex items-center gap-2.5">
                <HelpCircle className="text-blue-600" size={24} />
                Frequently Asked Questions for {location.name}
              </h2>
              <div className="space-y-4">
                {location.localFaqs.map((faq, i) => (
                  <div key={i} className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80">
                    <h3 className="font-bold text-slate-900 mb-2">{faq.q}</h3>
                    <p className="text-slate-600 text-sm leading-relaxed">{faq.a}</p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Right 1 Column: Campus Map, NAP, Other Locations */}
        <div className="space-y-6">
          {/* Map Embed Card */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm sticky top-24">
            <h3 className="font-black text-xl text-slate-900 mb-2">
              Campus Location
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              DD Complex, Bajghera Chowk, Palam Vihar Phase 1, Gurugram
            </p>

            <div className="rounded-2xl overflow-hidden border border-slate-200 h-52 bg-slate-100 mb-5">
              <iframe
                title={`Map directions from ${location.name} to Vivexa Institute of Technology`}
                src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3506.74100989222!2d77.0267113!3d28.5089012!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x390d19e000000001%3A0x0!2sAshok%20Vihar%20Phase%20III%20Extension%2C%20Gurugram!5e0!3m2!1sen!2sin!4v1700000000000!5m2!1sen!2sin"
                width="100%"
                height="100%"
                style={{ border: 0 }}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>

            <div className="space-y-3 text-xs text-slate-600 mb-6">
              <p className="flex items-start gap-2">
                <MapPin size={16} className="text-blue-600 shrink-0 mt-0.5" />
                <span>{SITE.addressFormatted}</span>
              </p>
              <p className="flex items-center gap-2">
                <Clock size={16} className="text-cyan-600 shrink-0" />
                <span>Mon - Sat: 9:00 AM - 6:00 PM</span>
              </p>
              <p className="flex items-center gap-2">
                <Phone size={16} className="text-emerald-600 shrink-0" />
                <a href={`tel:${SITE.phoneTel}`} className="font-bold text-slate-900 hover:text-blue-600">
                  {SITE.phone}
                </a>
              </p>
            </div>

            <Link
              href="/admissions"
              className="w-full py-3.5 rounded-xl bg-blue-600 text-white font-bold text-center block shadow-md hover:bg-blue-700 transition-colors mb-2.5"
            >
              Book Free Demo Class
            </Link>

            <a
              href={SITE.googleBusinessProfile}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3 rounded-xl bg-slate-100 text-slate-700 font-semibold text-center block hover:bg-slate-200 transition-colors text-xs"
            >
              Get Campus Directions (Google Maps)
            </a>
          </div>

          {/* Other Nearby Gurugram Areas */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6">
            <h4 className="font-black text-slate-900 text-base mb-4">
              Other Nearby Locations
            </h4>
            <div className="space-y-2">
              {GURUGRAM_LOCATIONS.filter((l) => l.slug !== location.slug).slice(0, 5).map((other) => (
                <Link
                  key={other.slug}
                  href={`/locations/${other.slug}`}
                  className="flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-50 transition-colors text-xs font-semibold text-slate-700 group"
                >
                  <span className="group-hover:text-blue-600 transition-colors">
                    {other.name}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {other.approxTravelTime}
                  </span>
                </Link>
              ))}
            </div>
            <Link
              href="/locations"
              className="mt-4 pt-3 border-t border-slate-100 block text-center text-xs font-bold text-blue-600 hover:underline"
            >
              View All Gurugram Locations →
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { 
  MapPin, Navigation, Clock, ArrowRight, CheckCircle2, 
  Phone, Building2, Sparkles, MapPinned, Compass
} from "lucide-react";
import Breadcrumbs from "@/components/Breadcrumbs";
import { GURUGRAM_LOCATIONS } from "@/lib/locationsData";
import { SITE } from "@/lib/siteConfig";
import { generateSeoMetadata, buildLocalBusinessSchema, buildBreadcrumbSchema, sanitizeJsonLd } from "@/lib/seo";

export const metadata: Metadata = generateSeoMetadata({
  title: "Service Areas & Location Directory in Gurugram | Vivexa Institute of Technology",
  description:
    "Find computer training centers & IT courses near your sector in Gurugram: Palam Vihar, Bajghera Chowk, Sector 23, Sector 22, Dwarka Expressway, Ashok Vihar, Sheetla Mata Mandir, and Old Delhi Road.",
  path: "/locations",
  keywords: [
    "Computer Institute in Gurugram",
    "Computer Classes Palam Vihar",
    "Computer Center Bajghera Chowk",
    "Computer Institute Sector 23 Gurugram",
    "Computer Institute Dwarka Expressway",
    "IT Training Ashok Vihar Gurugram",
  ],
});

export default function LocationsDirectoryPage() {
  const localBusinessSchema = buildLocalBusinessSchema();
  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: "Locations", url: "/locations" },
  ]);

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 pb-20 pt-28">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: sanitizeJsonLd(localBusinessSchema),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: sanitizeJsonLd(breadcrumbSchema),
        }}
      />

      <div className="container mx-auto px-6 max-w-6xl mb-6">
        <Breadcrumbs items={[{ name: "Locations Directory", url: "/locations" }]} />
      </div>

      {/* Hero Section */}
      <section className="container mx-auto px-6 max-w-6xl mb-12">
        <div className="bg-white rounded-[2.5rem] border border-slate-200 p-8 md:p-14 shadow-sm relative overflow-hidden text-center md:text-left">
          <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-br from-blue-500/10 via-cyan-400/10 to-transparent rounded-full blur-3xl pointer-events-none" />

          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold uppercase tracking-wider mb-6">
            <Compass size={14} />
            Gurugram Service Coverage
          </div>

          <h1 className="text-3xl md:text-5xl font-black text-slate-900 mb-6 tracking-tight max-w-3xl">
            Computer & IT Training Across <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-cyan-500">Gurugram</span>
          </h1>

          <p className="text-slate-600 text-base md:text-lg max-w-2xl leading-relaxed mb-8">
            Vivexa Institute of Technology is conveniently located at DD Complex, Bajghera Chowk, Palam Vihar Phase 1, Gurgaon, easily accessible from all sectors across Gurugram, Delhi NCR, and worldwide online.
          </p>

          <div className="flex flex-wrap gap-4 items-center">
            <a
              href="#areas"
              className="px-6 py-3.5 rounded-xl bg-blue-600 text-white font-bold hover:bg-blue-700 transition-all flex items-center gap-2 shadow-md"
            >
              Explore Your Area
              <ArrowRight size={16} />
            </a>
            <a
              href={`tel:${SITE.phoneTel}`}
              className="px-6 py-3.5 rounded-xl bg-slate-100 text-slate-800 font-bold hover:bg-slate-200 transition-colors flex items-center gap-2"
            >
              <Phone size={16} className="text-blue-600" />
              Call Admission Office
            </a>
          </div>
        </div>
      </section>

      {/* All Service Areas Grid */}
      <section id="areas" className="container mx-auto px-6 max-w-6xl mb-16">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 gap-4">
          <div>
            <h2 className="text-2xl md:text-3xl font-black text-slate-900">
              Select Your Neighborhood or Sector
            </h2>
            <p className="text-slate-600 text-sm mt-1">
              Find customized transit routes, travel times, and popular courses for students from your area.
            </p>
          </div>
          <div className="text-xs text-slate-500 font-semibold bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200">
            {GURUGRAM_LOCATIONS.length} Dedicated Hubs
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {GURUGRAM_LOCATIONS.map((loc) => (
            <Link
              key={loc.slug}
              href={`/locations/${loc.slug}`}
              className="group bg-white rounded-2xl border border-slate-200 p-6 hover:border-blue-500/50 hover:shadow-xl hover:shadow-blue-500/10 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex justify-between items-start mb-4">
                  <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-colors">
                    <MapPin size={24} />
                  </div>
                  <span className="text-xs font-bold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
                    PIN: {loc.pincode}
                  </span>
                </div>

                <h3 className="text-xl font-bold text-slate-900 mb-2 group-hover:text-blue-600 transition-colors">
                  {loc.name}
                </h3>
                <p className="text-xs text-slate-500 mb-4 line-clamp-2">
                  {loc.subTitle}
                </p>

                <div className="space-y-2 mb-6 text-xs text-slate-600">
                  <div className="flex items-center gap-2">
                    <Navigation size={14} className="text-cyan-500 shrink-0" />
                    <span>Distance: <strong className="text-slate-800">{loc.distanceFromCampus}</strong></span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock size={14} className="text-blue-500 shrink-0" />
                    <span>Commute Time: <strong className="text-slate-800">{loc.approxTravelTime}</strong></span>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 mb-4">
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                    Key Landmarks:
                  </p>
                  <p className="text-xs text-slate-600 line-clamp-2">
                    {loc.nearbyLandmarks.slice(0, 3).join(" • ")}
                  </p>
                </div>
              </div>

              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 group-hover:translate-x-1 transition-transform">
                View Route & Courses <ArrowRight size={14} />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Complete Service Areas Tag List */}
      <section className="container mx-auto px-6 max-w-6xl mb-16">
        <div className="bg-white rounded-3xl border border-slate-200 p-8">
          <h2 className="text-xl font-black text-slate-900 mb-4 flex items-center gap-2">
            <MapPinned size={22} className="text-blue-600" />
            Full Gurugram Service Area Coverage
          </h2>
          <p className="text-slate-600 text-sm mb-6">
            We provide classroom computer training, student portal access, and career certificates to learners across these Gurugram sectors and neighboring locations:
          </p>
          <div className="flex flex-wrap gap-2">
            {SITE.serviceAreas.map((area) => (
              <span
                key={area}
                className="px-3.5 py-1.5 rounded-lg bg-slate-100 border border-slate-200 text-slate-700 text-xs font-medium hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200 transition-colors"
              >
                {area}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Central Campus Info Card */}
      <section className="container mx-auto px-6 max-w-6xl">
        <div className="bg-gradient-to-br from-slate-900 to-blue-950 text-white rounded-3xl p-8 md:p-12 shadow-xl">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-cyan-400">
                Central Campus
              </span>
              <h2 className="text-2xl md:text-3xl font-black mt-2 mb-4">
                Visit Us at DD Complex, Bajghera Chowk
              </h2>
              <p className="text-slate-300 text-sm mb-6 leading-relaxed">
                Take a free campus tour, sit in on a live demonstration lecture, and speak with our course counselors in person.
              </p>
              <div className="space-y-3 text-sm text-slate-300 mb-6">
                <p className="flex items-start gap-2.5">
                  <MapPin size={18} className="text-cyan-400 shrink-0 mt-0.5" />
                  <span>{SITE.addressFormatted}</span>
                </p>
                <p className="flex items-center gap-2.5">
                  <Clock size={18} className="text-cyan-400 shrink-0" />
                  <span>Mon - Sat: 9:00 AM - 6:00 PM</span>
                </p>
                <p className="flex items-center gap-2.5">
                  <Phone size={18} className="text-cyan-400 shrink-0" />
                  <a href={`tel:${SITE.phoneTel}`} className="hover:text-cyan-300 font-semibold">
                    {SITE.phone}
                  </a>
                </p>
              </div>
              <a
                href={SITE.googleBusinessProfile}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-bold transition-all"
              >
                <span>View on Google Business Profile</span>
                <ArrowRight size={14} />
              </a>
            </div>

            <div className="rounded-2xl overflow-hidden border border-white/10 shadow-lg h-64 bg-slate-800">
              <iframe
                title="Vivexa Institute of Technology Location Map"
                src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3506.74100989222!2d77.0267113!3d28.5089012!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x390d19e000000001%3A0x0!2sAshok%20Vihar%20Phase%20III%20Extension%2C%20Gurugram!5e0!3m2!1sen!2sin!4v1700000000000!5m2!1sen!2sin"
                width="100%"
                height="100%"
                style={{ border: 0 }}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

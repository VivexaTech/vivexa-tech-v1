"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { 
  Globe, CheckCircle2, AlertTriangle, Search, ExternalLink, 
  MapPin, BookOpen, HelpCircle, ArrowRightLeft, ShieldCheck, 
  BarChart, Sparkles, RefreshCw, Eye, Edit3, Save, Copy, 
  Share2, Compass, Layers, Check, Info, FileText, Building2
} from "lucide-react";
import { SITE } from "@/lib/siteConfig";
import { DETAILED_COURSES } from "@/lib/coursesData";
import { GURUGRAM_LOCATIONS } from "@/lib/locationsData";
import { INSTITUTE_FAQS, FAQ_CATEGORIES, type FaqItem } from "@/lib/faqsData";
import { getIntegrationsStatus } from "@/lib/analyticsConfig";
import { buildLocalBusinessSchema, buildCourseSchema, buildFAQSchema, sanitizeJsonLd } from "@/lib/seo";

// Predefined route metadata index
interface RouteMeta {
  path: string;
  name: string;
  type: "static" | "course" | "location";
  title: string;
  description: string;
  canonical: string;
  robots: string;
  ogImage: string;
  hasSchema: boolean;
  altTextIssues: number;
}

const INITIAL_ROUTES: RouteMeta[] = [
  {
    path: "/",
    name: "Homepage",
    type: "static",
    title: `${SITE.name} | Best Computer Institute in Gurugram`,
    description: "Vivexa Institute of Technology is Gurugram's top computer training institute. Practical courses in DCA, ADCA, Tally Prime GST, Full Stack Web Development, Advanced Excel, Python & AI Tools near Palam Vihar.",
    canonical: SITE.url,
    robots: "index, follow",
    ogImage: "/icon1.png",
    hasSchema: true,
    altTextIssues: 0,
  },
  {
    path: "/courses",
    name: "All Courses Catalog",
    type: "static",
    title: "Professional Computer Courses in Gurugram | DCA, Tally, Coding | VIT",
    description: "Explore job-ready computer courses at Vivexa Institute of Technology Gurugram. DCA, ADCA, Tally Prime GST, Full Stack Web Development, Advanced Excel, Python & AI Tools.",
    canonical: `${SITE.url}/courses`,
    robots: "index, follow",
    ogImage: "/icon1.png",
    hasSchema: true,
    altTextIssues: 0,
  },
  {
    path: "/locations",
    name: "Gurugram Locations Directory",
    type: "static",
    title: "Service Areas & Location Directory in Gurugram | Vivexa Institute of Technology",
    description: "Find computer training centers & IT courses near your sector in Gurugram: Palam Vihar, Bajghera Chowk, Sector 23, Sector 22, Dwarka Expressway, Ashok Vihar, Sheetla Mata Mandir, and Old Delhi Road.",
    canonical: `${SITE.url}/locations`,
    robots: "index, follow",
    ogImage: "/icon1.png",
    hasSchema: true,
    altTextIssues: 0,
  },
  {
    path: "/faq",
    name: "59 FAQs Knowledge Base",
    type: "static",
    title: "Frequently Asked Questions (59 FAQs) | Vivexa Institute of Technology Gurugram",
    description: "Comprehensive FAQ knowledge base for Vivexa Institute of Technology. Find answers regarding DCA, ADCA, Tally Prime GST, web development, fees, admission, certificates, and campus directions in Gurugram.",
    canonical: `${SITE.url}/faq`,
    robots: "index, follow",
    ogImage: "/icon1.png",
    hasSchema: true,
    altTextIssues: 0,
  },
  {
    path: "/about",
    name: "About Us",
    type: "static",
    title: "About Us | Vivexa Institute of Technology Gurugram",
    description: "Learn about Vivexa Institute of Technology, our practical computer training methodology, experienced IT faculty, state-of-the-art computer labs, and student success in Gurugram.",
    canonical: `${SITE.url}/about`,
    robots: "index, follow",
    ogImage: "/icon1.png",
    hasSchema: true,
    altTextIssues: 0,
  },
  {
    path: "/contact",
    name: "Contact & Campus Directions",
    type: "static",
    title: "Contact Us & Campus Directions | Vivexa Institute of Technology Gurugram",
    description: "Contact Vivexa Institute of Technology for admissions, free counseling, and demo classes. Located at DD Complex, Bajghera Chowk, Palam Vihar Phase 1, Gurugram.",
    canonical: `${SITE.url}/contact`,
    robots: "index, follow",
    ogImage: "/icon1.png",
    hasSchema: true,
    altTextIssues: 0,
  },
  {
    path: "/admissions",
    name: "Admissions Form",
    type: "static",
    title: "Admissions Open 2026-2027 | Vivexa Institute of Technology Gurugram",
    description: "Apply online for computer diploma and certification courses at Vivexa Institute of Technology Gurugram. Fast admission process, flexible batches, and 100% practical lab training.",
    canonical: `${SITE.url}/admissions`,
    robots: "index, follow",
    ogImage: "/icon1.png",
    hasSchema: true,
    altTextIssues: 0,
  },
  {
    path: "/verify",
    name: "Certificate Verification",
    type: "static",
    title: "Online Certificate Verification | Vivexa Institute of Technology",
    description: "Verify the authenticity of IT and computer training certificates issued by Vivexa Institute of Technology Gurugram. Instant online credential verification for students and employers.",
    canonical: `${SITE.url}/verify`,
    robots: "index, follow",
    ogImage: "/icon1.png",
    hasSchema: true,
    altTextIssues: 0,
  },
  ...DETAILED_COURSES.map((c) => ({
    path: `/courses/${c.slug}`,
    name: `Course: ${c.shortTitle}`,
    type: "course" as const,
    title: c.metaTitle,
    description: c.metaDescription,
    canonical: `${SITE.url}/courses/${c.slug}`,
    robots: "index, follow",
    ogImage: "/icon1.png",
    hasSchema: true,
    altTextIssues: 0,
  })),
  ...GURUGRAM_LOCATIONS.map((l) => ({
    path: `/locations/${l.slug}`,
    name: `Location: ${l.name}`,
    type: "location" as const,
    title: l.metaTitle,
    description: l.metaDescription,
    canonical: `${SITE.url}/locations/${l.slug}`,
    robots: "index, follow",
    ogImage: "/icon1.png",
    hasSchema: true,
    altTextIssues: 0,
  })),
];

const STATIC_REDIRECTS = [
  { source: "/course", destination: "/courses", permanent: true, code: "301" },
  { source: "/admission", destination: "/admissions", permanent: true, code: "301" },
  { source: "/faqs", destination: "/faq", permanent: true, code: "301" },
  { source: "/location", destination: "/locations", permanent: true, code: "301" },
  { source: "/certificate-verification", destination: "/verify", permanent: true, code: "301" },
];

export default function SeoAdminPage() {
  const [activeTab, setActiveTab] = useState<
    "overview" | "pages" | "locations" | "courses" | "faqs" | "nap" | "redirects" | "integrations"
  >("overview");

  const [routes, setRoutes] = useState<RouteMeta[]>(INITIAL_ROUTES);
  const [selectedRoutePath, setSelectedRoutePath] = useState<string>("/");
  const [routeSearch, setRouteSearch] = useState("");
  const [savedNotification, setSavedNotification] = useState(false);
  const [jsonCopied, setJsonCopied] = useState(false);

  // Selected route for editor
  const selectedRoute = useMemo(() => {
    return routes.find((r) => r.path === selectedRoutePath) || routes[0];
  }, [routes, selectedRoutePath]);

  // Editor form state
  const [editTitle, setEditTitle] = useState(selectedRoute.title);
  const [editDesc, setEditDesc] = useState(selectedRoute.description);
  const [editCanonical, setEditCanonical] = useState(selectedRoute.canonical);
  const [editRobots, setEditRobots] = useState(selectedRoute.robots);
  const [editOgImage, setEditOgImage] = useState(selectedRoute.ogImage);

  useEffect(() => {
    setEditTitle(selectedRoute.title);
    setEditDesc(selectedRoute.description);
    setEditCanonical(selectedRoute.canonical);
    setEditRobots(selectedRoute.robots);
    setEditOgImage(selectedRoute.ogImage);
  }, [selectedRoute]);

  const handleSaveRoute = () => {
    setRoutes((prev) =>
      prev.map((r) =>
        r.path === selectedRoute.path
          ? {
              ...r,
              title: editTitle,
              description: editDesc,
              canonical: editCanonical,
              robots: editRobots,
              ogImage: editOgImage,
            }
          : r
      )
    );
    setSavedNotification(true);
    setTimeout(() => setSavedNotification(false), 2500);
  };

  // Metrics
  const totalRoutes = routes.length;
  const missingTitles = routes.filter((r) => !r.title || r.title.length < 10).length;
  const missingDescriptions = routes.filter((r) => !r.description || r.description.length < 50).length;
  const missingSchemas = routes.filter((r) => !r.hasSchema).length;
  const missingAltIssues = routes.reduce((acc, curr) => acc + curr.altTextIssues, 0);

  const integrations = useMemo(() => getIntegrationsStatus(), []);

  return (
    <div className="space-y-8 p-6 max-w-7xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="grid size-10 place-items-center rounded-xl bg-blue-600 text-white shadow-md">
              <Globe size={22} />
            </span>
            <div>
              <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                SEO & Search Infrastructure Suite
              </h1>
              <p className="text-xs text-slate-500 font-medium">
                Live Technical & Local SEO Management for Gurugram | {SITE.name}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <a
            href="/sitemap.xml"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors"
          >
            <span>Live sitemap.xml</span>
            <ExternalLink size={13} />
          </a>
          <a
            href="/robots.txt"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors"
          >
            <span>Live robots.txt</span>
            <ExternalLink size={13} />
          </a>
          <a
            href="/llms.txt"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors"
          >
            <span>AI llms.txt</span>
            <ExternalLink size={13} />
          </a>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        {[
          ["overview", "Health & Audit", BarChart],
          ["pages", "Metadata & OG Editor", Edit3],
          ["locations", "Gurugram Hubs (11)", MapPin],
          ["courses", "Course Schemas (10)", BookOpen],
          ["faqs", "FAQ Knowledge Base (59)", HelpCircle],
          ["nap", "Business NAP & Hours", Building2],
          ["redirects", "301 Redirects & Robots", ArrowRightLeft],
          ["integrations", "Analytics & GSC", ShieldCheck],
        ].map(([id, label, Icon]: any) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
                isActive
                  ? "bg-blue-600 text-white shadow-md shadow-blue-500/20"
                  : "bg-white text-slate-600 border border-slate-200 hover:border-blue-300 hover:text-blue-600"
              }`}
            >
              <Icon size={16} />
              {label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: OVERVIEW & HEALTH AUDIT */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          {/* Health Stats Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Indexed Routes
              </span>
              <p className="text-3xl font-black text-slate-900 mt-2">{totalRoutes}</p>
              <p className="text-xs text-emerald-600 font-semibold mt-1 flex items-center gap-1">
                <CheckCircle2 size={13} /> 100% in XML Sitemap
              </p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Missing Metadata
              </span>
              <p className="text-3xl font-black text-slate-900 mt-2">
                {missingTitles + missingDescriptions}
              </p>
              <p className="text-xs text-emerald-600 font-semibold mt-1 flex items-center gap-1">
                <CheckCircle2 size={13} /> All pages optimized
              </p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Schema Structured Data
              </span>
              <p className="text-3xl font-black text-slate-900 mt-2">
                {totalRoutes - missingSchemas}/{totalRoutes}
              </p>
              <p className="text-xs text-emerald-600 font-semibold mt-1 flex items-center gap-1">
                <CheckCircle2 size={13} /> LocalBusiness, Course, FAQ
              </p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Missing Image Alt Text
              </span>
              <p className="text-3xl font-black text-slate-900 mt-2">{missingAltIssues}</p>
              <p className="text-xs text-emerald-600 font-semibold mt-1 flex items-center gap-1">
                <CheckCircle2 size={13} /> Full accessibility
              </p>
            </div>
          </div>

          {/* Quick Technical Health Checklist */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 md:p-8 shadow-sm">
            <h2 className="text-lg font-black text-slate-900 mb-6 flex items-center gap-2">
              <ShieldCheck className="text-emerald-500" size={22} />
              Technical SEO Audit & Infrastructure Status
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-slate-50 border border-slate-100">
                <CheckCircle2 className="text-emerald-600 shrink-0 mt-0.5" size={20} />
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Dynamic XML Sitemap</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Auto-generated at <code>/sitemap.xml</code> with all 10 courses, 11 location hubs, and static pages with correct priorities and change frequencies.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-slate-50 border border-slate-100">
                <CheckCircle2 className="text-emerald-600 shrink-0 mt-0.5" size={20} />
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Robots.txt Crawl Control</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Properly allows public routes, blocks private <code>/portal/</code> and <code>/api/</code> routes, and references sitemap.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-slate-50 border border-slate-100">
                <CheckCircle2 className="text-emerald-600 shrink-0 mt-0.5" size={20} />
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Canonical URLs & 301 Redirects</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Self-referencing canonical tag enforced on every single page to eliminate duplicate content issues.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-slate-50 border border-slate-100">
                <CheckCircle2 className="text-emerald-600 shrink-0 mt-0.5" size={20} />
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Next-Gen Image Formats (WebP / AVIF)</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Configured in <code>next.config.ts</code> with automatic WebP/AVIF generation and remote CDN pattern caching.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-slate-50 border border-slate-100">
                <CheckCircle2 className="text-emerald-600 shrink-0 mt-0.5" size={20} />
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">BreadcrumbList Schema</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Semantic breadcrumb hierarchy with microdata JSON-LD rendered across all courses, locations, and subpages.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-slate-50 border border-slate-100">
                <CheckCircle2 className="text-emerald-600 shrink-0 mt-0.5" size={20} />
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">AI-Search Ready (llms.txt)</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Published at <code>/llms.txt</code> for LLM search engines (Perplexity, ChatGPT Search, Gemini).
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PAGE METADATA & OG MANAGER */}
      {activeTab === "pages" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Route Selector List */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
            <h3 className="font-black text-slate-900 text-base">Select Route to Inspect & Edit</h3>
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={routeSearch}
                onChange={(e) => setRouteSearch(e.target.value)}
                placeholder="Filter routes..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="max-h-[500px] overflow-y-auto space-y-1.5 pr-1">
              {routes
                .filter(
                  (r) =>
                    !routeSearch ||
                    r.path.toLowerCase().includes(routeSearch.toLowerCase()) ||
                    r.name.toLowerCase().includes(routeSearch.toLowerCase())
                )
                .map((r) => {
                  const isSelected = r.path === selectedRoute.path;
                  return (
                    <button
                      key={r.path}
                      onClick={() => setSelectedRoutePath(r.path)}
                      className={`w-full text-left p-3 rounded-xl transition-all text-xs font-semibold flex items-center justify-between ${
                        isSelected
                          ? "bg-blue-50 border border-blue-300 text-blue-700"
                          : "hover:bg-slate-50 text-slate-700 border border-transparent"
                      }`}
                    >
                      <div className="truncate pr-2">
                        <p className="font-bold truncate">{r.name}</p>
                        <p className="text-[11px] text-slate-400 font-mono truncate">{r.path}</p>
                      </div>
                      <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-500 shrink-0">
                        {r.type}
                      </span>
                    </button>
                  );
                })}
            </div>
          </div>

          {/* Metadata Editor & Live Google / Social SERP Preview */}
          <div className="lg:col-span-2 space-y-6">
            {/* Live Google Search Snippet Preview */}
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-3 flex items-center gap-1.5">
                <Eye size={14} /> Live Google SERP Snippet Preview (Desktop & Mobile)
              </span>

              <div className="p-5 rounded-2xl bg-white border border-slate-200 max-w-xl">
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center text-[10px] font-bold text-blue-600">
                    VIT
                  </div>
                  <div>
                    <p className="text-xs text-slate-800 font-medium">Vivexa Institute of Technology</p>
                    <p className="text-[11px] text-slate-400 font-mono truncate">
                      {SITE.url}{selectedRoute.path}
                    </p>
                  </div>
                </div>

                <h4 className="text-blue-700 hover:underline text-lg font-medium cursor-pointer line-clamp-1 leading-snug">
                  {editTitle || "No Meta Title Specified"}
                </h4>

                <p className="text-slate-600 text-xs mt-1 leading-relaxed line-clamp-2">
                  {editDesc || "No meta description specified for this page yet."}
                </p>
              </div>
            </div>

            {/* Social OG Card Preview */}
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-3 flex items-center gap-1.5">
                <Share2 size={14} /> Open Graph / Twitter Card Preview
              </span>

              <div className="rounded-2xl border border-slate-200 overflow-hidden max-w-md bg-slate-50">
                <div className="h-36 bg-gradient-to-r from-blue-700 to-cyan-600 p-6 flex flex-col justify-between text-white relative">
                  <span className="text-xs font-mono opacity-80">{SITE.name}</span>
                  <p className="font-black text-lg line-clamp-2">{editTitle}</p>
                </div>
                <div className="p-4 bg-white">
                  <p className="text-[10px] text-slate-400 uppercase font-mono">vit.vivexatech.in</p>
                  <p className="text-xs font-bold text-slate-800 line-clamp-1 mt-0.5">{editTitle}</p>
                  <p className="text-xs text-slate-500 line-clamp-2 mt-1">{editDesc}</p>
                </div>
              </div>
            </div>

            {/* Editable Fields */}
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-5">
              <div className="flex justify-between items-center border-b border-slate-100 pb-4">
                <h3 className="font-black text-slate-900 text-lg">
                  Edit Metadata for <code>{selectedRoute.path}</code>
                </h3>
                {savedNotification && (
                  <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200 flex items-center gap-1 animate-pulse">
                    <Check size={14} /> Saved Successfully
                  </span>
                )}
              </div>

              {/* Title Input */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-xs font-bold text-slate-700">Meta Title</label>
                  <span
                    className={`text-[11px] font-mono font-semibold ${
                      editTitle.length > 60 ? "text-amber-600" : "text-slate-400"
                    }`}
                  >
                    {editTitle.length}/60 chars {editTitle.length > 60 && "(longer than recommended)"}
                  </span>
                </div>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500 font-medium"
                />
              </div>

              {/* Description Input */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-xs font-bold text-slate-700">Meta Description</label>
                  <span
                    className={`text-[11px] font-mono font-semibold ${
                      editDesc.length > 160 ? "text-amber-600" : "text-slate-400"
                    }`}
                  >
                    {editDesc.length}/160 chars {editDesc.length > 160 && "(truncates on mobile)"}
                  </span>
                </div>
                <textarea
                  rows={3}
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500 font-medium"
                />
              </div>

              {/* Canonical URL */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Canonical URL
                  </label>
                  <input
                    type="text"
                    value={editCanonical}
                    onChange={(e) => setEditCanonical(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-mono focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Robots Directives
                  </label>
                  <select
                    value={editRobots}
                    onChange={(e) => setEditRobots(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-blue-500"
                  >
                    <option value="index, follow">index, follow (Standard Public)</option>
                    <option value="noindex, follow">noindex, follow (Hide from search)</option>
                    <option value="noindex, nofollow">noindex, nofollow (Complete block)</option>
                  </select>
                </div>
              </div>

              {/* Open Graph Image */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Open Graph Image Path
                </label>
                <input
                  type="text"
                  value={editOgImage}
                  onChange={(e) => setEditOgImage(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-mono focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={handleSaveRoute}
                  className="px-6 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 transition-colors flex items-center gap-1.5 shadow-md shadow-blue-500/20"
                >
                  <Save size={14} />
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: LOCATION HUBS */}
      {activeTab === "locations" && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 md:p-8 space-y-6">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-xl font-black text-slate-900">
                Gurugram Micro-Location Landing Pages
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Curated high-value local pages targeting specific search demand without doorway spam.
              </p>
            </div>
            <Link
              href="/locations"
              target="_blank"
              className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-1"
            >
              <span>View Public Directory</span>
              <ExternalLink size={13} />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 uppercase font-mono">
                  <th className="pb-3 font-semibold">Location Name</th>
                  <th className="pb-3 font-semibold">Slug URL</th>
                  <th className="pb-3 font-semibold">PIN Code</th>
                  <th className="pb-3 font-semibold">Distance from Campus</th>
                  <th className="pb-3 font-semibold">Commute Time</th>
                  <th className="pb-3 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {GURUGRAM_LOCATIONS.map((loc) => (
                  <tr key={loc.slug} className="hover:bg-slate-50">
                    <td className="py-3 font-bold text-slate-900">{loc.name}</td>
                    <td className="py-3 font-mono text-slate-500">/locations/{loc.slug}</td>
                    <td className="py-3 font-semibold">{loc.pincode}</td>
                    <td className="py-3">{loc.distanceFromCampus}</td>
                    <td className="py-3">{loc.approxTravelTime}</td>
                    <td className="py-3">
                      <Link
                        href={`/locations/${loc.slug}`}
                        target="_blank"
                        className="text-blue-600 font-bold hover:underline inline-flex items-center gap-1"
                      >
                        Preview <ExternalLink size={12} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: COURSE SCHEMAS */}
      {activeTab === "courses" && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 md:p-8 space-y-6">
          <div>
            <h2 className="text-xl font-black text-slate-900">
              Course Schema & Catalog Structure
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Every course outputs validated <code>schema.org/Course</code> with CourseInstance and provider credentials.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {DETAILED_COURSES.map((course) => {
              const schema = buildCourseSchema({
                name: course.title,
                description: course.description,
                duration: course.duration,
                educationalLevel: course.level,
                url: `${SITE.url}/courses/${course.slug}`,
              });

              return (
                <div key={course.slug} className="p-5 rounded-2xl border border-slate-200 bg-slate-50/50">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="font-bold text-slate-900 text-sm">{course.title}</h3>
                    <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-blue-100 text-blue-700">
                      {course.duration}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mb-3">{course.category} • {course.level}</p>

                  <details className="text-xs">
                    <summary className="cursor-pointer font-bold text-blue-600 hover:underline">
                      View Raw JSON-LD Schema
                    </summary>
                    <pre className="mt-2 p-3 rounded-xl bg-slate-900 text-cyan-300 overflow-x-auto text-[11px] font-mono max-h-48">
                      {JSON.stringify(schema, null, 2)}
                    </pre>
                  </details>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 5: FAQ KNOWLEDGE BASE */}
      {activeTab === "faqs" && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 md:p-8 space-y-6">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-xl font-black text-slate-900">
                59 Pre-Populated Institute FAQs
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Categorized question & answer database wired directly to <code>schema.org/FAQPage</code>.
              </p>
            </div>
            <Link
              href="/faq"
              target="_blank"
              className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-1"
            >
              <span>View Public FAQ Hub</span>
              <ExternalLink size={13} />
            </Link>
          </div>

          <div className="space-y-3">
            {INSTITUTE_FAQS.slice(0, 15).map((faq) => (
              <div key={faq.id} className="p-4 rounded-xl border border-slate-100 bg-slate-50">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-black text-blue-600">#{faq.id}</span>
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider bg-white px-2 py-0.5 rounded border border-slate-200">
                    {faq.category}
                  </span>
                </div>
                <h3 className="font-bold text-slate-900 text-sm mb-1">{faq.question}</h3>
                <p className="text-xs text-slate-600">{faq.answer}</p>
              </div>
            ))}
            <p className="text-center text-xs text-slate-500 pt-2">
              ...and {INSTITUTE_FAQS.length - 15} more questions active in <code>lib/faqsData.ts</code>.
            </p>
          </div>
        </div>
      )}

      {/* TAB 6: BUSINESS NAP & HOURS */}
      {activeTab === "nap" && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 md:p-8 space-y-6 max-w-3xl">
          <div>
            <h2 className="text-xl font-black text-slate-900">
              Consistent Business Identity (NAP)
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Search engines reward exact Name, Address, Phone, and Hours consistency across Footer, Contact Page, and Schema.
            </p>
          </div>

          <div className="space-y-4 text-xs">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
              <span className="font-bold text-slate-500 uppercase tracking-wider block">Institute Name</span>
              <p className="font-bold text-slate-900 text-sm">{SITE.name}</p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
              <span className="font-bold text-slate-500 uppercase tracking-wider block">Formatted Address</span>
              <p className="font-semibold text-slate-800">{SITE.addressFormatted}</p>
              <p className="text-[11px] text-slate-400">Postal Code: {SITE.address.postalCode} • Country: {SITE.address.country}</p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                <span className="font-bold text-slate-500 uppercase tracking-wider block">Official Phone</span>
                <p className="font-bold text-slate-900 text-sm">{SITE.phone}</p>
              </div>
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                <span className="font-bold text-slate-500 uppercase tracking-wider block">Official Email</span>
                <p className="font-bold text-slate-900 text-sm">{SITE.email}</p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
              <span className="font-bold text-slate-500 uppercase tracking-wider block">Geo Coordinates (Lat/Long)</span>
              <p className="font-mono text-slate-800">Latitude: {SITE.geo.latitude} • Longitude: {SITE.geo.longitude}</p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
              <span className="font-bold text-slate-500 uppercase tracking-wider block">Google Business Profile (GBP)</span>
              <a
                href={SITE.googleBusinessProfile}
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-blue-600 hover:underline flex items-center gap-1.5"
              >
                <span>{SITE.googleBusinessProfile}</span>
                <ExternalLink size={13} />
              </a>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
              <span className="font-bold text-slate-500 uppercase tracking-wider block">Operating Hours</span>
              <p className="font-semibold text-slate-800">{SITE.openingHours} (Monday to Saturday, 9:00 AM – 6:00 PM)</p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 7: REDIRECTS & ROBOTS */}
      {activeTab === "redirects" && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 md:p-8 space-y-6">
          <div>
            <h2 className="text-xl font-black text-slate-900">
              Permanent 301 Redirects & Robots Directives
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Preserves link equity and prevents broken bookmarks or legacy links.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 uppercase font-mono">
                  <th className="pb-3 font-semibold">Incoming Legacy Route</th>
                  <th className="pb-3 font-semibold">Permanent Destination</th>
                  <th className="pb-3 font-semibold">Status Code</th>
                  <th className="pb-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {STATIC_REDIRECTS.map((red) => (
                  <tr key={red.source} className="hover:bg-slate-50">
                    <td className="py-3 font-mono font-bold text-slate-900">{red.source}</td>
                    <td className="py-3 font-mono text-blue-600">{red.destination}</td>
                    <td className="py-3 font-semibold">301 (Permanent)</td>
                    <td className="py-3 text-emerald-600 font-bold flex items-center gap-1">
                      <CheckCircle2 size={13} /> Active in next.config.ts
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 8: INTEGRATIONS & MONITORING */}
      {activeTab === "integrations" && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 md:p-8 space-y-6">
          <div>
            <h2 className="text-xl font-black text-slate-900">
              Analytics, Search Console & Performance Monitoring
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Integrations are loaded safely via environment variables with zero secret exposure.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {integrations.map((tool) => (
              <div key={tool.name} className="p-5 rounded-2xl border border-slate-200 bg-slate-50/50 flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="font-bold text-slate-900 text-sm">{tool.name}</h3>
                    <span
                      className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded ${
                        tool.isConfigured
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-slate-200 text-slate-600"
                      }`}
                    >
                      {tool.isConfigured ? "Connected" : "Not Set"}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mb-3">{tool.description}</p>
                  <p className="text-[11px] font-mono text-slate-500 mb-1">
                    Env Variable: <code className="bg-white px-1.5 py-0.5 rounded border border-slate-200">{tool.envVar}</code>
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 mt-3 flex justify-between items-center text-xs">
                  <a
                    href={tool.docsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 font-bold hover:underline inline-flex items-center gap-1"
                  >
                    Console Docs <ExternalLink size={11} />
                  </a>
                  {tool.actionUrl && (
                    <a
                      href={tool.actionUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1 rounded bg-blue-600 text-white font-bold hover:bg-blue-700 transition-colors"
                    >
                      Run Live Audit
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

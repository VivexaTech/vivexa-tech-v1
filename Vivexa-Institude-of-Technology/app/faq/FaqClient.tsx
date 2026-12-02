"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { 
  Search, ChevronDown, HelpCircle, Phone, ArrowRight, 
  MessageSquare, BookOpen, MapPin, Sparkles, Award, Wallet
} from "lucide-react";
import { INSTITUTE_FAQS, FAQ_CATEGORIES, type FaqItem } from "@/lib/faqsData";
import { SITE } from "@/lib/siteConfig";

export default function FaqClient() {
  const [selectedCategory, setSelectedCategory] = useState("All Questions");
  const [searchQuery, setSearchQuery] = useState("");
  const [openIds, setOpenIds] = useState<number[]>([1, 2, 11, 25, 35, 55]);

  const toggleFaq = (id: number) => {
    setOpenIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const filteredFaqs = useMemo(() => {
    return INSTITUTE_FAQS.filter((faq) => {
      const matchesCategory =
        selectedCategory === "All Questions" || faq.category === selectedCategory;
      const q = searchQuery.toLowerCase();
      const matchesQuery =
        !searchQuery ||
        faq.question.toLowerCase().includes(q) ||
        faq.answer.toLowerCase().includes(q);
      return matchesCategory && matchesQuery;
    });
  }, [selectedCategory, searchQuery]);

  return (
    <div className="container mx-auto px-6 max-w-5xl">
      {/* Search Header */}
      <div className="bg-white rounded-3xl border border-slate-200 p-8 md:p-12 shadow-sm mb-12 text-center relative overflow-hidden">
        <div className="absolute top-0 right-1/4 w-80 h-80 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold uppercase tracking-wider mb-6">
          <HelpCircle size={14} />
          Knowledge Base & Student FAQ
        </div>

        <h1 className="text-3xl md:text-5xl font-black text-slate-900 mb-6 tracking-tight">
          Everything You Need to Know About <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-cyan-500">VIT</span>
        </h1>

        <p className="text-slate-600 text-base md:text-lg max-w-2xl mx-auto leading-relaxed mb-8">
          Answers to the 59 most frequently asked questions regarding courses, admission procedures, fees, certifications, lab practicals, and campus accessibility in Gurugram.
        </p>

        {/* Search input */}
        <div className="relative max-w-xl mx-auto">
          <Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search questions (e.g., Tally, DCA, Fees, Palam Vihar, Certificate)..."
            className="w-full pl-12 pr-4 py-4 rounded-2xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20 transition-all text-sm font-medium"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 hover:text-slate-600"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Category Pills */}
      <div className="flex flex-wrap justify-center gap-2.5 mb-10">
        {FAQ_CATEGORIES.map((cat) => {
          const count = cat === "All Questions"
            ? INSTITUTE_FAQS.length
            : INSTITUTE_FAQS.filter((f) => f.category === cat).length;
          const isSelected = selectedCategory === cat;
          return (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 rounded-full text-xs font-bold transition-all border ${
                isSelected
                  ? "bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-500/20 scale-105"
                  : "bg-white text-slate-600 border-slate-200 hover:border-blue-300 hover:text-blue-600"
              }`}
            >
              {cat} ({count})
            </button>
          );
        })}
      </div>

      {/* Questions Count */}
      <div className="flex justify-between items-center mb-6 px-2 text-xs text-slate-500 font-semibold">
        <span>Showing {filteredFaqs.length} of {INSTITUTE_FAQS.length} Questions</span>
        <button
          onClick={() => {
            if (openIds.length === filteredFaqs.length) {
              setOpenIds([]);
            } else {
              setOpenIds(filteredFaqs.map((f) => f.id));
            }
          }}
          className="text-blue-600 hover:underline"
        >
          {openIds.length === filteredFaqs.length ? "Collapse All" : "Expand All"}
        </button>
      </div>

      {/* FAQs List */}
      <div className="space-y-4 mb-16">
        {filteredFaqs.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center">
            <HelpCircle size={40} className="mx-auto text-slate-300 mb-3" />
            <h3 className="font-bold text-lg text-slate-800 mb-1">No matching questions found</h3>
            <p className="text-slate-500 text-sm mb-6">
              Try searching with different terms or select "All Questions".
            </p>
            <button
              onClick={() => {
                setSearchQuery("");
                setSelectedCategory("All Questions");
              }}
              className="px-6 py-2.5 rounded-full bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 transition-colors"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          filteredFaqs.map((faq) => {
            const isOpen = openIds.includes(faq.id);
            return (
              <div
                key={faq.id}
                className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden transition-all shadow-sm hover:border-blue-300"
              >
                <button
                  onClick={() => toggleFaq(faq.id)}
                  className="w-full p-6 text-left flex items-start justify-between gap-4 font-bold text-slate-900 hover:text-blue-600 transition-colors"
                  aria-expanded={isOpen}
                >
                  <div className="flex items-start gap-3.5">
                    <span className="w-6 h-6 rounded-lg bg-blue-50 text-blue-700 text-xs font-black flex items-center justify-center shrink-0 mt-0.5">
                      {faq.id}
                    </span>
                    <span className="text-base md:text-lg leading-snug">{faq.question}</span>
                  </div>
                  <ChevronDown
                    size={20}
                    className={`text-slate-400 shrink-0 transition-transform duration-200 mt-1 ${
                      isOpen ? "rotate-180 text-blue-600" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-6 pb-6 pt-1 text-slate-600 text-sm md:text-base leading-relaxed pl-16 border-t border-slate-100 bg-slate-50/40">
                    <p>{faq.answer}</p>
                    <div className="mt-3">
                      <span className="text-[11px] font-semibold text-slate-400 bg-slate-100 px-2 py-0.5 rounded">
                        {faq.category}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Still Have Questions CTA */}
      <div className="bg-gradient-to-br from-blue-700 via-blue-600 to-cyan-500 rounded-3xl p-8 md:p-12 text-white text-center shadow-xl mb-12">
        <h2 className="text-2xl md:text-3xl font-black mb-3">
          Still Have Questions About Our Training?
        </h2>
        <p className="text-blue-100 text-sm md:text-base max-w-xl mx-auto mb-8 font-medium">
          Our admission counselors are available Monday through Saturday (9 AM – 6 PM) to guide you on syllabus choices, batch timings, and career paths.
        </p>
        <div className="flex flex-wrap justify-center gap-4">
          <Link
            href="/admissions"
            className="px-8 py-3.5 rounded-full bg-white text-blue-700 font-bold text-sm hover:scale-105 transition-all shadow-md flex items-center gap-2"
          >
            Apply for Admission
            <ArrowRight size={16} />
          </Link>
          <a
            href={`tel:${SITE.phoneTel}`}
            className="px-8 py-3.5 rounded-full bg-blue-900/60 border border-white/20 text-white font-bold text-sm hover:bg-blue-900/90 transition-all flex items-center gap-2"
          >
            <Phone size={16} />
            Call: {SITE.phone}
          </a>
        </div>
      </div>
    </div>
  );
}

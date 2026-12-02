"use client";

import { useState, useEffect } from "react";
import { FaWhatsapp, FaPhone } from "react-icons/fa6";
import { X, MessageSquare, Sparkles } from "lucide-react";
import { SITE } from "@/lib/siteConfig";

export default function FloatingEnquiry() {
  const [showTooltip, setShowTooltip] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);

  // Show a helpful prompt after 3 seconds on first load
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!hasInteracted) {
        setShowTooltip(true);
      }
    }, 3500);

    return () => clearTimeout(timer);
  }, [hasInteracted]);

  const whatsappMessage = encodeURIComponent(
    "Hello Vivexa Institute of Technology! I am interested in course admissions, syllabus and fee details."
  );
  const whatsappUrl = `https://wa.me/919582194338?text=${whatsappMessage}`;

  return (
    <div
      aria-label="Direct Admissions Contact"
      className="fixed bottom-5 right-5 sm:bottom-6 sm:right-6 z-50 flex flex-col items-end gap-2.5 pointer-events-auto select-none"
    >
      {/* Helpful Counseling Bubble (Dismissible) */}
      {showTooltip && (
        <div
          role="dialog"
          aria-label="Admissions Help"
          className="relative bg-white/95 backdrop-blur-md rounded-2xl border border-slate-200 shadow-2xl p-4 max-w-[280px] sm:max-w-xs text-xs text-slate-700 animate-in fade-in slide-in-from-bottom-3 duration-300"
        >
          <button
            onClick={() => {
              setShowTooltip(false);
              setHasInteracted(true);
            }}
            aria-label="Close message"
            className="absolute top-2.5 right-2.5 text-slate-400 hover:text-slate-700 p-1 rounded-full hover:bg-slate-100 transition-colors"
          >
            <X size={14} />
          </button>

          <div className="flex items-center gap-2 mb-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="font-extrabold text-slate-900 text-xs flex items-center gap-1">
              Admissions Desk Online <Sparkles size={12} className="text-amber-500" />
            </span>
          </div>

          <p className="text-[12px] text-slate-600 leading-relaxed mb-3">
            Have questions about fees, demo classes, or batches? Chat directly on WhatsApp or call our team!
          </p>

          <div className="flex gap-2">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                setShowTooltip(false);
                setHasInteracted(true);
              }}
              className="flex-1 py-1.5 px-3 rounded-lg bg-[#25D366] text-white font-bold text-center text-[11px] hover:bg-[#20bd5a] transition-colors flex items-center justify-center gap-1.5 shadow-sm"
            >
              <FaWhatsapp size={13} />
              <span>WhatsApp</span>
            </a>
            <a
              href={`tel:${SITE.phoneTel}`}
              onClick={() => {
                setShowTooltip(false);
                setHasInteracted(true);
              }}
              className="flex-1 py-1.5 px-3 rounded-lg bg-blue-600 text-white font-bold text-center text-[11px] hover:bg-blue-700 transition-colors flex items-center justify-center gap-1.5 shadow-sm"
            >
              <FaPhone size={10} />
              <span>Call Us</span>
            </a>
          </div>
        </div>
      )}

      {/* Floating Action Buttons Container */}
      <div className="flex flex-col sm:flex-row items-end sm:items-center gap-2 sm:gap-2.5">
        {/* Direct Call Button */}
        <a
          href={`tel:${SITE.phoneTel}`}
          onClick={() => setHasInteracted(true)}
          aria-label={`Call Vivexa Institute at ${SITE.phone}`}
          className="group flex items-center gap-2.5 px-4 py-3 sm:px-4 sm:py-3 rounded-full bg-white text-slate-800 border border-slate-200/90 shadow-lg hover:shadow-xl hover:border-blue-500/50 hover:bg-blue-50 transition-all duration-300"
        >
          <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-md group-hover:scale-110 transition-transform">
            <FaPhone size={13} />
          </div>
          <div className="text-left hidden sm:block pr-1">
            <span className="block text-[10px] uppercase font-bold tracking-wider text-slate-400">
              Admission Helpline
            </span>
            <span className="block text-xs font-black text-slate-900 group-hover:text-blue-600 transition-colors">
              {SITE.phone}
            </span>
          </div>
        </a>

        {/* Direct WhatsApp Enquiry Button */}
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => setHasInteracted(true)}
          aria-label="Direct Enquiry on WhatsApp"
          className="group relative flex items-center gap-2.5 px-4 py-3 sm:px-5 sm:py-3 rounded-full bg-[#25D366] hover:bg-[#20bd5a] text-white shadow-lg hover:shadow-emerald-500/30 hover:scale-[1.03] transition-all duration-300"
        >
          {/* Subtle Live Ping Ring */}
          <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-75" />
            <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-emerald-400 border-2 border-white" />
          </span>

          <FaWhatsapp size={22} className="shrink-0 group-hover:rotate-12 transition-transform duration-300" />
          <div className="text-left pr-1">
            <span className="block text-[10px] font-bold tracking-wider text-emerald-100 uppercase sm:hidden">
              Enquire
            </span>
            <span className="hidden sm:block text-[10px] font-bold tracking-wider text-emerald-100 uppercase">
              Direct Enquiry
            </span>
            <span className="block text-xs font-black leading-tight">
              Chat on WhatsApp
            </span>
          </div>
        </a>
      </div>
    </div>
  );
}

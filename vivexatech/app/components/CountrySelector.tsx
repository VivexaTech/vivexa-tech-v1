"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { PublicCountry } from "@/lib/countries";
import { localizeHref, stripCountryPrefix } from "@/lib/navigation";

interface CountrySelectorProps {
  countries: PublicCountry[];
  currentSlug?: string;
  onDark?: boolean;
  align?: "left" | "right";
  className?: string;
}

function setCountryCookie(slug: string) {
  if (typeof document === "undefined") return;
  document.cookie = `vivexa_country=${slug}; path=/; max-age=${
    60 * 60 * 24 * 365
  }; samesite=lax`;
}

export default function CountrySelector({
  countries,
  currentSlug = "in",
  onDark = false,
  align = "right",
  className = "",
}: CountrySelectorProps) {
  const router = useRouter();
  const pathname = usePathname() || "/";
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const activeCountry =
    countries.find(
      (c) =>
        c.slug.toLowerCase() === currentSlug.toLowerCase() ||
        (currentSlug === "" && c.isDefault),
    ) || countries[0];

  useEffect(() => {
    const onClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    if (open) {
      document.addEventListener("mousedown", onClickOutside);
      document.addEventListener("keydown", onEscape);
    }
    return () => {
      document.removeEventListener("mousedown", onClickOutside);
      document.removeEventListener("keydown", onEscape);
    };
  }, [open]);

  const selectCountry = (country: PublicCountry) => {
    setCountryCookie(country.slug);
    setOpen(false);

    // Determine equivalent page in target country
    const knownSlugs = countries.map((c) => c.slug);
    const basePath = stripCountryPrefix(pathname, knownSlugs);
    const targetUrl = localizeHref(basePath, country.slug);

    router.push(targetUrl);
  };

  return (
    <div ref={containerRef} className={`relative inline-block ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={`Select country experience. Current: ${activeCountry?.name}`}
        className={`group flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 ${
          onDark
            ? "border-white/20 bg-white/10 text-white hover:bg-white/20 focus-visible:ring-white"
            : "border-ink/10 bg-background text-ink hover:border-ink/25 hover:bg-white focus-visible:ring-ink"
        }`}
      >
        <span className="text-base" role="img" aria-label={activeCountry?.name}>
          {activeCountry?.flag || "🌐"}
        </span>
        <span className="uppercase tracking-wide font-mono font-medium">
          {activeCountry?.code || activeCountry?.slug}
        </span>
        <svg
          className={`h-3 w-3 transition-transform duration-200 ${
            open ? "rotate-180" : ""
          } ${onDark ? "text-white/70" : "text-muted"}`}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {open ? (
        <div
          role="listbox"
          aria-label="Available country experiences"
          className={`absolute top-full z-[999] mt-2 min-w-[220px] rounded-2xl border border-ink/10 bg-white p-2 shadow-2xl backdrop-blur-xl animate-in fade-in zoom-in-95 duration-150 ${
            align === "right" ? "right-0" : "left-0"
          }`}
        >
          <div className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted">
            Select Country
          </div>
          <div className="space-y-1">
            {countries
              .filter((c) => c.status === "published")
              .map((country) => {
                const isSelected = country.slug === activeCountry?.slug;
                return (
                  <button
                    key={country.slug}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => selectCountry(country)}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-xs transition-colors ${
                      isSelected
                        ? "bg-ink font-semibold text-white"
                        : "text-ink hover:bg-background"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="text-lg" role="img" aria-label={country.name}>
                        {country.flag}
                      </span>
                      <div>
                        <p className="leading-tight">{country.name}</p>
                        <p
                          className={`text-[10px] ${
                            isSelected ? "text-white/70" : "text-muted"
                          }`}
                        >
                          {country.currency.code} ({country.currency.symbol})
                        </p>
                      </div>
                    </div>
                    {isSelected ? (
                      <span className="text-[10px] font-bold text-accent">Active</span>
                    ) : null}
                  </button>
                );
              })}
          </div>
        </div>
      ) : null}
    </div>
  );
}

import Image from "next/image";
import Link from "next/link";
import Reveal from "./Reveal";
import SectionHeading from "./SectionHeading";
import type { PublicCountry } from "@/lib/countries";

interface CountriesWeWorkWithProps {
  countries: PublicCountry[];
  currentSlug?: string;
}

export default function CountriesWeWorkWith({
  countries,
  currentSlug = "in",
}: CountriesWeWorkWithProps) {
  const visibleCountries = countries
    .filter((c) => c.showOnHomepage !== false && c.status === "published")
    .sort((a, b) => a.sortOrder - b.sortOrder);

  if (visibleCountries.length === 0) {
    return null;
  }

  return (
    <section
      id="countries"
      className="scroll-mt-24 bg-background py-16 font-sans sm:py-20 md:py-28"
    >
      <div className="mx-auto max-w-site px-4 md:px-8 lg:px-10">
        <SectionHeading
          eyebrow="Global Reach"
          title="Countries We Work With"
        />

        <div className="surface-card overflow-hidden rounded-3xl p-5 sm:p-8 md:rounded-[2rem] md:p-12 lg:p-16">
          <div className="mb-8 max-w-2xl">
            <h3 className="font-heading text-xl font-semibold text-ink sm:text-2xl md:text-3xl">
              Tailored web design with local timezone alignment &amp; currency support.
            </h3>
            <p className="mt-3 text-base text-muted md:text-lg">
              We partner with founders and businesses across major international tech hubs, offering transparent pricing and rapid turnaround.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {visibleCountries.map((country, index) => {
              const isCurrent =
                country.slug === currentSlug ||
                (currentSlug === "" && country.isDefault);

              return (
                <Reveal key={country.slug} delay={index * 0.06}>
                  <Link
                    href={country.destinationUrl}
                    className={`group relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border transition-all duration-300 hover:-translate-y-1 hover:shadow-lg ${
                      isCurrent
                        ? "border-accent/40 bg-accent/[0.03] ring-1 ring-accent/30"
                        : "border-ink/8 bg-white hover:border-ink/20"
                    }`}
                  >
                    {country.image ? (
                      <div className="relative h-40 w-full overflow-hidden bg-navy-deep">
                        <Image
                          src={country.image}
                          alt={country.name}
                          fill
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                          className="object-cover opacity-85 transition-transform duration-500 ease-out group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
                        <div className="absolute bottom-3 left-4 flex items-center gap-2">
                          <span className="text-2xl drop-shadow" role="img" aria-label={country.name}>
                            {country.flag}
                          </span>
                          <span className="font-heading text-lg font-semibold text-white drop-shadow">
                            {country.name}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-3 border-b border-ink/6 p-5">
                        <span className="text-3xl" role="img" aria-label={country.name}>
                          {country.flag}
                        </span>
                        <div>
                          <h4 className="font-heading text-lg font-semibold text-ink">
                            {country.name}
                          </h4>
                          <span className="text-xs font-medium text-muted">
                            {country.currency.code} ({country.currency.symbol})
                          </span>
                        </div>
                      </div>
                    )}

                    <div className="flex flex-1 flex-col justify-between p-5">
                      <p className="text-sm leading-relaxed text-muted line-clamp-3">
                        {country.shortDescription}
                      </p>

                      <div className="mt-6 flex items-center justify-between border-t border-ink/6 pt-4 text-xs font-semibold">
                        <span className="text-muted">
                          {country.currency.code} · {country.pricing.budgetOptions[0] || "Custom quote"}
                        </span>
                        <span className="inline-flex items-center gap-1 text-ink transition-colors group-hover:text-accent-strong">
                          <span>{isCurrent ? "Active view" : "Explore site"}</span>
                          <svg
                            className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            aria-hidden="true"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M5 12h14M13 6l6 6-6 6"
                            />
                          </svg>
                        </span>
                      </div>
                    </div>
                  </Link>
                </Reveal>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

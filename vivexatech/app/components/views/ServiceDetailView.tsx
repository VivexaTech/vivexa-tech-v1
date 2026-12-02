import PageShell from "../PageShell";
import PageHero from "../PageHero";
import CtaBanner from "../CtaBanner";
import { ButtonLink } from "../Button";
import JsonLd from "../JsonLd";
import type { PublicService } from "@/lib/services";
import { SITE_URL } from "@/lib/site";
import { breadcrumbSchema, organizationRef } from "@/lib/schema";
import type { PublicCountry } from "@/lib/countries";
import { localizeHref } from "@/lib/navigation";

interface ServiceDetailViewProps {
  service: PublicService;
  country: PublicCountry;
  allCountries?: PublicCountry[];
}

export default function ServiceDetailView({
  service,
  country,
  allCountries = [],
}: ServiceDetailViewProps) {
  const isIndia = country.slug === "in" || country.isDefault;

  const paragraphs = service.detailedDescription
    .split(/\n{2,}/)
    .map((item) => item.trim())
    .filter(Boolean);

  const homeHref = isIndia ? "/" : `/${country.slug}`;
  const servicesHref = isIndia ? "/services" : `/${country.slug}/services`;
  const pagePath = isIndia
    ? `/services/${service.slug}`
    : `/${country.slug}/services/${service.slug}`;

  return (
    <PageShell country={country} countries={allCountries}>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Service",
          name: `${service.name} · ${country.name}`,
          serviceType: service.name,
          description: service.shortDescription,
          provider: organizationRef(),
          areaServed: country.name,
          url: `${SITE_URL}${pagePath}`,
        }}
      />
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: homeHref },
          { name: "Services", path: servicesHref },
          { name: service.name, path: pagePath },
        ])}
      />
      <main id="main">
        <PageHero
          eyebrow={service.eyebrow}
          title={service.name}
          description={service.shortDescription}
        />

        <section className="bg-background px-4 py-16 md:px-8 md:py-24 lg:px-10">
          <div className="mx-auto grid max-w-site gap-10 lg:grid-cols-[1.2fr_0.8fr]">
            <div className="surface-card rounded-3xl p-6 md:p-10">
              <h2 className="font-heading text-2xl font-semibold text-ink">
                What this work covers
              </h2>
              <div className="mt-6 space-y-5 text-base leading-relaxed text-muted md:text-lg">
                {paragraphs.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
              <div className="mt-10 flex flex-wrap gap-3">
                <ButtonLink href={localizeHref("/contact", country.slug)}>
                  Start a project
                </ButtonLink>
                <ButtonLink
                  href={localizeHref("/work", country.slug)}
                  variant="outline"
                >
                  Selected work
                </ButtonLink>
              </div>
            </div>

            <aside className="space-y-6">
              <div className="rounded-3xl bg-navy-deep p-6 text-white md:p-10">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
                  What you leave with
                </p>
                <ul className="mt-6 space-y-4">
                  {service.features.map((item) => (
                    <li key={item} className="flex gap-3 text-white/80">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Localized Currency & Delivery Box */}
              <div className="surface-card rounded-3xl p-6 md:p-8">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent-strong">
                  {country.name} Collaboration &amp; Pricing
                </p>
                <div className="mt-3 text-sm text-muted space-y-2">
                  <p>
                    <span className="font-semibold text-ink">Invoicing: </span>
                    {country.currency.name} ({country.currency.code} {country.currency.symbol})
                  </p>
                  <p>
                    <span className="font-semibold text-ink">Timezone Alignment: </span>
                    {country.contactInfo.serviceNote || "Dedicated overlap hours for project reviews."}
                  </p>
                  <p className="text-xs text-muted/80 pt-1">
                    {country.pricing.samplePricingNote || "Milestone-based billing with zero hidden agency surcharges."}
                  </p>
                </div>
              </div>
            </aside>
          </div>
        </section>

        <CtaBanner country={country} />
      </main>
    </PageShell>
  );
}

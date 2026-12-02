import Link from "next/link";
import PageShell from "../PageShell";
import PageHero from "../PageHero";
import Reveal from "../Reveal";
import CtaBanner from "../CtaBanner";
import JsonLd from "../JsonLd";
import { groupServices, type PublicService } from "@/lib/services";
import { SITE_URL } from "@/lib/site";
import { breadcrumbSchema, webPageSchema } from "@/lib/schema";
import type { PublicCountry } from "@/lib/countries";
import { localizeHref } from "@/lib/navigation";

interface ServicesViewProps {
  country: PublicCountry;
  allCountries?: PublicCountry[];
  services: PublicService[];
}

export default function ServicesView({
  country,
  allCountries = [],
  services,
}: ServicesViewProps) {
  const groups = groupServices(services);
  const isIndia = country.slug === "in" || country.isDefault;

  const eyebrow =
    country.pages?.services?.eyebrow ||
    (isIndia ? "Services" : `Services · ${country.name}`);

  const title =
    country.pages?.services?.title ||
    (isIndia
      ? "Everything your brand needs to grow — under one roof."
      : `High-impact web engineering for ${country.name} businesses.`);

  const description =
    country.pages?.services?.description ||
    (isIndia
      ? "Design, development, SEO, and security for startups that need a professional site without a bloated process."
      : `Full-cycle web design, Next.js engineering, technical SEO, and branding for ${country.name} companies with transparent ${country.currency.code} milestone billing.`);

  const pagePath = isIndia ? "/services" : `/${country.slug}/services`;

  return (
    <PageShell country={country} countries={allCountries}>
      <JsonLd
        data={webPageSchema({
          name: `Vivexa Tech services · ${country.name}`,
          description,
          path: pagePath,
          type: "CollectionPage",
        })}
      />
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: isIndia ? "/" : `/${country.slug}` },
          { name: "Services", path: pagePath },
        ])}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: `Vivexa Tech services · ${country.name}`,
          itemListElement: services.map((service, index) => ({
            "@type": "ListItem",
            position: index + 1,
            url: `${SITE_URL}${localizeHref(`/services/${service.slug}`, country.slug)}`,
            name: service.name,
          })),
        }}
      />
      <main id="main">
        <PageHero
          eyebrow={eyebrow}
          title={title}
          description={description}
        />

        <section className="bg-background px-4 py-16 md:px-8 md:py-24 lg:px-10">
          <div className="mx-auto max-w-site space-y-14">
            {/* Currency Transparency Badge */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-navy-deep px-6 py-4 text-white">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <span className="text-accent">Pricing &amp; Billing:</span>
                <span>
                  {country.currency.name} ({country.currency.code} {country.currency.symbol})
                </span>
              </div>
              <p className="text-xs text-white/70">
                {country.pricing.samplePricingNote || "Milestone-based delivery with fixed quotes. No surprise retainers."}
              </p>
            </div>

            {groups.map((group) => (
              <div key={group.group}>
                <p className="mb-5 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">
                  {group.group}
                </p>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {group.items.map((service, index) => {
                    const serviceHref = localizeHref(
                      `/services/${service.slug}`,
                      country.slug,
                    );
                    return (
                      <Reveal key={service.slug} delay={index * 0.04}>
                        <Link
                          href={serviceHref}
                          className="group surface-card flex h-full flex-col rounded-3xl p-6 transition-transform motion-safe:hover:-translate-y-1 md:p-8"
                        >
                          <h2 className="font-heading text-2xl font-semibold text-ink group-hover:text-accent-strong">
                            {service.name}
                          </h2>
                          <p className="mt-3 flex-1 text-muted leading-relaxed">
                            {service.shortDescription}
                          </p>
                          <span className="mt-6 text-sm font-semibold text-ink">
                            Explore →
                          </span>
                        </Link>
                      </Reveal>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>

        <CtaBanner country={country} />
      </main>
    </PageShell>
  );
}

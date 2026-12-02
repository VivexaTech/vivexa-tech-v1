import Image from "next/image";
import PageShell from "../PageShell";
import PageHero from "../PageHero";
import Reveal from "../Reveal";
import ContactForm from "../ContactForm";
import ContactDetails from "../ContactDetails";
import SectionHeading from "../SectionHeading";
import JsonLd from "../JsonLd";
import { breadcrumbSchema, webPageSchema } from "@/lib/schema";
import type { PublicCountry } from "@/lib/countries";

interface ContactViewProps {
  country: PublicCountry;
  allCountries?: PublicCountry[];
}

export default function ContactView({
  country,
  allCountries = [],
}: ContactViewProps) {
  const isIndia = country.slug === "in" || country.isDefault;

  const eyebrow =
    country.pages?.contact?.eyebrow ||
    (isIndia ? "Contact" : `Contact · ${country.name} Client Desk`);

  const title =
    country.pages?.contact?.title ||
    (isIndia
      ? "The right partner at the right moment changes everything."
      : `Let's discuss your next digital milestone in ${country.name}.`);

  const description =
    country.pages?.contact?.description ||
    (isIndia
      ? "Whether you're an emerging startup in Gurugram or an established brand looking to scale, we're here to secure your online presence and accelerate your growth."
      : `Dedicated collaboration for ${country.name} businesses with transparent ${country.currency.code} invoicing, milestone delivery, and daily timezone overlap (${country.contactInfo.serviceNote || "business hours alignment"}).`);

  const directNote =
    country.pages?.contact?.directNote ||
    (isIndia
      ? "Share a little context. We typically reply with a clear next step — not a generic sales sequence."
      : `Direct inquiries routed to our ${country.name} account desk with guaranteed timezone overlap and transparent ${country.currency.code} proposals.`);

  const pagePath = isIndia ? "/contact" : `/${country.slug}/contact`;

  return (
    <PageShell country={country} countries={allCountries}>
      <JsonLd
        data={webPageSchema({
          name: `Contact Vivexa Tech · ${country.name}`,
          description,
          path: pagePath,
          type: "ContactPage",
        })}
      />
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: isIndia ? "/" : `/${country.slug}` },
          { name: "Contact", path: pagePath },
        ])}
      />
      <main id="main">
        <PageHero
          eyebrow={eyebrow}
          title={title}
          description={description}
        />

        <section className="bg-background px-4 py-16 md:px-8 md:py-24 lg:px-10">
          <div className="mx-auto max-w-site">
            <SectionHeading
              eyebrow="Start a conversation"
              title="Tell us about your next stage."
            />
            <Reveal className="surface-card overflow-hidden rounded-3xl p-5 sm:p-8 md:rounded-[2rem] md:p-14">
              <div className="grid grid-cols-1 gap-10 xl:grid-cols-12 xl:gap-16">
                <div className="flex flex-col justify-between xl:col-span-4">
                  <div>
                    <p className="text-base leading-relaxed text-muted md:text-lg">
                      {directNote}
                    </p>
                    <div className="mt-8">
                      <ContactDetails
                        contactInfo={country.contactInfo}
                        countryName={country.name}
                      />
                    </div>
                  </div>
                  <div className="mt-10 xl:mt-0">
                    <span className="mb-6 block text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">
                      Recognized By
                    </span>
                    <div className="flex items-center gap-4">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full border border-ink/8 bg-background">
                        <Image
                          src="https://cdn.prod.website-files.com/673786754d248974527e65b5/673b2cac4321a68d21e1191d_Icon.avif"
                          alt="Clutch"
                          width={24}
                          height={24}
                        />
                      </div>
                      <div className="flex h-12 w-12 items-center justify-center rounded-full border border-ink/8 bg-background">
                        <Image
                          src="https://cdn.prod.website-files.com/673786754d248974527e65b5/673b2cac72f42c05552f3d00_Icon-1.avif"
                          alt="DesignRush"
                          width={24}
                          height={24}
                        />
                      </div>
                    </div>
                  </div>
                </div>
                <div className="xl:col-span-8">
                  <ContactForm
                    countrySlug={country.slug}
                    countryName={country.name}
                    budgetOptions={country.pricing.budgetOptions}
                  />
                </div>
              </div>
            </Reveal>
          </div>
        </section>
      </main>
    </PageShell>
  );
}

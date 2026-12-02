import PageShell from "../PageShell";
import PageHero from "../PageHero";
import FaqAccordion from "../FaqAccordion";
import CtaBanner from "../CtaBanner";
import Reveal from "../Reveal";
import { faqs } from "../../data/home";
import JsonLd from "../JsonLd";
import { breadcrumbSchema, webPageSchema } from "@/lib/schema";
import type { PublicCountry } from "@/lib/countries";

interface FaqViewProps {
  country: PublicCountry;
  allCountries?: PublicCountry[];
}

export default function FaqView({
  country,
  allCountries = [],
}: FaqViewProps) {
  const isIndia = country.slug === "in" || country.isDefault;

  const eyebrow =
    country.pages?.faq?.eyebrow ||
    (isIndia ? "FAQ" : `FAQ · ${country.name}`);

  const title =
    country.pages?.faq?.title ||
    (isIndia
      ? "Frequently asked questions."
      : `Frequently asked questions for ${country.name} founders.`);

  const description =
    country.pages?.faq?.description ||
    (isIndia
      ? "Straight answers about how we work, what things cost, and how long a launch actually takes."
      : `Straight answers about working with our team, ${country.currency.code} milestone invoicing, and how we coordinate with ${country.name} business hours.`);

  const pagePath = isIndia ? "/faq" : `/${country.slug}/faq`;

  return (
    <PageShell country={country} countries={allCountries}>
      <JsonLd
        data={webPageSchema({
          name: `Vivexa Tech FAQ · ${country.name}`,
          description,
          path: pagePath,
        })}
      />
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: isIndia ? "/" : `/${country.slug}` },
          { name: "FAQ", path: pagePath },
        ])}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faqs.map((item) => ({
            "@type": "Question",
            name: item.question,
            acceptedAnswer: { "@type": "Answer", text: item.answer },
          })),
        }}
      />
      <main id="main">
        <PageHero
          eyebrow={eyebrow}
          title={title}
          description={description}
        />

        <section className="bg-white px-4 py-16 md:px-8 md:py-24 lg:px-10">
          <div className="mx-auto grid max-w-site gap-10 lg:grid-cols-12">
            <Reveal className="lg:col-span-4">
              <div className="lg:sticky lg:top-32 space-y-6">
                <h2 className="font-heading text-3xl font-semibold tracking-tight text-ink md:text-4xl">
                  Still deciding if we are the right studio?
                </h2>
                {!isIndia ? (
                  <div className="surface-card rounded-2xl p-5 text-sm text-muted space-y-2 border border-ink/8">
                    <p className="font-semibold text-ink">
                      {country.name} Operations Note:
                    </p>
                    <p>
                      All contracts, proposals, and invoices are executed in{" "}
                      <span className="font-semibold text-ink">
                        {country.currency.code} ({country.currency.symbol})
                      </span>
                      .
                    </p>
                    <p>
                      Timezone alignment:{" "}
                      {country.contactInfo.serviceNote || "Dedicated overlap hours for communication and sprint demos."}
                    </p>
                  </div>
                ) : null}
              </div>
            </Reveal>
            <Reveal className="lg:col-span-8" delay={0.06}>
              <FaqAccordion faqs={faqs} />
            </Reveal>
          </div>
        </section>

        <CtaBanner
          title="Have a question that isn't here?"
          country={country}
        />
      </main>
    </PageShell>
  );
}

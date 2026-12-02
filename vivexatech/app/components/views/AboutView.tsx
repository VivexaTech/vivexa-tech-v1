import Link from "next/link";
import PageShell from "../PageShell";
import PageHero from "../PageHero";
import Reveal from "../Reveal";
import CtaBanner from "../CtaBanner";
import { ButtonLink } from "../Button";
import SectionHeading from "../SectionHeading";
import JsonLd from "../JsonLd";
import { breadcrumbSchema, webPageSchema } from "@/lib/schema";
import type { PublicCountry } from "@/lib/countries";
import { localizeHref } from "@/lib/navigation";

const values = [
  {
    title: "Clarity over theatrics",
    text: "A website should make your value obvious. We design for hierarchy, not decoration.",
  },
  {
    title: "Premium, without the premium tax",
    text: "Startups deserve a site that looks established. We keep the work sharp and the pricing honest.",
  },
  {
    title: "Built to be found",
    text: "SEO, speed, and structure are part of the first build — not a later apology.",
  },
  {
    title: "Security as a default",
    text: "We treat the site as a public storefront: safer for visitors, tidier for the people who own it.",
  },
];

interface AboutViewProps {
  country: PublicCountry;
  allCountries?: PublicCountry[];
}

export default function AboutView({
  country,
  allCountries = [],
}: AboutViewProps) {
  const isIndia = country.slug === "in" || country.isDefault;

  const eyebrow =
    country.pages?.about?.eyebrow ||
    (isIndia ? "About us" : `About Vivexa Tech · ${country.name}`);

  const title =
    country.pages?.about?.title ||
    (isIndia
      ? "You know your value. We help the market see it."
      : `Bespoke web design and engineering for ${country.name} businesses.`);

  const description =
    country.pages?.about?.description ||
    (isIndia
      ? "We are Gurugram-based web designers dedicated to helping new businesses launch their online journey with sites that look considered, load quickly, and can actually be found."
      : `Partnering with ambitious founders and companies across ${country.name}. Combining modern Next.js engineering, transparent ${country.currency.code} invoicing, and dedicated timezone overlap (${country.contactInfo.serviceNote || "daily business alignment"}).`);

  const storyHeading =
    country.pages?.about?.storyHeading ||
    (isIndia
      ? "A studio for companies still introducing themselves."
      : `Partnering with ${country.name} businesses closing the perception gap.`);

  const pagePath = isIndia ? "/about" : `/${country.slug}/about`;

  return (
    <PageShell country={country} countries={allCountries}>
      <JsonLd
        data={webPageSchema({
          name: `About Vivexa Tech · ${country.name}`,
          description,
          path: pagePath,
          type: "AboutPage",
        })}
      />
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: isIndia ? "/" : `/${country.slug}` },
          { name: "About", path: pagePath },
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
            <Reveal className="surface-card grid gap-10 overflow-hidden rounded-3xl p-6 sm:p-10 md:grid-cols-2 md:rounded-[2rem] md:p-14 lg:gap-16">
              <div>
                <h2 className="font-heading text-2xl font-semibold tracking-tight text-ink md:text-3xl">
                  {storyHeading}
                </h2>
              </div>
              <div className="space-y-5 text-base leading-relaxed text-muted md:text-lg">
                {isIndia ? (
                  <>
                    <p>
                      We believe every business, no matter how small, deserves a
                      powerful online presence. We don&apos;t just build websites;
                      we craft digital experiences that translate your vision into
                      reality.
                    </p>
                    <p>
                      Typical landing pages and portfolios take about one to two
                      weeks. Larger work with custom functionality, SEO, and
                      security configuration can take three to six. We will tell you
                      which one you are actually buying.
                    </p>
                  </>
                ) : (
                  <>
                    <p>
                      We believe every ambitious company deserves a digital presence
                      that punches above its weight. Collaborating with founders across{" "}
                      <span className="font-semibold text-ink">{country.name}</span>,
                      we craft high-performing digital storefronts that command immediate trust.
                    </p>
                    <p>
                      Typical landing pages launch in one to two weeks. Comprehensive
                      commercial builds with custom Next.js features, technical SEO, and
                      transparent {country.currency.code} milestone billing take three to six.
                      Direct communication via your preferred channels with guaranteed timezone overlap.
                    </p>
                  </>
                )}
                <div className="flex flex-wrap gap-3 pt-2">
                  <ButtonLink href={localizeHref("/team", country.slug)}>
                    Meet the team
                  </ButtonLink>
                  <ButtonLink href={localizeHref("/work", country.slug)} variant="outline">
                    Selected work
                  </ButtonLink>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        <section className="bg-background px-4 pb-16 md:px-8 md:pb-24 lg:px-10">
          <div className="mx-auto max-w-site">
            <SectionHeading
              eyebrow="How we work"
              title="Four principles we will not trade for a faster mock-up."
            />
            <div className="grid gap-4 sm:grid-cols-2">
              {values.map((value, index) => (
                <Reveal key={value.title} delay={index * 0.05}>
                  <article className="surface-card h-full rounded-3xl p-6 md:p-8">
                    <p className="font-mono text-sm text-muted">
                      {String(index + 1).padStart(2, "0")}
                    </p>
                    <h3 className="mt-4 font-heading text-xl font-semibold text-ink">
                      {value.title}
                    </h3>
                    <p className="mt-3 text-muted leading-relaxed">{value.text}</p>
                  </article>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-white px-4 py-16 md:px-8 md:py-24 lg:px-10">
          <div className="mx-auto flex max-w-site flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <p className="max-w-xl text-lg text-muted">
              Want the people behind the work? See who is currently active at
              Vivexa Tech, or browse open roles.
            </p>
            <div className="flex flex-wrap gap-5">
              <Link
                href={localizeHref("/team", country.slug)}
                className="font-semibold text-ink underline-offset-4 hover:underline"
              >
                Our team →
              </Link>
              <Link
                href={localizeHref("/careers", country.slug)}
                className="font-semibold text-ink underline-offset-4 hover:underline"
              >
                Careers →
              </Link>
            </div>
          </div>
        </section>

        <CtaBanner country={country} />
      </main>
    </PageShell>
  );
}

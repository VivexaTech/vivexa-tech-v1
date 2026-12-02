import Link from "next/link";
import PageShell from "../PageShell";
import PageHero from "../PageHero";
import CareerApplyForm from "../CareerApplyForm";
import { ButtonLink } from "../Button";
import { formatDeadline, type PublicCareer } from "@/lib/careers";
import { formatINR } from "@/lib/money";
import type { PublicCountry } from "@/lib/countries";
import { localizeHref } from "@/lib/navigation";

interface CareerApplyViewProps {
  opportunity: PublicCareer;
  country: PublicCountry;
  allCountries: PublicCountry[];
}

export default function CareerApplyView({
  opportunity,
  country,
  allCountries,
}: CareerApplyViewProps) {
  const navHref = (path: string) => localizeHref(path, country.slug);

  return (
    <PageShell country={country} countries={allCountries}>
      <main id="main">
        <PageHero
          eyebrow={opportunity.type}
          title={`Apply for ${opportunity.title}.`}
          description={`${opportunity.department} · ${opportunity.location} · ${opportunity.workType}`}
        />
        <section className="bg-background px-4 py-16 md:px-8 md:py-24 lg:px-10">
          <div className="mx-auto grid max-w-site gap-10 lg:grid-cols-[0.9fr_1.1fr]">
            <aside className="surface-card h-fit rounded-3xl p-6 md:p-8">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent-strong">
                {opportunity.type}
              </p>
              <h2 className="mt-3 font-heading text-2xl font-semibold text-ink">
                {opportunity.title}
              </h2>
              <p className="mt-3 leading-relaxed text-muted">
                {opportunity.shortDescription}
              </p>
              <ul className="mt-6 space-y-2 text-sm text-muted">
                <li>{opportunity.department}</li>
                <li>
                  {opportunity.location} · {opportunity.workType}
                </li>
                {opportunity.employmentType ? (
                  <li>{opportunity.employmentType}</li>
                ) : null}
                {opportunity.duration ? (
                  <li>Duration · {opportunity.duration}</li>
                ) : null}
                {opportunity.stipend ? (
                  <li>Stipend · {formatINR(opportunity.stipend)}</li>
                ) : null}
                {opportunity.deadline ? (
                  <li>
                    Deadline · {formatDeadline(opportunity.deadline)}
                    {opportunity.keepOpen ? " · still open" : ""}
                  </li>
                ) : null}
              </ul>
              <Link
                href={navHref("/careers")}
                className="mt-8 inline-block text-sm font-semibold text-ink underline-offset-4 hover:underline"
              >
                Back to careers
              </Link>
            </aside>
            <div className="surface-card rounded-3xl p-6 md:p-10">
              <CareerApplyForm opportunity={opportunity} />
            </div>
          </div>
        </section>
        <div className="px-4 pb-16 md:px-8 lg:px-10">
          <div className="mx-auto max-w-site">
            <ButtonLink href={navHref("/careers")} variant="outline">
              View all openings
            </ButtonLink>
          </div>
        </div>
      </main>
    </PageShell>
  );
}

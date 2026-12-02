import Image from "next/image";
import PageShell from "../PageShell";
import PageHero from "../PageHero";
import CtaBanner from "../CtaBanner";
import { ButtonAnchor, ButtonLink } from "../Button";
import JsonLd from "../JsonLd";
import { projectVisitUrl, type WorkProject } from "@/lib/projects";
import type { PublicCountry } from "@/lib/countries";
import { SITE_URL } from "@/lib/site";
import { breadcrumbSchema, organizationRef } from "@/lib/schema";
import { localizeHref } from "@/lib/navigation";

interface ProjectDetailViewProps {
  project: WorkProject;
  country: PublicCountry;
  allCountries: PublicCountry[];
}

export default function ProjectDetailView({
  project,
  country,
  allCountries,
}: ProjectDetailViewProps) {
  const visitUrl = projectVisitUrl(project.websiteUrl);
  const isIndia = country.slug === "in";
  const canonicalPath = isIndia
    ? `/projects/web-design/${project.slug}`
    : `/${country.slug}/projects/web-design/${project.slug}`;

  const navHref = (path: string) => localizeHref(path, country.slug);

  return (
    <PageShell country={country} countries={allCountries}>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CreativeWork",
          name: project.title,
          description: project.description,
          url: `${SITE_URL}${canonicalPath}`,
          image: project.image || undefined,
          creator: organizationRef(),
        }}
      />
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: navHref("/") },
          { name: "Work", path: navHref("/work") },
          { name: project.title, path: canonicalPath },
        ])}
      />
      <main id="main">
        <PageHero
          eyebrow={project.category}
          title={project.title}
          description={project.description}
        />

        <section className="bg-background px-4 py-16 md:px-8 md:py-24 lg:px-10">
          <div className="mx-auto max-w-site space-y-10">
            <div className="overflow-hidden rounded-3xl bg-navy p-2.5 md:rounded-[2rem] md:p-3">
              <div className="relative aspect-video overflow-hidden rounded-2xl">
                {project.image ? (
                  <Image
                    src={project.image}
                    alt={project.alt}
                    fill
                    priority
                    sizes="100vw"
                    className="object-cover"
                  />
                ) : (
                  <div className="absolute inset-0 bg-navy-deep" />
                )}
              </div>
            </div>

            <div className="grid gap-6 rounded-3xl bg-white p-6 sm:grid-cols-3 md:p-10">
              {project.stats.map((stat) => (
                <div key={stat.label}>
                  <p className="font-heading text-2xl font-semibold text-ink md:text-3xl">
                    {stat.value}
                  </p>
                  <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-muted">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap justify-center gap-3">
              {visitUrl ? (
                <ButtonAnchor
                  href={visitUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Visit project
                </ButtonAnchor>
              ) : null}
              <ButtonLink href={navHref("/work")} variant="outline">
                All projects
              </ButtonLink>
              <ButtonLink href={navHref("/services")} variant="outline">
                Services
              </ButtonLink>
            </div>
          </div>
        </section>

        <CtaBanner
          country={country}
          countrySlug={country.slug}
          title="Want a site that reads this clearly?"
        />
      </main>
    </PageShell>
  );
}

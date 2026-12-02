import Image from "next/image";
import Link from "next/link";
import PageShell from "../PageShell";
import PageHero from "../PageHero";
import Reveal from "../Reveal";
import CtaBanner from "../CtaBanner";
import { ButtonAnchor, ButtonLink } from "../Button";
import { projectVisitUrl, type ProjectKind, type WorkProject } from "@/lib/projects";
import { SITE_URL } from "@/lib/site";
import { breadcrumbSchema, webPageSchema } from "@/lib/schema";
import JsonLd from "../JsonLd";
import type { PublicCountry } from "@/lib/countries";
import { localizeHref } from "@/lib/navigation";

const filters: { id: string; label: string; kind?: ProjectKind }[] = [
  { id: "all", label: "All work" },
  { id: "webdesign", label: "Web Design", kind: "webdesign" },
  { id: "uiux", label: "UX/UI Design", kind: "uiux" },
];

interface WorkViewProps {
  country: PublicCountry;
  allCountries?: PublicCountry[];
  projects: WorkProject[];
  currentType?: string;
}

export default function WorkView({
  country,
  allCountries = [],
  projects,
  currentType,
}: WorkViewProps) {
  const isIndia = country.slug === "in" || country.isDefault;
  const active = filters.find((filter) => filter.id === currentType) ?? filters[0];
  const visible = active.kind
    ? projects.filter((project) => project.kinds.includes(active.kind!))
    : projects;

  const pagePath = isIndia ? "/work" : `/${country.slug}/work`;

  return (
    <PageShell country={country} countries={allCountries}>
      <JsonLd
        data={webPageSchema({
          name: `Vivexa Tech work · ${country.name}`,
          description:
            "Selected website design and UX/UI work from Vivexa Tech for startups and new businesses.",
          path: pagePath,
          type: "CollectionPage",
        })}
      />
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: isIndia ? "/" : `/${country.slug}` },
          { name: "Work", path: pagePath },
        ])}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: `Selected Vivexa Tech work · ${country.name}`,
          itemListElement: visible.map((project, index) => ({
            "@type": "ListItem",
            position: index + 1,
            url: `${SITE_URL}${localizeHref(project.href, country.slug)}`,
            name: project.title,
          })),
        }}
      />
      <main id="main">
        <PageHero
          eyebrow={isIndia ? "Selected work" : `Selected work · ${country.name}`}
          title="Companies that closed the perception gap."
          description="A look at the websites and interfaces we have shaped — and the numbers they now lead with."
        />

        <section className="bg-background px-4 py-12 md:px-8 md:py-16 lg:px-10">
          <div className="mx-auto max-w-site">
            <div className="mb-10 flex flex-wrap gap-2">
              {filters.map((filter) => {
                const basePath = filter.kind ? `/work?type=${filter.id}` : "/work";
                const href = localizeHref(basePath, country.slug);
                const isActive = active.id === filter.id;
                return (
                  <Link
                    key={filter.id}
                    href={href}
                    className={`rounded-full border px-5 py-2.5 text-sm font-semibold transition-colors ${
                      isActive
                        ? "border-ink bg-ink text-white"
                        : "border-ink/10 text-muted hover:border-ink/25 hover:text-ink"
                    }`}
                  >
                    {filter.label}
                  </Link>
                );
              })}
            </div>

            {visible.length === 0 ? (
              <p className="rounded-3xl bg-white px-6 py-12 text-center text-muted">
                No projects in this category yet.
              </p>
            ) : (
              <div className="grid gap-6 md:grid-cols-2">
                {visible.map((project, index) => {
                  const visitUrl = projectVisitUrl(project.websiteUrl);
                  const projectHref = localizeHref(project.href, country.slug);
                  return (
                    <Reveal key={project.slug} delay={index * 0.05}>
                      <article className="surface-card flex h-full flex-col overflow-hidden rounded-3xl">
                        <Link href={projectHref} className="group block">
                          <div className="relative aspect-video overflow-hidden bg-navy">
                            {project.image ? (
                              <Image
                                src={project.image}
                                alt={project.alt}
                                fill
                                sizes="(max-width: 768px) 100vw, 50vw"
                                className="object-cover motion-safe:group-hover:scale-105 transition-transform duration-700"
                              />
                            ) : null}
                          </div>
                        </Link>
                        <div className="flex flex-1 flex-col p-6 md:p-8">
                          <Link href={projectHref} className="group block">
                            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent-strong">
                              {project.category}
                            </p>
                            <h2 className="mt-3 font-heading text-2xl font-semibold text-ink">
                              {project.title}
                            </h2>
                            <p className="mt-3 line-clamp-3 text-muted leading-relaxed">
                              {project.description}
                            </p>
                          </Link>
                          {visitUrl ? (
                            <ButtonAnchor
                              href={visitUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-6 w-fit"
                            >
                              Visit project
                            </ButtonAnchor>
                          ) : null}
                        </div>
                      </article>
                    </Reveal>
                  );
                })}
              </div>
            )}

            <div className="mt-12 flex justify-center">
              <ButtonLink href={localizeHref("/contact", country.slug)} variant="outline">
                Start a project
              </ButtonLink>
            </div>
          </div>
        </section>

        <CtaBanner country={country} />
      </main>
    </PageShell>
  );
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProjectDetailView from "../../../components/views/ProjectDetailView";
import { fallbackProjects, getWorkProject } from "@/lib/projects";
import {
  fallbackCountries,
  getPublicCountries,
  getPublicCountryBySlug,
} from "@/lib/countries";
import { pageMetadata } from "@/lib/seo";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export const revalidate = 300;

type Props = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return fallbackProjects.map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const [project, allCountries] = await Promise.all([
    getWorkProject(slug),
    getPublicCountries(),
  ]);

  if (!project) return { title: "Project", robots: { index: false } };

  const languages: Record<string, string> = {
    "en-IN": `${SITE_URL}/projects/web-design/${project.slug}`,
    "x-default": `${SITE_URL}/projects/web-design/${project.slug}`,
  };

  for (const c of allCountries) {
    if (c.slug !== "in" && c.status === "published") {
      languages[`en-${c.code.toUpperCase()}`] = `${SITE_URL}/${c.slug}/projects/web-design/${project.slug}`;
    }
  }

  return pageMetadata({
    title: `${project.title} · Case Study | ${SITE_NAME}`,
    description: project.description,
    path: `/projects/web-design/${project.slug}`,
    image: project.image || undefined,
    imageAlt: project.alt,
    languages,
    locale: "en_IN",
  });
}

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const [project, indiaCountry, allCountries] = await Promise.all([
    getWorkProject(slug),
    getPublicCountryBySlug("in"),
    getPublicCountries(),
  ]);

  if (!project) notFound();

  const country =
    indiaCountry ?? fallbackCountries.find((c) => c.slug === "in")!;

  return (
    <ProjectDetailView
      project={project}
      country={country}
      allCountries={allCountries}
    />
  );
}

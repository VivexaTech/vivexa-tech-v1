import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import ProjectDetailView from "../../../../components/views/ProjectDetailView";
import { fallbackProjects, getWorkProject } from "@/lib/projects";
import {
  getPublicCountries,
  getPublicCountryBySlug,
} from "@/lib/countries";
import { pageMetadata } from "@/lib/seo";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export const revalidate = 300;

interface PageProps {
  params: Promise<{ country: string; slug: string }>;
}

export async function generateStaticParams() {
  const countries = await getPublicCountries();
  const publishedCountries = countries.filter(
    (c) => c.slug !== "in" && c.status === "published",
  );

  const params: { country: string; slug: string }[] = [];
  for (const c of publishedCountries) {
    for (const project of fallbackProjects) {
      params.push({ country: c.slug, slug: project.slug });
    }
  }
  return params;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { country: rawCountry, slug } = await params;
  const countrySlug = rawCountry?.toLowerCase()?.trim();
  if (countrySlug === "in") return {};

  const [project, country, allCountries] = await Promise.all([
    getWorkProject(slug),
    getPublicCountryBySlug(countrySlug),
    getPublicCountries(),
  ]);

  if (!project || !country || country.status !== "published") {
    return { title: "Project", robots: { index: false } };
  }

  const languages: Record<string, string> = {
    "en-IN": `${SITE_URL}/projects/web-design/${project.slug}`,
    "x-default": `${SITE_URL}/projects/web-design/${project.slug}`,
  };

  for (const c of allCountries) {
    if (c.status === "published") {
      const url =
        c.slug === "in"
          ? `${SITE_URL}/projects/web-design/${project.slug}`
          : `${SITE_URL}/${c.slug}/projects/web-design/${project.slug}`;
      languages[`en-${c.code.toUpperCase()}`] = url;
    }
  }

  return pageMetadata({
    title: `${project.title} · Case Study (${country.name}) | ${SITE_NAME}`,
    description: `${project.description} Delivered by Vivexa Tech for businesses in ${country.name} and worldwide.`,
    path: `/${country.slug}/projects/web-design/${project.slug}`,
    image: project.image || undefined,
    imageAlt: project.alt,
    languages,
    locale: `en_${country.code.toUpperCase()}`,
  });
}

export default async function CountryProjectPage({ params }: PageProps) {
  const { country: rawCountry, slug } = await params;
  const countrySlug = rawCountry?.toLowerCase()?.trim();

  if (countrySlug === "in") {
    redirect(`/projects/web-design/${slug}`);
  }

  const [project, country, allCountries] = await Promise.all([
    getWorkProject(slug),
    getPublicCountryBySlug(countrySlug),
    getPublicCountries(),
  ]);

  if (!project || !country || country.status !== "published") {
    notFound();
  }

  return (
    <ProjectDetailView
      project={project}
      country={country}
      allCountries={allCountries}
    />
  );
}

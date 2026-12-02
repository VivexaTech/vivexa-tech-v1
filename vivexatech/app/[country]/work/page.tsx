import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import WorkView from "../../components/views/WorkView";
import { getWorkProjects } from "@/lib/projects";
import {
  getPublicCountries,
  getPublicCountryBySlug,
} from "@/lib/countries";
import { pageMetadata } from "@/lib/seo";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export const revalidate = 300;

interface PageProps {
  params: Promise<{ country: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateStaticParams() {
  const countries = await getPublicCountries();
  return countries
    .filter((c) => c.slug !== "in" && c.status === "published")
    .map((c) => ({ country: c.slug }));
}

export async function generateMetadata({
  params,
  searchParams,
}: PageProps): Promise<Metadata> {
  const [{ country: rawSlug }, sParams] = await Promise.all([
    params,
    searchParams,
  ]);
  const slug = rawSlug?.toLowerCase()?.trim();

  if (slug === "in") return {};

  const [country, allCountries] = await Promise.all([
    getPublicCountryBySlug(slug),
    getPublicCountries(),
  ]);

  if (!country || country.status !== "published") return {};

  const type = typeof sParams.type === "string" ? sParams.type : undefined;
  const languages: Record<string, string> = {
    "en-IN": `${SITE_URL}/work`,
    "x-default": `${SITE_URL}/work`,
  };

  for (const c of allCountries) {
    if (c.status === "published") {
      const url = c.slug === "in" ? `${SITE_URL}/work` : `${SITE_URL}/${c.slug}/work`;
      languages[`en-${c.code.toUpperCase()}`] = url;
    }
  }

  return pageMetadata({
    title: `Selected Work for ${country.name} Startups | ${SITE_NAME}`,
    description: `Browse real websites and UI/UX design shipped by Vivexa Tech for growing companies and ${country.name} partners.`,
    path: `/${country.slug}/work`,
    index: !type,
    languages,
    locale: `en_${country.code.toUpperCase()}`,
  });
}

export default async function CountryWorkPage({
  params,
  searchParams,
}: PageProps) {
  const [{ country: rawSlug }, sParams] = await Promise.all([
    params,
    searchParams,
  ]);
  const slug = rawSlug?.toLowerCase()?.trim();

  if (slug === "in") {
    redirect("/work");
  }

  const [projects, country, allCountries] = await Promise.all([
    getWorkProjects(),
    getPublicCountryBySlug(slug),
    getPublicCountries(),
  ]);

  if (!country || country.status !== "published") {
    notFound();
  }

  const currentType = typeof sParams.type === "string" ? sParams.type : undefined;

  return (
    <WorkView
      country={country}
      allCountries={allCountries}
      projects={projects}
      currentType={currentType}
    />
  );
}

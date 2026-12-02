import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import TeamView from "@/app/components/views/TeamView";
import { getPublicTeam } from "@/lib/employees";
import {
  getPublicCountries,
  getPublicCountryBySlug,
} from "@/lib/countries";
import { pageMetadata } from "@/lib/seo";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export const revalidate = 300;

interface PageProps {
  params: Promise<{ country: string }>;
}

export async function generateStaticParams() {
  const countries = await getPublicCountries();
  return countries
    .filter((c) => c.slug !== "in" && c.status === "published")
    .map((c) => ({ country: c.slug }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { country: rawSlug } = await params;
  const slug = rawSlug?.toLowerCase()?.trim();
  if (slug === "in") return {};

  const [country, allCountries] = await Promise.all([
    getPublicCountryBySlug(slug),
    getPublicCountries(),
  ]);

  if (!country || country.status !== "published") return {};

  const languages: Record<string, string> = {
    "en-IN": `${SITE_URL}/team`,
    "x-default": `${SITE_URL}/team`,
  };

  for (const c of allCountries) {
    if (c.status === "published") {
      const url = c.slug === "in" ? `${SITE_URL}/team` : `${SITE_URL}/${c.slug}/team`;
      languages[`en-${c.code.toUpperCase()}`] = url;
    }
  }

  return pageMetadata({
    title: `Our Team · ${country.name} Client Delivery | ${SITE_NAME}`,
    description: `Meet the team at Vivexa Tech delivering modern websites, custom software, and digital solutions for clients in ${country.name}.`,
    path: `/${country.slug}/team`,
    absoluteTitle: true,
    languages,
    locale: `en_${country.code.toUpperCase()}`,
  });
}

export default async function CountryTeamPage({ params }: PageProps) {
  const { country: rawSlug } = await params;
  const slug = rawSlug?.toLowerCase()?.trim();

  if (slug === "in") {
    redirect("/team");
  }

  const [team, country, allCountries] = await Promise.all([
    getPublicTeam(),
    getPublicCountryBySlug(slug),
    getPublicCountries(),
  ]);

  if (!country || country.status !== "published") {
    notFound();
  }

  return <TeamView team={team} country={country} allCountries={allCountries} />;
}

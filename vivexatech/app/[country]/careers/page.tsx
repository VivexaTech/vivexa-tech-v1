import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import CareersView from "@/app/components/views/CareersView";
import { getPublicCareersResult } from "@/lib/careers";
import {
  getPublicCountries,
  getPublicCountryBySlug,
} from "@/lib/countries";
import { pageMetadata } from "@/lib/seo";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ country: string }>;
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
    "en-IN": `${SITE_URL}/careers`,
    "x-default": `${SITE_URL}/careers`,
  };

  for (const c of allCountries) {
    if (c.status === "published") {
      const url = c.slug === "in" ? `${SITE_URL}/careers` : `${SITE_URL}/${c.slug}/careers`;
      languages[`en-${c.code.toUpperCase()}`] = url;
    }
  }

  return pageMetadata({
    title: `Careers · Global Opportunities (${country.name}) | ${SITE_NAME}`,
    description: `Explore careers, remote opportunities, and internships with Vivexa Tech serving clients in ${country.name} and worldwide.`,
    path: `/${country.slug}/careers`,
    absoluteTitle: true,
    languages,
    locale: `en_${country.code.toUpperCase()}`,
  });
}

export default async function CountryCareersPage({ params }: PageProps) {
  const { country: rawSlug } = await params;
  const slug = rawSlug?.toLowerCase()?.trim();

  if (slug === "in") {
    redirect("/careers");
  }

  const [{ careers, error }, country, allCountries] = await Promise.all([
    getPublicCareersResult(),
    getPublicCountryBySlug(slug),
    getPublicCountries(),
  ]);

  if (!country || country.status !== "published") {
    notFound();
  }

  return (
    <CareersView
      careers={careers}
      error={error}
      country={country}
      allCountries={allCountries}
    />
  );
}

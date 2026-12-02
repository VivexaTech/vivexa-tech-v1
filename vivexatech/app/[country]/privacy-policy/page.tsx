import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import PrivacyView from "@/app/components/views/PrivacyView";
import {
  getPublicCountries,
  getPublicCountryBySlug,
} from "@/lib/countries";
import { pageMetadata } from "@/lib/seo";
import { SITE_NAME, SITE_URL } from "@/lib/site";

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
    "en-IN": `${SITE_URL}/privacy-policy`,
    "x-default": `${SITE_URL}/privacy-policy`,
  };

  for (const c of allCountries) {
    if (c.status === "published") {
      const url =
        c.slug === "in"
          ? `${SITE_URL}/privacy-policy`
          : `${SITE_URL}/${c.slug}/privacy-policy`;
      languages[`en-${c.code.toUpperCase()}`] = url;
    }
  }

  return pageMetadata({
    title: `Privacy Policy (${country.name}) | ${SITE_NAME}`,
    description: `How Vivexa Tech collects and uses information from visitors in ${country.name} and across our global website.`,
    path: `/${country.slug}/privacy-policy`,
    absoluteTitle: true,
    languages,
    locale: `en_${country.code.toUpperCase()}`,
  });
}

export default async function CountryPrivacyPage({ params }: PageProps) {
  const { country: rawSlug } = await params;
  const slug = rawSlug?.toLowerCase()?.trim();

  if (slug === "in") {
    redirect("/privacy-policy");
  }

  const [country, allCountries] = await Promise.all([
    getPublicCountryBySlug(slug),
    getPublicCountries(),
  ]);

  if (!country || country.status !== "published") {
    notFound();
  }

  return <PrivacyView country={country} allCountries={allCountries} />;
}

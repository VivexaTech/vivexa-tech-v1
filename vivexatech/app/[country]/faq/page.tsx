import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import FaqView from "../../components/views/FaqView";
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
    "en-IN": `${SITE_URL}/faq`,
    "x-default": `${SITE_URL}/faq`,
  };

  for (const c of allCountries) {
    if (c.status === "published") {
      const url = c.slug === "in" ? `${SITE_URL}/faq` : `${SITE_URL}/${c.slug}/faq`;
      languages[`en-${c.code.toUpperCase()}`] = url;
    }
  }

  const title =
    country.pages?.faq?.title ||
    `FAQ for ${country.name} Clients | ${SITE_NAME}`;
  const description =
    country.pages?.faq?.description ||
    `Frequently asked questions about web design, ${country.currency.code} invoicing, and timezone coordination for ${country.name} clients.`;

  return pageMetadata({
    title,
    description,
    path: `/${country.slug}/faq`,
    absoluteTitle: true,
    languages,
    locale: `en_${country.code.toUpperCase()}`,
  });
}

export default async function CountryFaqPage({ params }: PageProps) {
  const { country: rawSlug } = await params;
  const slug = rawSlug?.toLowerCase()?.trim();

  if (slug === "in") {
    redirect("/faq");
  }

  const [country, allCountries] = await Promise.all([
    getPublicCountryBySlug(slug),
    getPublicCountries(),
  ]);

  if (!country || country.status !== "published") {
    notFound();
  }

  return <FaqView country={country} allCountries={allCountries} />;
}

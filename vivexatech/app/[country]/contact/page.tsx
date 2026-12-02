import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import ContactView from "../../components/views/ContactView";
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
    "en-IN": `${SITE_URL}/contact`,
    "x-default": `${SITE_URL}/contact`,
  };

  for (const c of allCountries) {
    if (c.status === "published") {
      const url = c.slug === "in" ? `${SITE_URL}/contact` : `${SITE_URL}/${c.slug}/contact`;
      languages[`en-${c.code.toUpperCase()}`] = url;
    }
  }

  const title =
    country.pages?.contact?.title ||
    `Contact ${country.name} Client Desk | ${SITE_NAME}`;
  const description =
    country.pages?.contact?.description ||
    `Start your website project in ${country.name}. Transparent ${country.currency.code} pricing, rapid delivery, and dedicated timezone alignment.`;

  return pageMetadata({
    title,
    description,
    path: `/${country.slug}/contact`,
    absoluteTitle: true,
    languages,
    locale: `en_${country.code.toUpperCase()}`,
  });
}

export default async function CountryContactPage({ params }: PageProps) {
  const { country: rawSlug } = await params;
  const slug = rawSlug?.toLowerCase()?.trim();

  if (slug === "in") {
    redirect("/contact");
  }

  const [country, allCountries] = await Promise.all([
    getPublicCountryBySlug(slug),
    getPublicCountries(),
  ]);

  if (!country || country.status !== "published") {
    notFound();
  }

  return <ContactView country={country} allCountries={allCountries} />;
}

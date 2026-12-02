import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import ServicesView from "../../components/views/ServicesView";
import { getPublicServices } from "@/lib/services";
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
    "en-IN": `${SITE_URL}/services`,
    "x-default": `${SITE_URL}/services`,
  };

  for (const c of allCountries) {
    if (c.status === "published") {
      const url = c.slug === "in" ? `${SITE_URL}/services` : `${SITE_URL}/${c.slug}/services`;
      languages[`en-${c.code.toUpperCase()}`] = url;
    }
  }

  const title =
    country.pages?.services?.title ||
    `Web Design & Development Services in ${country.name} | ${SITE_NAME}`;
  const description =
    country.pages?.services?.description ||
    `Explore bespoke web development, UI/UX, SEO, and branding services for ${country.name} businesses with transparent ${country.currency.code} invoicing.`;

  return pageMetadata({
    title,
    description,
    path: `/${country.slug}/services`,
    absoluteTitle: true,
    languages,
    locale: `en_${country.code.toUpperCase()}`,
  });
}

export default async function CountryServicesPage({ params }: PageProps) {
  const { country: rawSlug } = await params;
  const slug = rawSlug?.toLowerCase()?.trim();

  if (slug === "in") {
    redirect("/services");
  }

  const [services, country, allCountries] = await Promise.all([
    getPublicServices(),
    getPublicCountryBySlug(slug),
    getPublicCountries(),
  ]);

  if (!country || country.status !== "published") {
    notFound();
  }

  return (
    <ServicesView
      country={country}
      allCountries={allCountries}
      services={services}
    />
  );
}

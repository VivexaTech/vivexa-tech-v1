import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import ServiceDetailView from "../../../components/views/ServiceDetailView";
import { fallbackServices, getPublicService } from "@/lib/services";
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
  const nonIndiaCountries = countries.filter(
    (c) => c.slug !== "in" && c.status === "published",
  );

  const params: { country: string; slug: string }[] = [];
  for (const country of nonIndiaCountries) {
    for (const service of fallbackServices) {
      params.push({ country: country.slug, slug: service.slug });
    }
  }
  return params;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { country: rawCountry, slug: rawSlug } = await params;
  const countrySlug = rawCountry?.toLowerCase()?.trim();
  const serviceSlug = rawSlug?.toLowerCase()?.trim();

  if (countrySlug === "in") return {};

  const [country, service, allCountries] = await Promise.all([
    getPublicCountryBySlug(countrySlug),
    getPublicService(serviceSlug),
    getPublicCountries(),
  ]);

  if (!country || country.status !== "published" || !service) return {};

  const languages: Record<string, string> = {
    "en-IN": `${SITE_URL}/services/${service.slug}`,
    "x-default": `${SITE_URL}/services/${service.slug}`,
  };

  for (const c of allCountries) {
    if (c.status === "published") {
      const url =
        c.slug === "in"
          ? `${SITE_URL}/services/${service.slug}`
          : `${SITE_URL}/${c.slug}/services/${service.slug}`;
      languages[`en-${c.code.toUpperCase()}`] = url;
    }
  }

  const title = `${service.name} in ${country.name} | ${SITE_NAME}`;
  const description = `${service.shortDescription} Delivered for ${country.name} businesses with transparent ${country.currency.code} invoicing.`;

  return pageMetadata({
    title,
    description,
    path: `/${country.slug}/services/${service.slug}`,
    image: service.image || undefined,
    imageAlt: service.name,
    languages,
    locale: `en_${country.code.toUpperCase()}`,
  });
}

export default async function CountryServiceDetailPage({ params }: PageProps) {
  const { country: rawCountry, slug: rawSlug } = await params;
  const countrySlug = rawCountry?.toLowerCase()?.trim();
  const serviceSlug = rawSlug?.toLowerCase()?.trim();

  if (countrySlug === "in") {
    redirect(`/services/${serviceSlug}`);
  }

  const [country, service, allCountries] = await Promise.all([
    getPublicCountryBySlug(countrySlug),
    getPublicService(serviceSlug),
    getPublicCountries(),
  ]);

  if (!country || country.status !== "published" || !service) {
    notFound();
  }

  return (
    <ServiceDetailView
      service={service}
      country={country}
      allCountries={allCountries}
    />
  );
}

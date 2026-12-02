import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ServiceDetailView from "../../components/views/ServiceDetailView";
import { fallbackServices, getPublicService } from "@/lib/services";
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
  return fallbackServices.map((service) => ({ slug: service.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const [service, allCountries] = await Promise.all([
    getPublicService(slug),
    getPublicCountries(),
  ]);

  if (!service) return { title: "Service", robots: { index: false } };

  const languages: Record<string, string> = {
    "en-IN": `${SITE_URL}/services/${service.slug}`,
    "x-default": `${SITE_URL}/services/${service.slug}`,
  };

  for (const c of allCountries) {
    if (c.slug !== "in" && c.status === "published") {
      languages[`en-${c.code.toUpperCase()}`] = `${SITE_URL}/${c.slug}/services/${service.slug}`;
    }
  }

  return pageMetadata({
    title: `${service.name} | ${SITE_NAME}`,
    description: service.shortDescription,
    path: `/services/${service.slug}`,
    image: service.image || undefined,
    imageAlt: service.name,
    languages,
    locale: "en_IN",
  });
}

export default async function ServiceDetailPage({ params }: Props) {
  const { slug } = await params;
  const [service, indiaCountry, allCountries] = await Promise.all([
    getPublicService(slug),
    getPublicCountryBySlug("in"),
    getPublicCountries(),
  ]);

  if (!service) notFound();

  const country =
    indiaCountry ?? fallbackCountries.find((c) => c.slug === "in")!;

  return (
    <ServiceDetailView
      service={service}
      country={country}
      allCountries={allCountries}
    />
  );
}

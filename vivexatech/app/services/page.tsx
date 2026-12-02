import type { Metadata } from "next";
import ServicesView from "../components/views/ServicesView";
import { getPublicServices } from "@/lib/services";
import {
  fallbackCountries,
  getPublicCountries,
  getPublicCountryBySlug,
} from "@/lib/countries";
import { pageMetadata } from "@/lib/seo";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const [indiaCountry, allCountries] = await Promise.all([
    getPublicCountryBySlug("in"),
    getPublicCountries(),
  ]);

  const country =
    indiaCountry ?? fallbackCountries.find((c) => c.slug === "in")!;

  const languages: Record<string, string> = {
    "en-IN": `${SITE_URL}/services`,
    "x-default": `${SITE_URL}/services`,
  };

  for (const c of allCountries) {
    if (c.slug !== "in" && c.status === "published") {
      languages[`en-${c.code.toUpperCase()}`] = `${SITE_URL}/${c.slug}/services`;
    }
  }

  const title =
    country.pages?.services?.title ||
    `Services | ${SITE_NAME}`;
  const description =
    country.pages?.services?.description ||
    "Website design, development, branding, UX/UI, SEO, security, and landing pages from Vivexa Tech in Gurugram.";

  return pageMetadata({
    title,
    description,
    path: "/services",
    absoluteTitle: true,
    languages,
    locale: "en_IN",
  });
}

export default async function ServicesPage() {
  const [services, indiaCountry, allCountries] = await Promise.all([
    getPublicServices(),
    getPublicCountryBySlug("in"),
    getPublicCountries(),
  ]);

  const country =
    indiaCountry ?? fallbackCountries.find((c) => c.slug === "in")!;

  return (
    <ServicesView
      country={country}
      allCountries={allCountries}
      services={services}
    />
  );
}

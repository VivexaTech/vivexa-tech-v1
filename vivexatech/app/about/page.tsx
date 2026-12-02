import type { Metadata } from "next";
import AboutView from "../components/views/AboutView";
import {
  fallbackCountries,
  getPublicCountries,
  getPublicCountryBySlug,
} from "@/lib/countries";
import { pageMetadata } from "@/lib/seo";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const [indiaCountry, allCountries] = await Promise.all([
    getPublicCountryBySlug("in"),
    getPublicCountries(),
  ]);

  const country =
    indiaCountry ?? fallbackCountries.find((c) => c.slug === "in")!;

  const languages: Record<string, string> = {
    "en-IN": `${SITE_URL}/about`,
    "x-default": `${SITE_URL}/about`,
  };

  for (const c of allCountries) {
    if (c.slug !== "in" && c.status === "published") {
      languages[`en-${c.code.toUpperCase()}`] = `${SITE_URL}/${c.slug}/about`;
    }
  }

  const title = country.pages?.about?.title || `About Us | ${SITE_NAME}`;
  const description =
    country.pages?.about?.description ||
    "Vivexa Tech is a Gurugram web studio helping new businesses and startups launch professional, budget-friendly websites.";

  return pageMetadata({
    title,
    description,
    path: "/about",
    absoluteTitle: true,
    languages,
    locale: "en_IN",
  });
}

export default async function AboutPage() {
  const [indiaCountry, allCountries] = await Promise.all([
    getPublicCountryBySlug("in"),
    getPublicCountries(),
  ]);

  const country =
    indiaCountry ?? fallbackCountries.find((c) => c.slug === "in")!;

  return <AboutView country={country} allCountries={allCountries} />;
}

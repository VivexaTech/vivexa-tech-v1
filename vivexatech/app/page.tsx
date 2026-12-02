import type { Metadata } from "next";
import CountryLandingView from "./components/CountryLandingView";
import {
  fallbackCountries,
  getPublicCountries,
  getPublicCountryBySlug,
} from "@/lib/countries";
import { getPublicClientLogos } from "@/lib/client-logos";
import { getWorkProjects } from "@/lib/projects";
import { getPublicServices } from "@/lib/services";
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
    "en-IN": SITE_URL,
    "x-default": SITE_URL,
  };

  for (const c of allCountries) {
    if (c.slug !== "in" && c.status === "published") {
      languages[`en-${c.code.toUpperCase()}`] = `${SITE_URL}/${c.slug}`;
    }
  }

  return pageMetadata({
    title:
      country.seo.metaTitle ||
      `${SITE_NAME} — Affordable websites for startups in Gurugram`,
    description:
      country.seo.metaDescription ||
      "Gurugram web studio helping new businesses and startups launch professional, attractive, and budget-friendly websites.",
    path: "/",
    absoluteTitle: true,
    languages,
    locale: "en_IN",
  });
}

export default async function Home() {
  const [indiaCountry, allCountries, clientLogos, workProjects, services] =
    await Promise.all([
      getPublicCountryBySlug("in"),
      getPublicCountries(),
      getPublicClientLogos("in"),
      getWorkProjects(),
      getPublicServices(),
    ]);

  const country =
    indiaCountry ?? fallbackCountries.find((c) => c.slug === "in")!;

  return (
    <CountryLandingView
      country={country}
      allCountries={allCountries}
      clientLogos={clientLogos}
      workProjects={workProjects}
      services={services}
    />
  );
}

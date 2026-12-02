import type { Metadata } from "next";
import FaqView from "../components/views/FaqView";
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
    "en-IN": `${SITE_URL}/faq`,
    "x-default": `${SITE_URL}/faq`,
  };

  for (const c of allCountries) {
    if (c.slug !== "in" && c.status === "published") {
      languages[`en-${c.code.toUpperCase()}`] = `${SITE_URL}/${c.slug}/faq`;
    }
  }

  const title = country.pages?.faq?.title || `FAQ | ${SITE_NAME}`;
  const description =
    country.pages?.faq?.description ||
    "Answers about Vivexa Tech services, launch timelines, SEO, and website security for startups.";

  return pageMetadata({
    title,
    description,
    path: "/faq",
    absoluteTitle: true,
    languages,
    locale: "en_IN",
  });
}

export default async function FaqPage() {
  const [indiaCountry, allCountries] = await Promise.all([
    getPublicCountryBySlug("in"),
    getPublicCountries(),
  ]);

  const country =
    indiaCountry ?? fallbackCountries.find((c) => c.slug === "in")!;

  return <FaqView country={country} allCountries={allCountries} />;
}

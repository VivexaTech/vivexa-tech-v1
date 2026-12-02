import type { Metadata } from "next";
import PrivacyView from "../components/views/PrivacyView";
import {
  fallbackCountries,
  getPublicCountries,
  getPublicCountryBySlug,
} from "@/lib/countries";
import { pageMetadata } from "@/lib/seo";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const allCountries = await getPublicCountries();

  const languages: Record<string, string> = {
    "en-IN": `${SITE_URL}/privacy-policy`,
    "x-default": `${SITE_URL}/privacy-policy`,
  };

  for (const c of allCountries) {
    if (c.slug !== "in" && c.status === "published") {
      languages[`en-${c.code.toUpperCase()}`] = `${SITE_URL}/${c.slug}/privacy-policy`;
    }
  }

  return pageMetadata({
    title: `Privacy Policy | ${SITE_NAME}`,
    description:
      "How Vivexa Tech collects and uses information from contact, newsletter, and career forms.",
    path: "/privacy-policy",
    absoluteTitle: true,
    languages,
    locale: "en_IN",
  });
}

export default async function PrivacyPage() {
  const [indiaCountry, allCountries] = await Promise.all([
    getPublicCountryBySlug("in"),
    getPublicCountries(),
  ]);

  const country =
    indiaCountry ?? fallbackCountries.find((c) => c.slug === "in")!;

  return <PrivacyView country={country} allCountries={allCountries} />;
}

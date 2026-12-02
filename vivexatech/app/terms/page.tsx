import type { Metadata } from "next";
import TermsView from "../components/views/TermsView";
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
    "en-IN": `${SITE_URL}/terms`,
    "x-default": `${SITE_URL}/terms`,
  };

  for (const c of allCountries) {
    if (c.slug !== "in" && c.status === "published") {
      languages[`en-${c.code.toUpperCase()}`] = `${SITE_URL}/${c.slug}/terms`;
    }
  }

  return pageMetadata({
    title: `Terms of Service | ${SITE_NAME}`,
    description:
      "Terms of use for the Vivexa Tech website and how project work is agreed separately.",
    path: "/terms",
    absoluteTitle: true,
    languages,
    locale: "en_IN",
  });
}

export default async function TermsPage() {
  const [indiaCountry, allCountries] = await Promise.all([
    getPublicCountryBySlug("in"),
    getPublicCountries(),
  ]);

  const country =
    indiaCountry ?? fallbackCountries.find((c) => c.slug === "in")!;

  return <TermsView country={country} allCountries={allCountries} />;
}

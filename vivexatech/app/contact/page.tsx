import type { Metadata } from "next";
import ContactView from "../components/views/ContactView";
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
    "en-IN": `${SITE_URL}/contact`,
    "x-default": `${SITE_URL}/contact`,
  };

  for (const c of allCountries) {
    if (c.slug !== "in" && c.status === "published") {
      languages[`en-${c.code.toUpperCase()}`] = `${SITE_URL}/${c.slug}/contact`;
    }
  }

  const title =
    country.pages?.contact?.title ||
    `Contact | ${SITE_NAME}`;
  const description =
    country.pages?.contact?.description ||
    "Book a strategy call with Vivexa Tech in Gurugram. Tell us about your website, brand, or launch.";

  return pageMetadata({
    title,
    description,
    path: "/contact",
    absoluteTitle: true,
    languages,
    locale: "en_IN",
  });
}

export default async function ContactPage() {
  const [indiaCountry, allCountries] = await Promise.all([
    getPublicCountryBySlug("in"),
    getPublicCountries(),
  ]);

  const country =
    indiaCountry ?? fallbackCountries.find((c) => c.slug === "in")!;

  return <ContactView country={country} allCountries={allCountries} />;
}

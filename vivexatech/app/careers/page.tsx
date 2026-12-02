import type { Metadata } from "next";
import CareersView from "../components/views/CareersView";
import { getPublicCareersResult } from "@/lib/careers";
import {
  fallbackCountries,
  getPublicCountries,
  getPublicCountryBySlug,
} from "@/lib/countries";
import { pageMetadata } from "@/lib/seo";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const allCountries = await getPublicCountries();

  const languages: Record<string, string> = {
    "en-IN": `${SITE_URL}/careers`,
    "x-default": `${SITE_URL}/careers`,
  };

  for (const c of allCountries) {
    if (c.slug !== "in" && c.status === "published") {
      languages[`en-${c.code.toUpperCase()}`] = `${SITE_URL}/${c.slug}/careers`;
    }
  }

  return pageMetadata({
    title: `Careers · Join Our Gurugram Studio | ${SITE_NAME}`,
    description:
      "Join Vivexa Tech in Gurugram. Full-time roles and internships in design and web development.",
    path: "/careers",
    absoluteTitle: true,
    languages,
    locale: "en_IN",
  });
}

export default async function CareersPage() {
  const [{ careers, error }, indiaCountry, allCountries] = await Promise.all([
    getPublicCareersResult(),
    getPublicCountryBySlug("in"),
    getPublicCountries(),
  ]);

  const country =
    indiaCountry ?? fallbackCountries.find((c) => c.slug === "in")!;

  return (
    <CareersView
      careers={careers}
      error={error}
      country={country}
      allCountries={allCountries}
    />
  );
}

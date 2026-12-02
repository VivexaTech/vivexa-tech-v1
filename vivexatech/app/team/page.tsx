import type { Metadata } from "next";
import TeamView from "../components/views/TeamView";
import { getPublicTeam } from "../../lib/employees";
import {
  fallbackCountries,
  getPublicCountries,
  getPublicCountryBySlug,
} from "@/lib/countries";
import { pageMetadata } from "@/lib/seo";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const allCountries = await getPublicCountries();

  const languages: Record<string, string> = {
    "en-IN": `${SITE_URL}/team`,
    "x-default": `${SITE_URL}/team`,
  };

  for (const c of allCountries) {
    if (c.slug !== "in" && c.status === "published") {
      languages[`en-${c.code.toUpperCase()}`] = `${SITE_URL}/${c.slug}/team`;
    }
  }

  return pageMetadata({
    title: `Our Team · Gurugram Studio | ${SITE_NAME}`,
    description:
      "Meet the Vivexa Tech studio in Gurugram — leadership, delivery, and internships behind the websites we ship.",
    path: "/team",
    absoluteTitle: true,
    languages,
    locale: "en_IN",
  });
}

export default async function TeamPage() {
  const [team, indiaCountry, allCountries] = await Promise.all([
    getPublicTeam(),
    getPublicCountryBySlug("in"),
    getPublicCountries(),
  ]);

  const country =
    indiaCountry ?? fallbackCountries.find((c) => c.slug === "in")!;

  return <TeamView team={team} country={country} allCountries={allCountries} />;
}

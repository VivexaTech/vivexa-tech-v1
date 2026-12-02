import type { Metadata } from "next";
import WorkView from "../components/views/WorkView";
import { getWorkProjects } from "@/lib/projects";
import {
  fallbackCountries,
  getPublicCountries,
  getPublicCountryBySlug,
} from "@/lib/countries";
import { pageMetadata } from "@/lib/seo";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export const revalidate = 300;

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const [params, allCountries] = await Promise.all([
    searchParams,
    getPublicCountries(),
  ]);

  const type = typeof params.type === "string" ? params.type : undefined;
  const languages: Record<string, string> = {
    "en-IN": `${SITE_URL}/work`,
    "x-default": `${SITE_URL}/work`,
  };

  for (const c of allCountries) {
    if (c.slug !== "in" && c.status === "published") {
      languages[`en-${c.code.toUpperCase()}`] = `${SITE_URL}/${c.slug}/work`;
    }
  }

  return pageMetadata({
    title: `Work | ${SITE_NAME}`,
    description:
      "Selected website design and UX/UI work from Vivexa Tech for startups and new businesses.",
    path: "/work",
    index: !type,
    languages,
    locale: "en_IN",
  });
}

export default async function WorkPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [params, projects, indiaCountry, allCountries] = await Promise.all([
    searchParams,
    getWorkProjects(),
    getPublicCountryBySlug("in"),
    getPublicCountries(),
  ]);

  const currentType = typeof params.type === "string" ? params.type : undefined;
  const country =
    indiaCountry ?? fallbackCountries.find((c) => c.slug === "in")!;

  return (
    <WorkView
      country={country}
      allCountries={allCountries}
      projects={projects}
      currentType={currentType}
    />
  );
}

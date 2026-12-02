import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import AboutView from "../../components/views/AboutView";
import {
  getPublicCountries,
  getPublicCountryBySlug,
} from "@/lib/countries";
import { pageMetadata } from "@/lib/seo";
import { SITE_NAME, SITE_URL } from "@/lib/site";

interface PageProps {
  params: Promise<{ country: string }>;
}

export async function generateStaticParams() {
  const countries = await getPublicCountries();
  return countries
    .filter((c) => c.slug !== "in" && c.status === "published")
    .map((c) => ({ country: c.slug }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { country: rawSlug } = await params;
  const slug = rawSlug?.toLowerCase()?.trim();

  if (slug === "in") return {};

  const [country, allCountries] = await Promise.all([
    getPublicCountryBySlug(slug),
    getPublicCountries(),
  ]);

  if (!country || country.status !== "published") return {};

  const languages: Record<string, string> = {
    "en-IN": `${SITE_URL}/about`,
    "x-default": `${SITE_URL}/about`,
  };

  for (const c of allCountries) {
    if (c.status === "published") {
      const url = c.slug === "in" ? `${SITE_URL}/about` : `${SITE_URL}/${c.slug}/about`;
      languages[`en-${c.code.toUpperCase()}`] = url;
    }
  }

  const title =
    country.pages?.about?.title ||
    `About Vivexa Tech · ${country.name} Web Studio | ${SITE_NAME}`;
  const description =
    country.pages?.about?.description ||
    `Vivexa Tech delivers high-performing web design and Next.js engineering for ambitious startups and businesses in ${country.name}.`;

  return pageMetadata({
    title,
    description,
    path: `/${country.slug}/about`,
    absoluteTitle: true,
    languages,
    locale: `en_${country.code.toUpperCase()}`,
  });
}

export default async function CountryAboutPage({ params }: PageProps) {
  const { country: rawSlug } = await params;
  const slug = rawSlug?.toLowerCase()?.trim();

  if (slug === "in") {
    redirect("/about");
  }

  const [country, allCountries] = await Promise.all([
    getPublicCountryBySlug(slug),
    getPublicCountries(),
  ]);

  if (!country || country.status !== "published") {
    notFound();
  }

  return <AboutView country={country} allCountries={allCountries} />;
}

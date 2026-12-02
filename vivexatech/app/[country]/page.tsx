import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import CountryLandingView from "../components/CountryLandingView";
import {
  getPublicCountries,
  getPublicCountryBySlug,
} from "@/lib/countries";
import { getPublicClientLogos } from "@/lib/client-logos";
import { getWorkProjects } from "@/lib/projects";
import { getPublicServices } from "@/lib/services";
import { pageMetadata } from "@/lib/seo";
import { SITE_NAME, SITE_URL } from "@/lib/site";

const RESERVED_SLUGS = new Set([
  "about",
  "contact",
  "contacts",
  "services",
  "work",
  "projects",
  "team",
  "careers",
  "internship",
  "blog",
  "faq",
  "api",
  "admin",
  "privacy-policy",
  "terms-and-conditions",
]);

interface PageProps {
  params: Promise<{ country: string }>;
}

export async function generateStaticParams() {
  const countries = await getPublicCountries();
  return countries
    .filter((c) => c.slug !== "in" && c.status === "published" && !RESERVED_SLUGS.has(c.slug))
    .map((c) => ({ country: c.slug }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { country: rawSlug } = await params;
  const slug = rawSlug?.toLowerCase()?.trim();

  if (slug === "in") {
    return {};
  }

  if (RESERVED_SLUGS.has(slug)) {
    return {};
  }

  const [country, allCountries] = await Promise.all([
    getPublicCountryBySlug(slug),
    getPublicCountries(),
  ]);

  if (!country || country.status !== "published") {
    return {};
  }

  const languages: Record<string, string> = {
    "en-IN": SITE_URL,
    "x-default": SITE_URL,
  };

  for (const c of allCountries) {
    if (c.status === "published") {
      const url = c.slug === "in" ? SITE_URL : `${SITE_URL}/${c.slug}`;
      languages[`en-${c.code.toUpperCase()}`] = url;
    }
  }

  const title =
    country.seo.metaTitle ||
    `${country.name} Web Design & Development Services | ${SITE_NAME}`;
  const description =
    country.seo.metaDescription ||
    country.shortDescription ||
    `Vivexa Tech delivers high-performing, bespoke websites for ambitious startups and businesses in ${country.name}.`;

  return pageMetadata({
    title,
    description,
    path: `/${country.slug}`,
    image: country.seo.ogImage || country.image,
    absoluteTitle: true,
    languages,
    locale: `en_${country.code.toUpperCase()}`,
  });
}

export default async function CountryPage({ params }: PageProps) {
  const { country: rawSlug } = await params;
  const slug = rawSlug?.toLowerCase()?.trim();

  // Root / is the canonical India page
  if (slug === "in") {
    redirect("/");
  }

  if (RESERVED_SLUGS.has(slug)) {
    notFound();
  }

  const country = await getPublicCountryBySlug(slug);
  if (!country || country.status !== "published") {
    notFound();
  }

  const [allCountries, clientLogos, workProjects, services] =
    await Promise.all([
      getPublicCountries(),
      getPublicClientLogos(country.slug),
      getWorkProjects(),
      getPublicServices(),
    ]);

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

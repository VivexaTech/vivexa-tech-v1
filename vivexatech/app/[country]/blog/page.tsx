import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import BlogView from "@/app/components/views/BlogView";
import { getPublicBlogs } from "@/lib/blogs";
import {
  getPublicCountries,
  getPublicCountryBySlug,
} from "@/lib/countries";
import { pageMetadata } from "@/lib/seo";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export const revalidate = 60;

interface PageProps {
  params: Promise<{ country: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function readPage(value: string | string[] | undefined) {
  const raw = typeof value === "string" ? Number(value) : 1;
  return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 1;
}

export async function generateStaticParams() {
  const countries = await getPublicCountries();
  return countries
    .filter((c) => c.slug !== "in" && c.status === "published")
    .map((c) => ({ country: c.slug }));
}

export async function generateMetadata({
  params,
  searchParams,
}: PageProps): Promise<Metadata> {
  const [{ country: rawSlug }, sParams] = await Promise.all([
    params,
    searchParams,
  ]);
  const slug = rawSlug?.toLowerCase()?.trim();
  if (slug === "in") return {};

  const page = readPage(sParams.page);
  const isPaged = page > 1;

  const [country, allCountries] = await Promise.all([
    getPublicCountryBySlug(slug),
    getPublicCountries(),
  ]);

  if (!country || country.status !== "published") return {};

  const languages: Record<string, string> = {
    "en-IN": `${SITE_URL}/blog`,
    "x-default": `${SITE_URL}/blog`,
  };

  for (const c of allCountries) {
    if (c.status === "published") {
      const url = c.slug === "in" ? `${SITE_URL}/blog` : `${SITE_URL}/${c.slug}/blog`;
      languages[`en-${c.code.toUpperCase()}`] = url;
    }
  }

  return pageMetadata({
    title: isPaged
      ? `Blog · Page ${page} (${country.name}) | ${SITE_NAME}`
      : `Blog · Launch, Tech & Growth Insights (${country.name}) | ${SITE_NAME}`,
    description: `Insights on modern web development, SEO, and tech strategy from Vivexa Tech for businesses in ${country.name}.`,
    path: `/${country.slug}/blog`,
    index: !isPaged,
    languages,
    locale: `en_${country.code.toUpperCase()}`,
  });
}

export default async function CountryBlogPage({
  params,
  searchParams,
}: PageProps) {
  const [{ country: rawSlug }, sParams] = await Promise.all([
    params,
    searchParams,
  ]);
  const slug = rawSlug?.toLowerCase()?.trim();

  if (slug === "in") {
    redirect("/blog");
  }

  const [posts, country, allCountries] = await Promise.all([
    getPublicBlogs(),
    getPublicCountryBySlug(slug),
    getPublicCountries(),
  ]);

  if (!country || country.status !== "published") {
    notFound();
  }

  const page = readPage(sParams.page);

  return (
    <BlogView
      posts={posts}
      page={page}
      country={country}
      allCountries={allCountries}
    />
  );
}

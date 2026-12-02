import type { Metadata } from "next";
import BlogView from "../components/views/BlogView";
import { getPublicBlogs } from "@/lib/blogs";
import {
  fallbackCountries,
  getPublicCountries,
  getPublicCountryBySlug,
} from "@/lib/countries";
import { pageMetadata } from "@/lib/seo";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export const revalidate = 60;

function readPage(value: string | string[] | undefined) {
  const raw = typeof value === "string" ? Number(value) : 1;
  return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 1;
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const params = await searchParams;
  const page = readPage(params.page);
  const isPaged = page > 1;

  const allCountries = await getPublicCountries();

  const languages: Record<string, string> = {
    "en-IN": `${SITE_URL}/blog`,
    "x-default": `${SITE_URL}/blog`,
  };

  for (const c of allCountries) {
    if (c.slug !== "in" && c.status === "published") {
      languages[`en-${c.code.toUpperCase()}`] = `${SITE_URL}/${c.slug}/blog`;
    }
  }

  return pageMetadata({
    title: isPaged
      ? `Blog · Page ${page} | ${SITE_NAME}`
      : `Blog · Launch & SEO Journal | ${SITE_NAME}`,
    description:
      "Notes from Vivexa Tech on launching websites, SEO, and web security for startups.",
    path: "/blog",
    index: !isPaged,
    languages,
    locale: "en_IN",
  });
}

export default async function BlogPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const [posts, indiaCountry, allCountries] = await Promise.all([
    getPublicBlogs(),
    getPublicCountryBySlug("in"),
    getPublicCountries(),
  ]);

  const page = readPage(params.page);
  const country =
    indiaCountry ?? fallbackCountries.find((c) => c.slug === "in")!;

  return (
    <BlogView
      posts={posts}
      page={page}
      country={country}
      allCountries={allCountries}
    />
  );
}

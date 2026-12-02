import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import BlogPostView from "@/app/components/views/BlogPostView";
import { getPublicBlog } from "@/lib/blogs";
import {
  getPublicCountries,
  getPublicCountryBySlug,
} from "@/lib/countries";
import { pageMetadata } from "@/lib/seo";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ country: string; slug: string }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { country: rawCountry, slug } = await params;
  const countrySlug = rawCountry?.toLowerCase()?.trim();
  if (countrySlug === "in") return {};

  const [post, country, allCountries] = await Promise.all([
    getPublicBlog(slug),
    getPublicCountryBySlug(countrySlug),
    getPublicCountries(),
  ]);

  if (!post || !country || country.status !== "published") {
    return { title: "Article", robots: { index: false, follow: false } };
  }

  const title = post.seoTitle || post.title;
  const description = post.seoDescription || post.excerpt;

  const languages: Record<string, string> = {
    "en-IN": `${SITE_URL}/blog/${post.slug}`,
    "x-default": `${SITE_URL}/blog/${post.slug}`,
  };

  for (const c of allCountries) {
    if (c.status === "published") {
      const url =
        c.slug === "in"
          ? `${SITE_URL}/blog/${post.slug}`
          : `${SITE_URL}/${c.slug}/blog/${post.slug}`;
      languages[`en-${c.code.toUpperCase()}`] = url;
    }
  }

  return pageMetadata({
    title: `${title} (${country.name}) | ${SITE_NAME}`,
    description,
    path: `/${country.slug}/blog/${post.slug}`,
    image: post.featuredImage || undefined,
    imageAlt: post.featuredImageAlt || title,
    type: "article",
    publishedTime: post.publishedAt || undefined,
    modifiedTime: post.updatedAt || undefined,
    authors: [post.author],
    languages,
    locale: `en_${country.code.toUpperCase()}`,
  });
}

export default async function CountryBlogPostPage({ params }: PageProps) {
  const { country: rawCountry, slug } = await params;
  const countrySlug = rawCountry?.toLowerCase()?.trim();

  if (countrySlug === "in") {
    redirect(`/blog/${slug}`);
  }

  const [post, country, allCountries] = await Promise.all([
    getPublicBlog(slug),
    getPublicCountryBySlug(countrySlug),
    getPublicCountries(),
  ]);

  if (!post || !country || country.status !== "published") {
    notFound();
  }

  return (
    <BlogPostView
      post={post}
      country={country}
      allCountries={allCountries}
    />
  );
}

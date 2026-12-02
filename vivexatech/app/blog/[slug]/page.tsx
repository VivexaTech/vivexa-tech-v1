import type { Metadata } from "next";
import { notFound } from "next/navigation";
import BlogPostView from "@/app/components/views/BlogPostView";
import {
  getPublicBlog,
  resolveBlogCanonical,
} from "@/lib/blogs";
import {
  fallbackCountries,
  getPublicCountries,
  getPublicCountryBySlug,
} from "@/lib/countries";
import { pageMetadata } from "@/lib/seo";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const [post, allCountries] = await Promise.all([
    getPublicBlog(slug),
    getPublicCountries(),
  ]);

  if (!post) return { title: "Article", robots: { index: false, follow: false } };

  const title = post.seoTitle || post.title;
  const description = post.seoDescription || post.excerpt;
  const canonical = resolveBlogCanonical(post);

  const languages: Record<string, string> = {
    "en-IN": `${SITE_URL}/blog/${post.slug}`,
    "x-default": `${SITE_URL}/blog/${post.slug}`,
  };

  for (const c of allCountries) {
    if (c.slug !== "in" && c.status === "published") {
      languages[`en-${c.code.toUpperCase()}`] = `${SITE_URL}/${c.slug}/blog/${post.slug}`;
    }
  }

  return pageMetadata({
    title: `${title} | ${SITE_NAME}`,
    description,
    path: canonical,
    image: post.featuredImage || undefined,
    imageAlt: post.featuredImageAlt || title,
    type: "article",
    publishedTime: post.publishedAt || undefined,
    modifiedTime: post.updatedAt || undefined,
    authors: [post.author],
    languages,
    locale: "en_IN",
  });
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const [post, indiaCountry, allCountries] = await Promise.all([
    getPublicBlog(slug),
    getPublicCountryBySlug("in"),
    getPublicCountries(),
  ]);

  if (!post) notFound();

  const country =
    indiaCountry ?? fallbackCountries.find((c) => c.slug === "in")!;

  return (
    <BlogPostView
      post={post}
      country={country}
      allCountries={allCountries}
    />
  );
}

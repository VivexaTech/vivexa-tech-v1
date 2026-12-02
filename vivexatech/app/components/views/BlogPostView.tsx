import Image from "next/image";
import Link from "next/link";
import PageShell from "../PageShell";
import PageHero from "../PageHero";
import CtaBanner from "../CtaBanner";
import JsonLd from "../JsonLd";
import { formatBlogDate, resolveBlogCanonical, type PublicBlog } from "@/lib/blogs";
import { sanitizeBlogHtml } from "@/lib/sanitize-html";
import { SITE_URL } from "@/lib/site";
import { breadcrumbSchema, organizationRef } from "@/lib/schema";
import type { PublicCountry } from "@/lib/countries";
import { localizeHref } from "@/lib/navigation";

interface BlogPostViewProps {
  post: PublicBlog;
  country: PublicCountry;
  allCountries: PublicCountry[];
}

export default function BlogPostView({
  post,
  country,
  allCountries,
}: BlogPostViewProps) {
  const isIndia = country.slug === "in";
  const canonical = resolveBlogCanonical(post);
  const localizedPath = isIndia
    ? `/blog/${post.slug}`
    : `/${country.slug}/blog/${post.slug}`;
  const canonicalAbs = canonical.startsWith("http")
    ? canonical
    : `${SITE_URL}${localizedPath}`;
  const safeHtml = sanitizeBlogHtml(post.content);
  const publishedLabel = formatBlogDate(post.publishedAt);

  const navHref = (path: string) => localizeHref(path, country.slug);

  const schema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.seoTitle || post.title,
    description: post.seoDescription || post.excerpt,
    author:
      post.author === "Vivexa Tech"
        ? organizationRef()
        : { "@type": "Person", name: post.author },
    publisher: organizationRef(),
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": canonicalAbs,
    },
    url: canonicalAbs,
  };

  if (post.featuredImage) {
    schema.image = [post.featuredImage];
  }
  if (post.publishedAt) {
    schema.datePublished = post.publishedAt;
  }
  if (post.updatedAt) {
    schema.dateModified = post.updatedAt.slice(0, 10);
  }

  return (
    <PageShell country={country} countries={allCountries}>
      <JsonLd data={schema} />
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: navHref("/") },
          { name: "Blog", path: navHref("/blog") },
          { name: post.title, path: localizedPath },
        ])}
      />
      <main id="main">
        <PageHero
          eyebrow={`${post.category}${publishedLabel ? ` · ${publishedLabel}` : ""}`}
          title={post.title}
          description={post.excerpt}
        />
        <article className="bg-background px-4 py-16 md:px-8 md:py-24 lg:px-10">
          <div className="mx-auto max-w-[760px]">
            {post.featuredImage ? (
              <div className="relative mb-10 aspect-[16/9] overflow-hidden rounded-3xl bg-[#0a1628]">
                <Image
                  src={post.featuredImage}
                  alt={post.featuredImageAlt || post.title}
                  fill
                  priority
                  sizes="(min-width: 768px) 760px, 100vw"
                  className="object-cover"
                />
              </div>
            ) : null}
            <p className="text-sm text-muted">
              Written by <span className="font-semibold text-ink">{post.author}</span>
              {publishedLabel ? ` · ${publishedLabel}` : ""}
            </p>
            <div
              className="blog-article mt-8"
              dangerouslySetInnerHTML={{ __html: safeHtml }}
            />
            <p className="flex flex-wrap gap-x-5 gap-y-2 pt-10 text-sm font-semibold text-ink">
              <Link href={navHref("/blog")} className="hover:underline">
                ← All articles
              </Link>
              <Link href={navHref("/services")} className="hover:underline">
                Services
              </Link>
              <Link href={navHref("/contact")} className="hover:underline">
                Start a project
              </Link>
            </p>
          </div>
        </article>
        <CtaBanner country={country} countrySlug={country.slug} />
      </main>
    </PageShell>
  );
}

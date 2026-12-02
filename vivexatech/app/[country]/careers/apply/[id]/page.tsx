import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import CareerApplyView from "@/app/components/views/CareerApplyView";
import { getPublicCareer } from "@/lib/careers";
import {
  getPublicCountries,
  getPublicCountryBySlug,
} from "@/lib/countries";

export const dynamic = "force-dynamic";

interface ApplyPageProps {
  params: Promise<{ country: string; id: string }>;
}

export async function generateMetadata({
  params,
}: ApplyPageProps): Promise<Metadata> {
  const { country: rawSlug, id } = await params;
  const slug = rawSlug?.toLowerCase()?.trim();
  const opportunity = await getPublicCareer(id);
  if (!opportunity || slug === "in") {
    return {
      title: "Apply",
      robots: { index: false, follow: false },
    };
  }
  return {
    title: `Apply · ${opportunity.title}`,
    description: `Apply for the ${opportunity.title} ${opportunity.type.toLowerCase()} at Vivexa Tech.`,
    alternates: { canonical: `/${slug}/careers/apply/${id}` },
    robots: { index: false, follow: false },
  };
}

export default async function CountryCareerApplyPage({
  params,
}: ApplyPageProps) {
  const { country: rawSlug, id } = await params;
  const slug = rawSlug?.toLowerCase()?.trim();

  if (slug === "in") {
    redirect(`/careers/apply/${id}`);
  }

  const [opportunity, country, allCountries] = await Promise.all([
    getPublicCareer(id),
    getPublicCountryBySlug(slug),
    getPublicCountries(),
  ]);

  if (!opportunity || !country || country.status !== "published") {
    notFound();
  }

  return (
    <CareerApplyView
      opportunity={opportunity}
      country={country}
      allCountries={allCountries}
    />
  );
}

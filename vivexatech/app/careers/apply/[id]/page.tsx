import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CareerApplyView from "../../../components/views/CareerApplyView";
import { getPublicCareer } from "@/lib/careers";
import {
  fallbackCountries,
  getPublicCountries,
  getPublicCountryBySlug,
} from "@/lib/countries";

export const dynamic = "force-dynamic";

type ApplyPageProps = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({
  params,
}: ApplyPageProps): Promise<Metadata> {
  const { id } = await params;
  const opportunity = await getPublicCareer(id);
  if (!opportunity) {
    return {
      title: "Apply",
      robots: { index: false, follow: false },
    };
  }
  return {
    title: `Apply · ${opportunity.title}`,
    description: `Apply for the ${opportunity.title} ${opportunity.type.toLowerCase()} at Vivexa Tech.`,
    alternates: { canonical: `/careers/apply/${id}` },
    robots: { index: false, follow: false },
  };
}

export default async function CareerApplyPage({ params }: ApplyPageProps) {
  const { id } = await params;
  const [opportunity, indiaCountry, allCountries] = await Promise.all([
    getPublicCareer(id),
    getPublicCountryBySlug("in"),
    getPublicCountries(),
  ]);

  if (!opportunity) notFound();

  const country =
    indiaCountry ?? fallbackCountries.find((c) => c.slug === "in")!;

  return (
    <CareerApplyView
      opportunity={opportunity}
      country={country}
      allCountries={allCountries}
    />
  );
}

import "server-only";
import { unstable_cache } from "next/cache";
import { collection, getDocs, query, where } from "firebase/firestore";
import { getDb } from "./firebase";

export interface PublicClientLogo {
  id: string;
  name: string;
  logoUrl: string;
  altText: string;
  websiteUrl?: string;
  sortOrder: number;
  isGlobal: boolean;
  countries: string[];
}

function cleanString(val: unknown, fallback = ""): string {
  return typeof val === "string" ? val.trim() : fallback;
}

function mapLogo(id: string, data: Record<string, unknown>): PublicClientLogo | null {
  if (data.status && data.status !== "published") return null;

  const name = cleanString(data.name);
  const logoUrl = cleanString(data.logoUrl);
  if (!name || !logoUrl) return null;

  const countries = Array.isArray(data.countries)
    ? data.countries.map((c) => cleanString(c).toLowerCase()).filter(Boolean)
    : [];

  return {
    id,
    name,
    logoUrl,
    altText: cleanString(data.altText, `${name} logo`),
    websiteUrl: cleanString(data.websiteUrl),
    sortOrder: Number.isFinite(data.sortOrder) ? Number(data.sortOrder) : 0,
    isGlobal: data.isGlobal !== false,
    countries,
  };
}

async function fetchPublishedLogos(): Promise<PublicClientLogo[]> {
  try {
    const snapshot = await getDocs(
      query(collection(getDb(), "clientLogos"), where("status", "==", "published")),
    );
    return snapshot.docs
      .map((doc) => mapLogo(doc.id, doc.data() as Record<string, unknown>))
      .filter((item): item is PublicClientLogo => Boolean(item))
      .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
  } catch (error) {
    console.error("Failed to load client logos from Firestore:", error);
    return [];
  }
}

const loadLogos = unstable_cache(
  async () => fetchPublishedLogos(),
  ["public-client-logos-cache"],
  { revalidate: 60, tags: ["client-logos"] },
);

export async function getPublicClientLogos(countrySlug?: string): Promise<PublicClientLogo[]> {
  try {
    const allLogos = await loadLogos();
    if (!countrySlug) return allLogos;

    const normalizedSlug = countrySlug.trim().toLowerCase();
    return allLogos.filter((logo) => {
      if (logo.isGlobal) return true;
      return logo.countries.includes(normalizedSlug);
    });
  } catch (error) {
    console.error("Error retrieving client logos:", error);
    return [];
  }
}

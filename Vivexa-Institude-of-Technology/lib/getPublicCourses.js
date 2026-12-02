import { DETAILED_COURSES } from "@/lib/coursesData";

const fallbackCourses = DETAILED_COURSES.map((c) => ({
  id: c.slug,
  title: c.title,
  description: c.description,
  category: c.category,
  duration: c.duration,
  level: c.level,
  featured: c.featured,
  status: "active",
}));

/**
 * Server-safe Firestore read via REST API (avoids gRPC errors in Next.js SSR).
 * Falls back to curated static courses if Firestore is unreachable or unpopulated.
 * @returns {Promise<import("@/hooks/usePublicCourses").PublicCourse[]>}
 */
export async function getPublicCourses() {
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;

  if (!projectId || !apiKey) {
    return fallbackCourses;
  }

  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/courses?key=${apiKey}`;

  try {
    const res = await fetch(url, { next: { revalidate: 300 } });
    if (!res.ok) {
      return fallbackCourses;
    }

    const data = await res.json();
    const documents = data.documents ?? [];

    const fetched = documents
      .map((doc) => {
        const id = doc.name?.split("/").pop() ?? "";
        const fields = doc.fields ?? {};

        const str = (key) => fields[key]?.stringValue ?? "";
        const bool = (key) => Boolean(fields[key]?.booleanValue);

        return {
          id,
          title: str("title") || id,
          description: str("description"),
          category: str("category") || undefined,
          duration: str("duration") || undefined,
          level: str("level") || undefined,
          featured: bool("featured"),
          status: str("status") || "active",
        };
      })
      .filter((c) => (c.status ?? "active") === "active");

    return fetched.length > 0 ? fetched : fallbackCourses;
  } catch (error) {
    return fallbackCourses;
  }
}

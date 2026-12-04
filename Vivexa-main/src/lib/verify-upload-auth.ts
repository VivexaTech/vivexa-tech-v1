import type { NextRequest } from "next/server";
import { isVivexaAdminConfigured } from "@/lib/firebase/admin";
import { verifyVivexaRequest } from "@/lib/firebase/verify-vivexa-request";

export async function verifyUploadToken(request: Request): Promise<boolean> {
  if (isVivexaAdminConfigured()) {
    try {
      await verifyVivexaRequest(request as NextRequest);
      return true;
    } catch {
      return false;
    }
  }

  // Fallback for local sandboxes where Admin SDK credentials are not present
  const header = request.headers.get("authorization");
  const token = header?.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token) return false;

  const apiKey =
    process.env.NEXT_PUBLIC_VIVEXA_FIREBASE_API_KEY?.trim() ||
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim();
  if (!apiKey) return false;

  try {
    const response = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken: token }),
      },
    );
    if (!response.ok) return false;
    const payload = (await response.json()) as { users?: unknown[] };
    return Array.isArray(payload.users) && payload.users.length > 0;
  } catch {
    return false;
  }
}

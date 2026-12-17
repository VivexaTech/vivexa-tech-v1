import { NextRequest, NextResponse } from "next/server";
import {
  extractBearerToken,
  getApiErrorResponsePayload,
} from "@/lib/firebase/verify-vivexa-request";
import { buildOrSyncSessionForToken } from "@/lib/unified-users-server";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    let token = "";
    try {
      token = extractBearerToken(request);
    } catch {
      const body = await request.json().catch(() => ({}));
      token = typeof body?.token === "string" ? body.token.trim() : "";
    }

    if (!token) {
      return NextResponse.json(
        { error: "Unauthorized: Missing Firebase ID token." },
        { status: 401 },
      );
    }

    const session = await buildOrSyncSessionForToken(token);
    return NextResponse.json(session, { status: 200 });
  } catch (err) {
    const { status, error, code } = getApiErrorResponsePayload(
      err,
      "Failed to establish unified session.",
    );
    return NextResponse.json(code ? { error, code } : { error }, { status });
  }
}

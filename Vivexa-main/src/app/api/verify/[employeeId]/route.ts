import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { resolvePublicVerificationById } from "@/lib/public-verify-server";

export const runtime = "nodejs";

type Params = { params: Promise<{ employeeId: string }> };

export async function GET(request: NextRequest, { params }: Params) {
  const ip = getClientIp(request);
  const limitResult = checkRateLimit(`public-verify:${ip}`, 40, 60_000);
  if (!limitResult.allowed) {
    const retryAfterSec = Math.max(
      1,
      Math.ceil((limitResult.resetAt - Date.now()) / 1000),
    );
    return NextResponse.json(
      { error: "Too many verification attempts. Please try again shortly." },
      {
        status: 429,
        headers: { "Retry-After": String(retryAfterSec) },
      },
    );
  }

  const { employeeId } = await params;
  const normalized = decodeURIComponent(employeeId).trim();
  if (!normalized) {
    return NextResponse.json({ error: "Invalid verification ID" }, { status: 400 });
  }

  try {
    const result = await resolvePublicVerificationById(normalized);
    if (result.status !== 200 || !result.data) {
      return NextResponse.json(
        {
          error: result.error || "not_found",
          ...(result.status === 503
            ? {
                message:
                  "Set Firebase Admin SDK environment variables on the host for server verification.",
              }
            : {}),
        },
        { status: result.status },
      );
    }

    return NextResponse.json(result.data, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("Verify API error:", error);
    const message = error instanceof Error ? error.message : "";
    const unauthenticated =
      message.includes("UNAUTHENTICATED") ||
      message.includes("invalid authentication credentials");
    return NextResponse.json(
      {
        error: unauthenticated
          ? "admin_credentials_invalid"
          : "verification_failed",
      },
      { status: 500 },
    );
  }
}

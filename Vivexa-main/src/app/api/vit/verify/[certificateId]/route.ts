import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { lookupVitCertificatePublic } from "@/lib/public-verify-server";

export const runtime = "nodejs";

type Params = { params: Promise<{ certificateId: string }> };

export async function GET(request: NextRequest, { params }: Params) {
  const ip = getClientIp(request);
  const limitResult = checkRateLimit(`vit-verify:${ip}`, 30, 60_000);
  if (!limitResult.allowed) {
    const retryAfterSec = Math.max(
      1,
      Math.ceil((limitResult.resetAt - Date.now()) / 1000),
    );
    return NextResponse.json(
      { error: "Too many verification attempts. Please wait and try again." },
      {
        status: 429,
        headers: { "Retry-After": String(retryAfterSec) },
      },
    );
  }

  try {
    const { certificateId } = await params;
    const cleanId = decodeURIComponent(certificateId).trim();
    if (!cleanId) {
      return NextResponse.json(
        { error: "Certificate ID is required." },
        { status: 400 },
      );
    }

    const res = await lookupVitCertificatePublic(cleanId);
    if (res.status !== 200 || !res.data) {
      return NextResponse.json(
        { error: res.error || "not_found" },
        { status: res.status },
      );
    }

    return NextResponse.json(res.data, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (err) {
    console.error("VIT Verify API error:", err);
    return NextResponse.json(
      { error: "Verification lookup failed." },
      { status: 500 },
    );
  }
}

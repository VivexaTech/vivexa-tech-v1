import { NextRequest, NextResponse } from "next/server";
import {
  getApiErrorResponsePayload,
  verifyVivexaModuleRequest,
} from "@/lib/firebase/verify-vivexa-request";
import { renderExistingInternshipCertificatePdf } from "@/lib/internship-letter-server";

export const runtime = "nodejs";

type Params = { params: Promise<{ certificateId: string }> };

export async function GET(request: NextRequest, { params }: Params) {
  try {
    const { actor } = await verifyVivexaModuleRequest(
      request,
      "employees",
      "view",
    );
    const { certificateId } = await params;
    const cleanId = decodeURIComponent(certificateId).trim().toUpperCase();

    const modeParam = request.nextUrl.searchParams.get("mode");
    const dispositionParam = request.nextUrl.searchParams.get("disposition");
    const mode = modeParam === "reissue" ? "reissue" : "download";
    const disposition = dispositionParam === "inline" ? "inline" : "attachment";

    const { pdfBytes, usedLetterhead } =
      await renderExistingInternshipCertificatePdf(cleanId, {
        email: actor.email,
        displayName: actor.displayName,
        mode,
      });

    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `${disposition}; filename="${cleanId}.pdf"`,
        "X-Letterhead-Applied": usedLetterhead ? "true" : "false",
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    const { status, error } = getApiErrorResponsePayload(
      err,
      "Failed to generate internship certificate PDF.",
    );
    return NextResponse.json({ error }, { status });
  }
}

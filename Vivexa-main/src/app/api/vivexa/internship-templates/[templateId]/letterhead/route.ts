import { NextRequest, NextResponse } from "next/server";
import {
  getApiErrorResponsePayload,
  verifyVivexaModuleRequest,
} from "@/lib/firebase/verify-vivexa-request";
import {
  getInternshipTemplateById,
  resolveLetterheadBytesForTemplate,
} from "@/lib/internship-letter-server";

export const runtime = "nodejs";

type Params = { params: Promise<{ templateId: string }> };

export async function GET(request: NextRequest, { params }: Params) {
  try {
    await verifyVivexaModuleRequest(request, "employees", "view");
    const { templateId } = await params;
    const cleanId = decodeURIComponent(templateId).trim();
    const template = await getInternshipTemplateById(cleanId);
    if (!template) {
      return NextResponse.json({ error: "Template not found." }, { status: 404 });
    }

    const resolved = await resolveLetterheadBytesForTemplate(template);
    if (!resolved.exists || !resolved.bytes) {
      return NextResponse.json(
        { error: "No letterhead PDF configured for this template." },
        { status: 404 },
      );
    }

    return new NextResponse(Buffer.from(resolved.bytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    const { status, error } = getApiErrorResponsePayload(
      err,
      "Failed to load template letterhead PDF.",
    );
    return NextResponse.json({ error }, { status });
  }
}

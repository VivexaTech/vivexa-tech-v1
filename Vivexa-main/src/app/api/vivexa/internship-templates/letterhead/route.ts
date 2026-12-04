import { NextRequest, NextResponse } from "next/server";
import {
  getApiErrorResponsePayload,
  verifyVivexaModuleRequest,
} from "@/lib/firebase/verify-vivexa-request";
import {
  assertAuthorizedTemplateEditor,
  uploadTemplateLetterheadPdf,
} from "@/lib/internship-letter-server";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const { actor, resolved } = await verifyVivexaModuleRequest(
      request,
      "employees",
      "write",
    );
    assertAuthorizedTemplateEditor(actor, resolved);

    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof Blob)) {
      return NextResponse.json(
        { error: "Please select a PDF letterhead file." },
        { status: 400 },
      );
    }

    const fileName =
      "name" in file && typeof file.name === "string"
        ? file.name
        : "custom-letterhead.pdf";
    const bytes = new Uint8Array(await file.arrayBuffer());
    const uploaded = await uploadTemplateLetterheadPdf(bytes, fileName);

    return NextResponse.json(uploaded, { status: 200 });
  } catch (err) {
    const { status, error } = getApiErrorResponsePayload(
      err,
      "Failed to process letterhead PDF upload.",
    );
    return NextResponse.json({ error }, { status });
  }
}

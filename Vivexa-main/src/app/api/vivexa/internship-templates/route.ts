import { NextRequest, NextResponse } from "next/server";
import {
  getApiErrorResponsePayload,
  verifyVivexaModuleRequest,
} from "@/lib/firebase/verify-vivexa-request";
import {
  assertAuthorizedTemplateEditor,
  createInternshipTemplate,
  isSafeHttpsUrl,
  listInternshipTemplates,
  readOfficialLetterheadPdfBytes,
  resetInternshipTemplateToDefault,
  saveInternshipTemplate,
} from "@/lib/internship-letter-server";
import type { InternshipLetterTemplate } from "@/types/internship-certificate";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    await verifyVivexaModuleRequest(request, "employees", "view");
    const [templates, letterhead] = await Promise.all([
      listInternshipTemplates(),
      readOfficialLetterheadPdfBytes(),
    ]);
    const defaultTemplate =
      templates.find((t) => t.isDefault) || templates[0];

    return NextResponse.json(
      {
        templates,
        defaultTemplateId: defaultTemplate?.id || "default",
        template: defaultTemplate,
        letterheadExists: letterhead.exists,
      },
      { status: 200 },
    );
  } catch (err) {
    const { status, error } = getApiErrorResponsePayload(
      err,
      "Failed to load internship letter templates.",
    );
    return NextResponse.json({ error }, { status });
  }
}

export async function POST(request: NextRequest) {
  try {
    const { actor, resolved } = await verifyVivexaModuleRequest(
      request,
      "employees",
      "write",
    );
    assertAuthorizedTemplateEditor(actor, resolved);

    const body = (await request.json()) as {
      name?: string;
      duplicateFromId?: string;
      setAsDefault?: boolean;
    };

    const created = await createInternshipTemplate(
      {
        name: String(body.name || ""),
        duplicateFromId: body.duplicateFromId,
        setAsDefault: body.setAsDefault,
      },
      {
        uid: actor.uid,
        email: actor.email,
        displayName: actor.displayName,
      },
    );
    const templates = await listInternshipTemplates();

    return NextResponse.json(
      { template: created, templates },
      { status: 201 },
    );
  } catch (err) {
    const { status, error } = getApiErrorResponsePayload(
      err,
      "Failed to create internship letter template.",
    );
    return NextResponse.json({ error }, { status });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const { actor, resolved } = await verifyVivexaModuleRequest(
      request,
      "employees",
      "write",
    );
    assertAuthorizedTemplateEditor(actor, resolved);

    const body = (await request.json()) as Partial<InternshipLetterTemplate> & {
      resetToDefault?: boolean;
    };

    if (body.resetToDefault === true) {
      const restored = await resetInternshipTemplateToDefault(
        {
          uid: actor.uid,
          email: actor.email,
          displayName: actor.displayName,
        },
        body.id,
      );
      const [templates, letterhead] = await Promise.all([
        listInternshipTemplates(),
        readOfficialLetterheadPdfBytes(),
      ]);
      return NextResponse.json(
        {
          template: restored,
          templates,
          letterheadExists: letterhead.exists,
        },
        { status: 200 },
      );
    }

    if (
      body.signatureArea?.signatureImageUrl &&
      !isSafeHttpsUrl(body.signatureArea.signatureImageUrl)
    ) {
      return NextResponse.json(
        { error: "Signature image URL must be a valid https:// URL." },
        { status: 400 },
      );
    }

    const updated = await saveInternshipTemplate(
      body,
      {
        uid: actor.uid,
        email: actor.email,
        displayName: actor.displayName,
      },
      body.id,
    );
    const [templates, letterhead] = await Promise.all([
      listInternshipTemplates(),
      readOfficialLetterheadPdfBytes(),
    ]);

    return NextResponse.json(
      {
        template: updated,
        templates,
        letterheadExists: letterhead.exists,
      },
      { status: 200 },
    );
  } catch (err) {
    const { status, error } = getApiErrorResponsePayload(
      err,
      "Failed to save internship letter template.",
    );
    return NextResponse.json({ error }, { status });
  }
}

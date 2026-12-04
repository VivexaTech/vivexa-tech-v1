import { NextRequest, NextResponse } from "next/server";
import {
  getApiErrorResponsePayload,
  verifyVivexaModuleRequest,
} from "@/lib/firebase/verify-vivexa-request";
import {
  assertAuthorizedTemplateEditor,
  deleteInternshipTemplate,
  getInternshipTemplateById,
  isSafeHttpsUrl,
  listInternshipTemplates,
  resetInternshipTemplateToDefault,
  saveInternshipTemplate,
  setDefaultInternshipTemplate,
} from "@/lib/internship-letter-server";
import type { InternshipLetterTemplate } from "@/types/internship-certificate";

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
    return NextResponse.json({ template }, { status: 200 });
  } catch (err) {
    const { status, error } = getApiErrorResponsePayload(
      err,
      "Failed to load template.",
    );
    return NextResponse.json({ error }, { status });
  }
}

export async function PUT(request: NextRequest, { params }: Params) {
  try {
    const { actor, resolved } = await verifyVivexaModuleRequest(
      request,
      "employees",
      "write",
    );
    assertAuthorizedTemplateEditor(actor, resolved);

    const { templateId } = await params;
    const cleanId = decodeURIComponent(templateId).trim();
    const body = (await request.json()) as Partial<InternshipLetterTemplate>;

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
      cleanId,
    );
    const templates = await listInternshipTemplates();

    return NextResponse.json(
      { template: updated, templates },
      { status: 200 },
    );
  } catch (err) {
    const { status, error } = getApiErrorResponsePayload(
      err,
      "Failed to update template.",
    );
    return NextResponse.json({ error }, { status });
  }
}

export async function PATCH(request: NextRequest, { params }: Params) {
  try {
    const { actor, resolved } = await verifyVivexaModuleRequest(
      request,
      "employees",
      "write",
    );
    assertAuthorizedTemplateEditor(actor, resolved);

    const { templateId } = await params;
    const cleanId = decodeURIComponent(templateId).trim();
    const body = (await request.json().catch(() => ({}))) as {
      action?: "setDefault" | "resetDefault";
    };

    const template =
      body.action === "resetDefault"
        ? await resetInternshipTemplateToDefault(
            {
              uid: actor.uid,
              email: actor.email,
              displayName: actor.displayName,
            },
            cleanId,
          )
        : await setDefaultInternshipTemplate(cleanId, {
            uid: actor.uid,
            email: actor.email,
            displayName: actor.displayName,
          });
    const templates = await listInternshipTemplates();

    return NextResponse.json(
      { template, templates },
      { status: 200 },
    );
  } catch (err) {
    const { status, error } = getApiErrorResponsePayload(
      err,
      "Failed to update template defaults.",
    );
    return NextResponse.json({ error }, { status });
  }
}

export async function DELETE(request: NextRequest, { params }: Params) {
  try {
    const { actor, resolved } = await verifyVivexaModuleRequest(
      request,
      "employees",
      "delete",
    );
    assertAuthorizedTemplateEditor(actor, resolved);

    const { templateId } = await params;
    const cleanId = decodeURIComponent(templateId).trim();
    const deleted = await deleteInternshipTemplate(cleanId, {
      uid: actor.uid,
      email: actor.email,
      displayName: actor.displayName,
    });
    const templates = await listInternshipTemplates();

    return NextResponse.json({ ...deleted, templates }, { status: 200 });
  } catch (err) {
    const { status, error } = getApiErrorResponsePayload(
      err,
      "Failed to delete template.",
    );
    return NextResponse.json({ error }, { status });
  }
}

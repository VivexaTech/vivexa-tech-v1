import { NextRequest, NextResponse } from "next/server";
import {
  ApiAuthError,
  getApiErrorResponsePayload,
  verifyVivexaModuleRequest,
} from "@/lib/firebase/verify-vivexa-request";
import {
  checkInternshipCertificateIdAvailability,
  issueInternshipCertificate,
  type IssueInternshipCertificateInput,
} from "@/lib/internship-letter-server";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    await verifyVivexaModuleRequest(request, "employees", "write");
    const issueDate = request.nextUrl.searchParams.get("issueDate") || undefined;
    const certificateIdParam = request.nextUrl.searchParams.get("certificateId");
    const result = await checkInternshipCertificateIdAvailability({
      issueDate,
      certificateId:
        certificateIdParam !== null ? certificateIdParam : undefined,
    });
    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    const { status, error } = getApiErrorResponsePayload(
      err,
      "Failed to check certificate ID availability.",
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

    const body = (await request.json()) as IssueInternshipCertificateInput;

    if (body.mode === "correction") {
      const canCorrect =
        actor.isPrimarySuperAdmin ||
        actor.isGlobalSuperAdmin ||
        actor.isSuperAdmin ||
        resolved.employees === "full" ||
        Boolean(actor.capabilities?.canApprove);
      if (!canCorrect) {
        throw new ApiAuthError(
          403,
          "Forbidden: Correction replacements require Full Employee access or Super Admin authorization.",
        );
      }
    }

    const result = await issueInternshipCertificate(body, {
      uid: actor.uid,
      email: actor.email,
      displayName: actor.displayName,
    });

    return NextResponse.json(result, { status: result.alreadyIssued ? 200 : 201 });
  } catch (err) {
    const { status, error } = getApiErrorResponsePayload(
      err,
      "Failed to issue internship completion letter.",
    );
    return NextResponse.json({ error }, { status });
  }
}

import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { getAdminDb, isVivexaAdminConfigured } from "@/lib/firebase/admin";
import {
  ApiAuthError,
  getApiErrorResponsePayload,
  verifyVivexaModuleRequest,
} from "@/lib/firebase/verify-vivexa-request";
import { INTERNSHIP_CERTIFICATES_COLLECTION } from "@/lib/unified-constants";
import { deleteInternshipCertificate } from "@/lib/internship-letter-server";
import type {
  CertificateReissueLogEntry,
  InternshipCertificateRecord,
} from "@/types/internship-certificate";

export const runtime = "nodejs";

type Params = { params: Promise<{ certificateId: string }> };

export async function GET(request: NextRequest, { params }: Params) {
  try {
    await verifyVivexaModuleRequest(request, "employees", "view");
    if (!isVivexaAdminConfigured()) {
      return NextResponse.json(
        { error: "Vivexa Firebase Admin SDK is not configured." },
        { status: 503 },
      );
    }
    const db = getAdminDb();
    if (!db) {
      return NextResponse.json(
        { error: "Vivexa Firestore Admin unavailable." },
        { status: 503 },
      );
    }

    const { certificateId } = await params;
    const cleanId = decodeURIComponent(certificateId).trim().toUpperCase();
    const snap = await db
      .collection(INTERNSHIP_CERTIFICATES_COLLECTION)
      .doc(cleanId)
      .get();
    if (!snap.exists) {
      return NextResponse.json(
        { error: "Certificate not found." },
        { status: 404 },
      );
    }

    return NextResponse.json({ certificate: snap.data() }, { status: 200 });
  } catch (err) {
    const { status, error } = getApiErrorResponsePayload(
      err,
      "Failed to load internship certificate.",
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

    const canModifyStatus =
      actor.isPrimarySuperAdmin ||
      actor.isGlobalSuperAdmin ||
      actor.isSuperAdmin ||
      resolved.employees === "full";
    if (!canModifyStatus) {
      throw new ApiAuthError(
        403,
        "Forbidden: Full access or Super Admin privileges required to change certificate status.",
      );
    }

    if (!isVivexaAdminConfigured()) {
      return NextResponse.json(
        { error: "Vivexa Firebase Admin SDK is not configured." },
        { status: 503 },
      );
    }
    const db = getAdminDb();
    if (!db) {
      return NextResponse.json(
        { error: "Vivexa Firestore Admin unavailable." },
        { status: 503 },
      );
    }

    const { certificateId } = await params;
    const cleanId = decodeURIComponent(certificateId).trim().toUpperCase();
    const body = (await request.json()) as {
      action?: "revoke" | "restore";
      reason?: string;
    };

    const ref = db.collection(INTERNSHIP_CERTIFICATES_COLLECTION).doc(cleanId);
    const snap = await ref.get();
    if (!snap.exists) {
      return NextResponse.json(
        { error: "Certificate not found." },
        { status: 404 },
      );
    }

    const data = snap.data() as InternshipCertificateRecord;
    if (data.status === "deleted") {
      return NextResponse.json(
        {
          error:
            "Deleted certificates are permanently invalidated and cannot be modified or restored.",
        },
        { status: 409 },
      );
    }
    if (data.status === "superseded") {
      return NextResponse.json(
        {
          error:
            "Superseded certificates cannot be altered directly; inspect the replacement certificate instead.",
        },
        { status: 409 },
      );
    }

    const nextStatus = body.action === "revoke" ? "revoked" : "valid";
    const entry: CertificateReissueLogEntry = {
      action: nextStatus === "revoked" ? "revoked" : "reissued",
      byEmail: actor.email,
      byName: actor.displayName,
      at: new Date().toISOString(),
      note: body.reason?.trim() || undefined,
    };

    await ref.update({
      status: nextStatus,
      reissueHistory: [
        ...(Array.isArray(data.reissueHistory) ? data.reissueHistory : []),
        entry,
      ],
    });

    await db.collection("audit_logs").add({
      actorId: actor.uid,
      actorName: actor.displayName,
      actorEmail: actor.email,
      action:
        nextStatus === "revoked"
          ? "internship_certificate.revoke"
          : "internship_certificate.restore",
      module: "employees",
      resourceType: "internship_certificate",
      resourceId: cleanId,
      details: { reason: body.reason || null },
      timestamp: FieldValue.serverTimestamp(),
    });

    return NextResponse.json(
      { certificate: { ...data, status: nextStatus } },
      { status: 200 },
    );
  } catch (err) {
    const { status, error } = getApiErrorResponsePayload(
      err,
      "Failed to update certificate status.",
    );
    return NextResponse.json({ error }, { status });
  }
}

export async function DELETE(request: NextRequest, { params }: Params) {
  try {
    const { actor } = await verifyVivexaModuleRequest(
      request,
      "employees",
      "delete",
    );

    const { certificateId } = await params;
    const cleanId = decodeURIComponent(certificateId).trim().toUpperCase();
    const body = (await request.json().catch(() => ({}))) as {
      reason?: string;
    };

    const deletedCertificate = await deleteInternshipCertificate(
      cleanId,
      {
        uid: actor.uid,
        email: actor.email,
        displayName: actor.displayName,
      },
      body.reason,
    );

    return NextResponse.json(
      { certificate: deletedCertificate },
      { status: 200 },
    );
  } catch (err) {
    const { status, error } = getApiErrorResponsePayload(
      err,
      "Failed to delete internship certificate.",
    );
    return NextResponse.json({ error }, { status });
  }
}

import { NextRequest, NextResponse } from "next/server";
import { getAdminDb, isVivexaAdminConfigured } from "@/lib/firebase/admin";
import {
  getApiErrorResponsePayload,
  verifyVivexaModuleRequest,
} from "@/lib/firebase/verify-vivexa-request";
import { INTERNSHIP_CERTIFICATES_COLLECTION } from "@/lib/unified-constants";
import type { InternshipCertificateRecord } from "@/types/internship-certificate";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    await verifyVivexaModuleRequest(request, "employees", "view");
    if (!isVivexaAdminConfigured()) {
      return NextResponse.json(
        {
          error:
            "Server configuration error: Vivexa Firebase Admin SDK is not configured.",
        },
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

    const internUid = request.nextUrl.searchParams.get("internUid")?.trim();
    const colRef = db.collection(INTERNSHIP_CERTIFICATES_COLLECTION);
    const snap = internUid
      ? await colRef.where("internUid", "==", internUid).get()
      : await colRef.get();

    const records = snap.docs
      .map((doc) => doc.data() as InternshipCertificateRecord)
      .sort((a, b) =>
        String(b.createdAt || "").localeCompare(String(a.createdAt || "")),
      );

    return NextResponse.json({ certificates: records }, { status: 200 });
  } catch (err) {
    const { status, error } = getApiErrorResponsePayload(
      err,
      "Failed to load internship certificates.",
    );
    return NextResponse.json({ error }, { status });
  }
}

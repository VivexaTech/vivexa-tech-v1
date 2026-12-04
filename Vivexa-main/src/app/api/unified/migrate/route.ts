import { NextRequest, NextResponse } from "next/server";
import {
  getApiErrorResponsePayload,
  verifyUnifiedSuperAdminRequest,
} from "@/lib/firebase/verify-vivexa-request";
import { migrateExistingUsersToUnified } from "@/lib/unified-users-server";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const actor = await verifyUnifiedSuperAdminRequest(request);
    const summary = await migrateExistingUsersToUnified({
      uid: actor.uid,
      email: actor.email,
      displayName: actor.displayName,
    });
    return NextResponse.json({ success: true, ...summary }, { status: 200 });
  } catch (err) {
    const { status, error } = getApiErrorResponsePayload(
      err,
      "Migration failed.",
    );
    return NextResponse.json({ error }, { status });
  }
}

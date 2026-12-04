import { NextRequest, NextResponse } from "next/server";
import {
  getApiErrorResponsePayload,
  verifyUnifiedSuperAdminRequest,
} from "@/lib/firebase/verify-vivexa-request";
import {
  listUnifiedUsers,
  upsertUnifiedUser,
} from "@/lib/unified-users-server";
import type { UnifiedUserUpsertInput } from "@/types/unified-auth";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    await verifyUnifiedSuperAdminRequest(request);
    const users = await listUnifiedUsers();
    return NextResponse.json({ users }, { status: 200 });
  } catch (err) {
    const { status, error } = getApiErrorResponsePayload(
      err,
      "Failed to load unified users.",
    );
    return NextResponse.json({ error }, { status });
  }
}

export async function POST(request: NextRequest) {
  try {
    const actor = await verifyUnifiedSuperAdminRequest(request);
    const body = (await request.json()) as UnifiedUserUpsertInput;

    const result = await upsertUnifiedUser(body, {
      uid: actor.uid,
      email: actor.email,
      displayName: actor.displayName,
    });

    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    const { status, error } = getApiErrorResponsePayload(
      err,
      "Failed to create or update unified user.",
    );
    return NextResponse.json({ error }, { status });
  }
}

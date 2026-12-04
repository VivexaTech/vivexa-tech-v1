import { NextRequest, NextResponse } from "next/server";
import {
  getApiErrorResponsePayload,
  verifyUnifiedSuperAdminRequest,
} from "@/lib/firebase/verify-vivexa-request";
import {
  deleteUnifiedUser,
  getUnifiedUserByEmail,
  normalizeEmail,
  removeUnifiedUserOrgMembership,
  setUnifiedUserStatus,
  upsertUnifiedUser,
} from "@/lib/unified-users-server";
import type { UserStatus } from "@/types/auth";
import type { OrganizationKey } from "@/lib/unified-constants";
import type { UnifiedUserUpsertInput } from "@/types/unified-auth";

export const runtime = "nodejs";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ userId: string }> },
) {
  try {
    await verifyUnifiedSuperAdminRequest(request);
    const { userId } = await context.params;
    const email = normalizeEmail(decodeURIComponent(userId));
    const user = await getUnifiedUserByEmail(email);
    if (!user) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }
    return NextResponse.json({ user }, { status: 200 });
  } catch (err) {
    const { status, error } = getApiErrorResponsePayload(
      err,
      "Failed to inspect unified user.",
    );
    return NextResponse.json({ error }, { status });
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ userId: string }> },
) {
  try {
    const actor = await verifyUnifiedSuperAdminRequest(request);
    const { userId } = await context.params;
    const targetEmail = normalizeEmail(decodeURIComponent(userId));
    const body = (await request.json()) as Record<string, unknown>;

    const actorInfo = {
      uid: actor.uid,
      email: actor.email,
      displayName: actor.displayName,
    };

    if (body.action === "set_status") {
      const nextStatus = String(body.status || "") as UserStatus;
      if (!["active", "inactive", "suspended", "revoked"].includes(nextStatus)) {
        return NextResponse.json({ error: "Invalid status." }, { status: 400 });
      }
      const user = await setUnifiedUserStatus(targetEmail, nextStatus, actorInfo);
      return NextResponse.json({ user }, { status: 200 });
    }

    if (body.action === "remove_org") {
      const org = String(body.organization || "") as OrganizationKey;
      if (org !== "vivexa" && org !== "vit") {
        return NextResponse.json(
          { error: "Invalid organization key." },
          { status: 400 },
        );
      }
      const user = await removeUnifiedUserOrgMembership(
        targetEmail,
        org,
        actorInfo,
      );
      return NextResponse.json({ user }, { status: 200 });
    }

    const upsertInput: UnifiedUserUpsertInput = {
      ...(body as unknown as UnifiedUserUpsertInput),
      email: targetEmail,
    };
    const result = await upsertUnifiedUser(upsertInput, actorInfo);
    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    const { status, error } = getApiErrorResponsePayload(
      err,
      "Failed to update unified user.",
    );
    return NextResponse.json({ error }, { status });
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ userId: string }> },
) {
  try {
    const actor = await verifyUnifiedSuperAdminRequest(request);
    const { userId } = await context.params;
    const targetEmail = normalizeEmail(decodeURIComponent(userId));

    await deleteUnifiedUser(targetEmail, {
      uid: actor.uid,
      email: actor.email,
      displayName: actor.displayName,
    });
    return NextResponse.json({ deleted: true, email: targetEmail }, { status: 200 });
  } catch (err) {
    const { status, error } = getApiErrorResponsePayload(
      err,
      "Failed to delete unified user.",
    );
    return NextResponse.json({ error }, { status });
  }
}

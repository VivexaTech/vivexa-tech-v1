import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { ADMIN_USERS_COLLECTION } from "@/lib/constants";
import {
  getAdminAuth,
  getAdminDb,
  isVivexaAdminConfigured,
} from "@/lib/firebase/admin";
import {
  getApiErrorResponsePayload,
  verifyVivexaSuperAdminRequest,
} from "@/lib/firebase/verify-vivexa-request";
import {
  isPrimarySuperAdminEmail,
  UNIFIED_USERS_COLLECTION,
} from "@/lib/unified-constants";
import type { UserStatus } from "@/types/auth";

export const runtime = "nodejs";

type Params = { params: Promise<{ userId: string }> };

export async function PATCH(request: NextRequest, { params }: Params) {
  try {
    const performer = await verifyVivexaSuperAdminRequest(request);
    if (!isVivexaAdminConfigured()) {
      return NextResponse.json(
        { error: "Vivexa Firebase Admin SDK is not configured." },
        { status: 503 },
      );
    }

    const db = getAdminDb();
    const auth = getAdminAuth();
    if (!db || !auth) {
      return NextResponse.json(
        { error: "Admin services unavailable." },
        { status: 503 },
      );
    }

    const { userId } = await params;
    const uid = decodeURIComponent(userId);
    const body = (await request.json()) as Record<string, unknown>;

    const userRef = db.collection(ADMIN_USERS_COLLECTION).doc(uid);
    const snap = await userRef.get();
    if (!snap.exists) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    const existing = snap.data() as Record<string, unknown>;
    const targetEmail = String(existing.email || "").trim().toLowerCase();

    if (isPrimarySuperAdminEmail(targetEmail)) {
      if (
        (typeof body.status === "string" && body.status !== "active") ||
        body.isSuperAdmin === false
      ) {
        return NextResponse.json(
          {
            error:
              "Primary Super Admin account cannot be demoted, suspended, or deactivated.",
          },
          { status: 403 },
        );
      }
    }

    if (uid === performer.uid && typeof body.status === "string" && body.status !== "active") {
      return NextResponse.json(
        { error: "You cannot suspend or deactivate your own account." },
        { status: 400 },
      );
    }

    const nextStatus: UserStatus =
      typeof body.status === "string"
        ? (body.status as UserStatus)
        : ((existing.status as UserStatus) || "active");
    const nextSuperAdmin =
      typeof body.isSuperAdmin === "boolean"
        ? body.isSuperAdmin
        : Boolean(existing.isSuperAdmin);
    const nextDisplayName =
      typeof body.displayName === "string" && body.displayName.trim()
        ? body.displayName.trim()
        : String(existing.displayName || targetEmail);
    const nextDepartments = Array.isArray(body.departments)
      ? body.departments.map(String)
      : Array.isArray(existing.departments)
        ? existing.departments.map(String)
        : [];
    const nextPermissions =
      body.permissions && typeof body.permissions === "object"
        ? body.permissions
        : existing.permissions || {};
    const nextCapabilities =
      body.capabilities && typeof body.capabilities === "object"
        ? body.capabilities
        : existing.capabilities || {};

    await userRef.update({
      displayName: nextDisplayName,
      jobTitle:
        typeof body.jobTitle === "string"
          ? body.jobTitle.trim() || null
          : existing.jobTitle || null,
      departments: nextDepartments,
      reportingManagerId:
        typeof body.reportingManagerId === "string"
          ? body.reportingManagerId || null
          : existing.reportingManagerId || null,
      status: nextStatus,
      isSuperAdmin: nextSuperAdmin,
      permissions: nextPermissions,
      capabilities: nextCapabilities,
      updatedAt: FieldValue.serverTimestamp(),
    });

    const isActive = nextStatus === "active";
    try {
      await auth.updateUser(uid, {
        disabled: !isActive,
        displayName: nextDisplayName,
      });
      if (!isActive) {
        await auth.revokeRefreshTokens(uid);
      }
    } catch {
      // Auth record might not match doc id in legacy records; try by email
      if (targetEmail) {
        const authUser = await auth.getUserByEmail(targetEmail).catch(() => null);
        if (authUser) {
          await auth.updateUser(authUser.uid, {
            disabled: !isActive,
            displayName: nextDisplayName,
          });
          if (!isActive) {
            await auth.revokeRefreshTokens(authUser.uid);
          }
        }
      }
    }

    if (targetEmail) {
      const unifiedRef = db.collection(UNIFIED_USERS_COLLECTION).doc(targetEmail);
      const unifiedSnap = await unifiedRef.get();
      if (unifiedSnap.exists) {
        const uData = unifiedSnap.data() as Record<string, unknown>;
        const orgs = (uData.organizations as Record<string, unknown>) || {};
        const vitOrg = (orgs.vit as Record<string, unknown>) || {};
        const hasVit = Boolean(vitOrg.enabled);

        await unifiedRef.set(
          {
            displayName: nextDisplayName,
            ...(!hasVit ? { status: nextStatus } : {}),
            organizations: {
              ...orgs,
              vivexa: {
                ...((orgs.vivexa as Record<string, unknown>) || {}),
                enabled: isActive,
                isSuperAdmin: nextSuperAdmin,
                departments: nextDepartments,
                permissions: nextPermissions,
                capabilities: nextCapabilities,
              },
            },
            updatedAt: new Date().toISOString(),
          },
          { merge: true },
        );
      }
    }

    await db.collection("audit_logs").add({
      actorId: performer.uid,
      actorName: performer.displayName,
      actorEmail: performer.email,
      action:
        typeof body.status === "string" && body.status !== existing.status
          ? "user.status_change"
          : "user.update",
      module: "users",
      resourceType: "user",
      resourceId: uid,
      resourceName: nextDisplayName,
      details: { status: nextStatus, isSuperAdmin: nextSuperAdmin },
      timestamp: FieldValue.serverTimestamp(),
    });

    return NextResponse.json({ success: true, uid, status: nextStatus });
  } catch (err) {
    const { status, error } = getApiErrorResponsePayload(
      err,
      "Failed to update user",
    );
    return NextResponse.json({ error }, { status });
  }
}

export async function DELETE(request: NextRequest, { params }: Params) {
  try {
    const performer = await verifyVivexaSuperAdminRequest(request);
    if (!isVivexaAdminConfigured()) {
      return NextResponse.json(
        { error: "Vivexa Firebase Admin SDK is not configured." },
        { status: 503 },
      );
    }

    const db = getAdminDb();
    const auth = getAdminAuth();
    if (!db || !auth) {
      return NextResponse.json(
        { error: "Admin services unavailable." },
        { status: 503 },
      );
    }

    const { userId } = await params;
    const uid = decodeURIComponent(userId);
    if (uid === performer.uid) {
      return NextResponse.json(
        { error: "You cannot remove your own account." },
        { status: 400 },
      );
    }

    const userRef = db.collection(ADMIN_USERS_COLLECTION).doc(uid);
    const snap = await userRef.get();
    if (!snap.exists) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    const existing = snap.data() as Record<string, unknown>;
    const targetEmail = String(existing.email || "").trim().toLowerCase();
    if (isPrimarySuperAdminEmail(targetEmail)) {
      return NextResponse.json(
        { error: "Primary Super Admin account cannot be removed." },
        { status: 403 },
      );
    }

    await userRef.delete();

    try {
      await auth.updateUser(uid, { disabled: true });
      await auth.revokeRefreshTokens(uid);
    } catch {
      // ignore if missing
    }

    if (targetEmail) {
      const unifiedRef = db.collection(UNIFIED_USERS_COLLECTION).doc(targetEmail);
      const uSnap = await unifiedRef.get();
      if (uSnap.exists) {
        const uData = uSnap.data() as Record<string, unknown>;
        const orgs = (uData.organizations as Record<string, unknown>) || {};
        const hasVit = Boolean((orgs.vit as Record<string, unknown>)?.enabled);
        if (hasVit) {
          await unifiedRef.set(
            {
              organizations: {
                ...orgs,
                vivexa: {
                  ...((orgs.vivexa as Record<string, unknown>) || {}),
                  enabled: false,
                  isSuperAdmin: false,
                },
              },
              updatedAt: new Date().toISOString(),
            },
            { merge: true },
          );
        } else {
          await unifiedRef.delete();
        }
      }
    }

    await db.collection("audit_logs").add({
      actorId: performer.uid,
      actorName: performer.displayName,
      actorEmail: performer.email,
      action: "user.delete",
      module: "users",
      resourceType: "user",
      resourceId: uid,
      resourceName: String(existing.displayName || targetEmail || uid),
      timestamp: FieldValue.serverTimestamp(),
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    const { status, error } = getApiErrorResponsePayload(
      err,
      "Failed to delete user",
    );
    return NextResponse.json({ error }, { status });
  }
}

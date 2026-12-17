import { NextRequest } from "next/server";
import { getAdminDb, isAdminConfigured } from "@/lib/vit/firebaseAdmin";
import {
  getAdminDb as getVivexaAdminDb,
  isVivexaAdminConfigured,
} from "@/lib/firebase/admin";
import { verifyFirebaseProjectToken } from "@/lib/firebase/token-verification";
import { ApiAuthError } from "@/lib/firebase/api-auth-error";
import {
  isPrimarySuperAdminEmail,
  PRIMARY_SUPER_ADMIN_EMAIL,
  UNIFIED_USERS_COLLECTION,
  VIT_ALL_PERMISSIONS,
} from "@/lib/unified-constants";
import { hasPermission } from "@/lib/vit/rbac";
import type { Permission } from "@/types/rbac";

export class VitAuthError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "VitAuthError";
  }
}

export async function verifyAdminRequest(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    throw new VitAuthError(401, "Unauthorized");
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new VitAuthError(401, "Unauthorized");
  }

  if (!isAdminConfigured()) {
    throw new VitAuthError(
      503,
      "Server configuration error: Firebase Admin SDK not set up.",
    );
  }

  let decoded;
  try {
    ({ decoded } = await verifyFirebaseProjectToken(token, {
      allowVivexa: false,
      allowVit: true,
    }));
  } catch (err) {
    if (err instanceof ApiAuthError) {
      throw new VitAuthError(err.status, err.message);
    }
    throw new VitAuthError(
      401,
      `Unauthorized: ${err instanceof Error ? err.message : "Invalid token"}`,
    );
  }

  const rawEmail = decoded.email?.trim();
  if (!rawEmail) throw new VitAuthError(401, "Unauthorized");
  const emailLower = rawEmail.toLowerCase();
  const isPrimary = isPrimarySuperAdminEmail(emailLower);

  let unifiedVitConfig: {
    role?: string;
    roleLabel?: string;
    permissions?: Permission[];
    assignedBatchIds?: string[];
    staffId?: string;
    displayName?: string;
  } | null = null;

  if (isVivexaAdminConfigured()) {
    const vivexaDb = getVivexaAdminDb();
    if (vivexaDb) {
      const unifiedSnap = await vivexaDb
        .collection(UNIFIED_USERS_COLLECTION)
        .doc(emailLower)
        .get();
      if (unifiedSnap.exists) {
        const uData = unifiedSnap.data() as Record<string, unknown>;
        const isGlobalSuper = Boolean(uData.isGlobalSuperAdmin) || isPrimary;
        if (!isPrimary && uData.status !== "active") {
          throw new VitAuthError(403, "Forbidden: Account is suspended or inactive");
        }
        const orgs = (uData.organizations as Record<string, unknown>) || {};
        const vitOrg = (orgs.vit as Record<string, unknown>) || {};
        if (!isPrimary && !isGlobalSuper && !Boolean(vitOrg.enabled)) {
          throw new VitAuthError(
            403,
            "Forbidden: User does not have access to Vivexa Institute of Technology",
          );
        }
        unifiedVitConfig = {
          role: isGlobalSuper
            ? "Super Admin"
            : typeof vitOrg.role === "string"
              ? vitOrg.role
              : "Admin",
          roleLabel:
            typeof vitOrg.roleLabel === "string" ? vitOrg.roleLabel : undefined,
          permissions: Array.isArray(vitOrg.permissions)
            ? (vitOrg.permissions as Permission[])
            : undefined,
          assignedBatchIds: Array.isArray(vitOrg.assignedBatchIds)
            ? vitOrg.assignedBatchIds.map(String)
            : undefined,
          staffId: typeof vitOrg.staffId === "string" ? vitOrg.staffId : undefined,
          displayName:
            typeof uData.displayName === "string" ? uData.displayName : undefined,
        };
      }
    }
  }

  const db = getAdminDb();
  let userData: Record<string, unknown> | null = null;

  const byIdSnap = await db.collection("users").doc(emailLower).get();
  if (byIdSnap.exists) {
    userData = byIdSnap.data() as Record<string, unknown>;
  } else {
    const byLowerSnap = await db
      .collection("users")
      .where("email", "==", emailLower)
      .limit(1)
      .get();
    if (!byLowerSnap.empty) {
      userData = byLowerSnap.docs[0].data() as Record<string, unknown>;
    } else if (rawEmail !== emailLower) {
      const byRawSnap = await db
        .collection("users")
        .where("email", "==", rawEmail)
        .limit(1)
        .get();
      if (!byRawSnap.empty) {
        userData = byRawSnap.docs[0].data() as Record<string, unknown>;
      }
    }
    if (!userData) {
      const byUidSnap = await db
        .collection("users")
        .where("uid", "==", decoded.uid)
        .limit(1)
        .get();
      if (!byUidSnap.empty) {
        userData = byUidSnap.docs[0].data() as Record<string, unknown>;
      }
    }
  }

  if (isPrimary) {
    return {
      uid: decoded.uid,
      email: PRIMARY_SUPER_ADMIN_EMAIL,
      role: "Super Admin",
      roleLabel: "Primary Super Admin",
      vitPermissions: VIT_ALL_PERMISSIONS,
      fullName:
        (typeof userData?.fullName === "string" && userData.fullName) ||
        unifiedVitConfig?.displayName ||
        decoded.name ||
        "Vivek (Super Admin)",
      staffId:
        typeof userData?.staffId === "string"
          ? userData.staffId
          : unifiedVitConfig?.staffId,
      assignedBatchIds: Array.isArray(userData?.assignedBatchIds)
        ? userData.assignedBatchIds.map(String)
        : unifiedVitConfig?.assignedBatchIds || [],
      mustChangePassword: false,
    };
  }

  if (!userData && !unifiedVitConfig) {
    throw new VitAuthError(403, "Forbidden");
  }

  if (userData && userData.status !== "active" && !unifiedVitConfig) {
    throw new VitAuthError(403, "Forbidden");
  }
  if (userData && userData.status && userData.status !== "active") {
    throw new VitAuthError(403, "Forbidden");
  }

  const effectiveRole = String(
    unifiedVitConfig?.role || userData?.role || "Admin",
  );
  const vitPermissions =
    unifiedVitConfig?.permissions ??
    (Array.isArray(userData?.vitPermissions)
      ? (userData.vitPermissions as Permission[])
      : undefined);

  return {
    uid: decoded.uid,
    email: emailLower,
    role: effectiveRole,
    roleLabel:
      unifiedVitConfig?.roleLabel ||
      (typeof userData?.roleLabel === "string" ? userData.roleLabel : undefined),
    vitPermissions,
    fullName: String(
      userData?.fullName || unifiedVitConfig?.displayName || decoded.name || emailLower,
    ),
    staffId:
      typeof userData?.staffId === "string"
        ? userData.staffId
        : unifiedVitConfig?.staffId,
    assignedBatchIds: Array.isArray(userData?.assignedBatchIds)
      ? userData.assignedBatchIds.map(String)
      : unifiedVitConfig?.assignedBatchIds || [],
    mustChangePassword: Boolean(userData?.mustChangePassword),
  };
}

export async function verifySuperAdminRequest(request: NextRequest) {
  const admin = await verifyAdminRequest(request);
  if (admin.role !== "Super Admin" && !isPrimarySuperAdminEmail(admin.email)) {
    throw new VitAuthError(403, "Forbidden: Super Admin only");
  }
  return admin;
}

export async function verifyAdminNotTrainerRequest(request: NextRequest) {
  const admin = await verifyAdminRequest(request);
  if (admin.role === "Trainer" || admin.role === "Teaching Team") {
    throw new VitAuthError(403, "Forbidden: Trainers cannot perform this action");
  }
  return admin;
}

export async function verifyVitPermissionRequest(
  request: NextRequest,
  permission: Permission,
) {
  const admin = await verifyAdminRequest(request);
  if (!hasPermission(admin.role, permission, admin.vitPermissions, admin.email)) {
    throw new VitAuthError(
      403,
      `Forbidden: Missing required permission (${permission}).`,
    );
  }
  return admin;
}

import { NextRequest } from "next/server";
import type { DecodedIdToken } from "firebase-admin/auth";
import {
  getAdminAuth as getVivexaAdminAuth,
  getAdminDb as getVivexaAdminDb,
  isVivexaAdminConfigured,
} from "@/lib/firebase/admin";
import {
  getAdminAuth as getVitAdminAuth,
  getAdminDb as getVitAdminDb,
  isAdminConfigured as isVitAdminConfigured,
} from "@/lib/vit/firebaseAdmin";
import {
  isPrimarySuperAdminEmail,
  PRIMARY_SUPER_ADMIN_EMAIL,
  UNIFIED_USERS_COLLECTION,
} from "@/lib/unified-constants";
import {
  ALL_MODULES,
  canApprove,
  canDelete,
  canView,
  canWrite,
  requiresApproval,
  resolveUserPermissions,
} from "@/lib/permissions";
import type {
  AdminUser,
  AppModule,
  GranularCapabilities,
  ModulePermissions,
  PermissionLevel,
  UserStatus,
} from "@/types/auth";
import type { Department } from "@/types/department";
import type { UnifiedUser } from "@/types/unified-auth";

export class ApiAuthError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiAuthError";
  }
}

export interface VerifiedVivexaActor {
  uid: string;
  email: string;
  displayName: string;
  status: UserStatus;
  isPrimarySuperAdmin: boolean;
  isGlobalSuperAdmin: boolean;
  isSuperAdmin: boolean;
  departments: string[];
  permissions: Partial<Record<AppModule, PermissionLevel>>;
  capabilities: GranularCapabilities;
  tokenSource: "vivexa" | "vit";
  unifiedUser: UnifiedUser | null;
}

export function extractBearerToken(request: NextRequest): string {
  const authHeader = request.headers.get("authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw new ApiAuthError(401, "Unauthorized: Missing bearer token.");
  }
  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new ApiAuthError(401, "Unauthorized: Empty bearer token.");
  }
  return token;
}

export function getApiErrorResponsePayload(
  err: unknown,
  fallbackMessage = "Request failed",
): { status: number; error: string } {
  if (err instanceof ApiAuthError) {
    return { status: err.status, error: err.message };
  }
  const message = err instanceof Error ? err.message : fallbackMessage;
  if (message.startsWith("Unauthorized")) {
    return { status: 401, error: message };
  }
  if (message.startsWith("Forbidden")) {
    return { status: 403, error: message };
  }
  if (message.startsWith("Server configuration error")) {
    return { status: 503, error: message };
  }
  return { status: 500, error: message || fallbackMessage };
}

function mapUnifiedDoc(id: string, data: Record<string, unknown>): UnifiedUser {
  const orgs = (data.organizations as Record<string, unknown>) || {};
  const vivexa = (orgs.vivexa as Record<string, unknown>) || {};
  const vit = (orgs.vit as Record<string, unknown>) || {};
  const email = String(data.email || id).trim().toLowerCase();
  const isPrimary = isPrimarySuperAdminEmail(email);

  return {
    id,
    email,
    displayName: String(data.displayName || email),
    jobTitle: data.jobTitle ? String(data.jobTitle) : undefined,
    primaryAuthUid: data.primaryAuthUid ? String(data.primaryAuthUid) : undefined,
    vitAuthUid: data.vitAuthUid ? String(data.vitAuthUid) : undefined,
    status: isPrimary ? "active" : ((data.status as UserStatus) || "active"),
    isPrimarySuperAdmin: isPrimary || Boolean(data.isPrimarySuperAdmin),
    isGlobalSuperAdmin: isPrimary || Boolean(data.isGlobalSuperAdmin),
    organizations: {
      vivexa: {
        enabled: isPrimary ? true : Boolean(vivexa.enabled),
        isSuperAdmin: isPrimary ? true : Boolean(vivexa.isSuperAdmin),
        roleLabel: vivexa.roleLabel ? String(vivexa.roleLabel) : undefined,
        departments: Array.isArray(vivexa.departments)
          ? vivexa.departments.map(String)
          : isPrimary
            ? ["management"]
            : [],
        permissions:
          (vivexa.permissions as Partial<Record<AppModule, PermissionLevel>>) || {},
        capabilities: (vivexa.capabilities as GranularCapabilities) || {},
        reportingManagerId: vivexa.reportingManagerId
          ? String(vivexa.reportingManagerId)
          : undefined,
      },
      vit: {
        enabled: isPrimary ? true : Boolean(vit.enabled),
        role: isPrimary
          ? "Super Admin"
          : ((vit.role as UnifiedUser["organizations"]["vit"]["role"]) || "Admin"),
        roleLabel: vit.roleLabel ? String(vit.roleLabel) : undefined,
        permissions: Array.isArray(vit.permissions)
          ? (vit.permissions as UnifiedUser["organizations"]["vit"]["permissions"])
          : undefined,
        assignedBatchIds: Array.isArray(vit.assignedBatchIds)
          ? vit.assignedBatchIds.map(String)
          : [],
        staffId: vit.staffId ? String(vit.staffId) : undefined,
      },
    },
    createdAt: String(data.createdAt || new Date().toISOString()),
    updatedAt: String(data.updatedAt || new Date().toISOString()),
    createdBy: data.createdBy ? String(data.createdBy) : undefined,
    lastLoginAt: data.lastLoginAt ? String(data.lastLoginAt) : undefined,
  };
}

async function verifyTokenAcrossProjects(
  token: string,
  allowVitFallback: boolean,
): Promise<{ decoded: DecodedIdToken; source: "vivexa" | "vit" }> {
  const vivexaConfigured = isVivexaAdminConfigured();
  const vitConfigured = isVitAdminConfigured();

  if (!vivexaConfigured && (!allowVitFallback || !vitConfigured)) {
    throw new ApiAuthError(
      503,
      "Server configuration error: Firebase Admin SDK is not configured.",
    );
  }

  if (vivexaConfigured) {
    const vivexaAuth = getVivexaAdminAuth();
    if (vivexaAuth) {
      try {
        const decoded = await vivexaAuth.verifyIdToken(token, true);
        return { decoded, source: "vivexa" };
      } catch (err) {
        if (!allowVitFallback || !vitConfigured) {
          throw new ApiAuthError(
            401,
            `Unauthorized: Invalid or revoked token (${err instanceof Error ? err.message : "verification failed"}).`,
          );
        }
      }
    }
  }

  if (allowVitFallback && vitConfigured) {
    try {
      const vitAuth = getVitAdminAuth();
      const decoded = await vitAuth.verifyIdToken(token, true);
      return { decoded, source: "vit" };
    } catch (err) {
      throw new ApiAuthError(
        401,
        `Unauthorized: Invalid or revoked token (${err instanceof Error ? err.message : "verification failed"}).`,
      );
    }
  }

  throw new ApiAuthError(401, "Unauthorized: Token could not be verified.");
}

async function findLegacyAdminUser(
  uid: string,
  emailLower: string,
): Promise<({ id: string } & Record<string, unknown>) | null> {
  const db = getVivexaAdminDb();
  if (!db) return null;

  const byUid = await db.collection("admin_users").doc(uid).get();
  if (byUid.exists) {
    return { id: byUid.id, ...(byUid.data() as Record<string, unknown>) };
  }

  const byEmail = await db
    .collection("admin_users")
    .where("email", "==", emailLower)
    .limit(1)
    .get();
  if (!byEmail.empty) {
    const doc = byEmail.docs[0];
    return { id: doc.id, ...(doc.data() as Record<string, unknown>) };
  }

  return null;
}

export async function verifyVivexaRequest(
  request: NextRequest,
  options?: { allowVitTokenForUnified?: boolean },
): Promise<VerifiedVivexaActor> {
  const token = extractBearerToken(request);

  if (!isVivexaAdminConfigured()) {
    throw new ApiAuthError(
      503,
      "Server configuration error: Vivexa Firebase Admin SDK is not configured.",
    );
  }

  const db = getVivexaAdminDb();
  if (!db) {
    throw new ApiAuthError(
      503,
      "Server configuration error: Vivexa Firestore Admin is unavailable.",
    );
  }

  const { decoded, source } = await verifyTokenAcrossProjects(
    token,
    Boolean(options?.allowVitTokenForUnified),
  );

  const emailLower = String(decoded.email || "").trim().toLowerCase();
  if (!emailLower) {
    throw new ApiAuthError(401, "Unauthorized: Token does not contain an email.");
  }

  const unifiedSnap = await db
    .collection(UNIFIED_USERS_COLLECTION)
    .doc(emailLower)
    .get();
  const unifiedUser = unifiedSnap.exists
    ? mapUnifiedDoc(unifiedSnap.id, unifiedSnap.data() as Record<string, unknown>)
    : null;

  if (isPrimarySuperAdminEmail(emailLower)) {
    return {
      uid: decoded.uid,
      email: PRIMARY_SUPER_ADMIN_EMAIL,
      displayName:
        unifiedUser?.displayName || decoded.name || "Vivek (Super Admin)",
      status: "active",
      isPrimarySuperAdmin: true,
      isGlobalSuperAdmin: true,
      isSuperAdmin: true,
      departments: unifiedUser?.organizations.vivexa.departments.length
        ? unifiedUser.organizations.vivexa.departments
        : ["management"],
      permissions: unifiedUser?.organizations.vivexa.permissions || {},
      capabilities: {
        canDelete: true,
        canPublish: true,
        canApprove: true,
        canExport: true,
        canManageSettings: true,
        canManageUsers: true,
      },
      tokenSource: source,
      unifiedUser,
    };
  }

  if (unifiedUser) {
    if (unifiedUser.status !== "active") {
      throw new ApiAuthError(
        403,
        `Forbidden: Account is ${unifiedUser.status}.`,
      );
    }

    if (source === "vit" && !options?.allowVitTokenForUnified) {
      throw new ApiAuthError(
        403,
        "Forbidden: Vivexa session token is required for this endpoint.",
      );
    }

    if (
      source === "vivexa" &&
      !unifiedUser.isGlobalSuperAdmin &&
      !unifiedUser.organizations.vivexa.enabled
    ) {
      throw new ApiAuthError(
        403,
        "Forbidden: User does not have access to Vivexa Tech.",
      );
    }

    if (source === "vit" && !unifiedUser.isGlobalSuperAdmin && !unifiedUser.organizations.vit.enabled) {
      throw new ApiAuthError(
        403,
        "Forbidden: User does not have access to Vivexa Institute of Technology.",
      );
    }

    const v = unifiedUser.organizations.vivexa;
    const isSuper = Boolean(unifiedUser.isGlobalSuperAdmin || v.isSuperAdmin);
    return {
      uid: decoded.uid,
      email: emailLower,
      displayName: unifiedUser.displayName || emailLower,
      status: unifiedUser.status,
      isPrimarySuperAdmin: false,
      isGlobalSuperAdmin: Boolean(unifiedUser.isGlobalSuperAdmin),
      isSuperAdmin: isSuper,
      departments: v.departments || [],
      permissions: v.permissions || {},
      capabilities: isSuper
        ? {
            canDelete: true,
            canPublish: true,
            canApprove: true,
            canExport: true,
            canManageSettings: true,
            canManageUsers: true,
          }
        : v.capabilities || {},
      tokenSource: source,
      unifiedUser,
    };
  }

  // Legacy fallback before migration into unified_users
  if (source === "vit") {
    if (!isVitAdminConfigured()) {
      throw new ApiAuthError(403, "Forbidden: VIT Firebase Admin unavailable.");
    }
    const vitDb = getVitAdminDb();
    const vitSnap = await vitDb.collection("users").doc(emailLower).get();
    const vitData = vitSnap.exists
      ? (vitSnap.data() as Record<string, unknown>)
      : null;
    if (!vitData || vitData.status !== "active") {
      throw new ApiAuthError(403, "Forbidden: No active admin profile found.");
    }
    throw new ApiAuthError(
      403,
      "Forbidden: User does not have access to Vivexa Tech.",
    );
  }

  const legacy = await findLegacyAdminUser(decoded.uid, emailLower);
  if (!legacy) {
    throw new ApiAuthError(403, "Forbidden: Admin profile not found.");
  }

  const status = String(legacy.status || "active") as UserStatus;
  if (status !== "active") {
    throw new ApiAuthError(403, `Forbidden: Account is ${status}.`);
  }

  const isSuper = Boolean(legacy.isSuperAdmin);
  return {
    uid: decoded.uid,
    email: emailLower,
    displayName: String(legacy.displayName || emailLower),
    status,
    isPrimarySuperAdmin: false,
    isGlobalSuperAdmin: false,
    isSuperAdmin: isSuper,
    departments: Array.isArray(legacy.departments)
      ? legacy.departments.map(String)
      : [],
    permissions:
      (legacy.permissions as Partial<Record<AppModule, PermissionLevel>>) || {},
    capabilities: (legacy.capabilities as GranularCapabilities) || {},
    tokenSource: source,
    unifiedUser: null,
  };
}

export async function verifyVivexaSuperAdminRequest(
  request: NextRequest,
): Promise<VerifiedVivexaActor> {
  const actor = await verifyVivexaRequest(request);
  if (!actor.isPrimarySuperAdmin && !actor.isGlobalSuperAdmin && !actor.isSuperAdmin) {
    throw new ApiAuthError(
      403,
      "Forbidden: Super Admin access is required for this operation.",
    );
  }
  return actor;
}

export async function verifyUnifiedSuperAdminRequest(
  request: NextRequest,
): Promise<VerifiedVivexaActor> {
  const actor = await verifyVivexaRequest(request, {
    allowVitTokenForUnified: true,
  });
  if (!actor.isPrimarySuperAdmin && !actor.isGlobalSuperAdmin) {
    throw new ApiAuthError(
      403,
      "Forbidden: Global Super Admin access is required to manage unified organization users.",
    );
  }
  return actor;
}

export async function resolveActorVivexaPermissions(
  actor: VerifiedVivexaActor,
): Promise<ModulePermissions> {
  if (actor.isPrimarySuperAdmin || actor.isGlobalSuperAdmin || actor.isSuperAdmin) {
    return Object.fromEntries(ALL_MODULES.map((m) => [m, "full"])) as ModulePermissions;
  }

  const db = getVivexaAdminDb();
  let departments: Department[] = [];
  if (db) {
    const snap = await db.collection("departments").get();
    departments = snap.docs.map((doc) => ({
      id: doc.id,
      ...(doc.data() as Record<string, unknown>),
    })) as Department[];
  }

  const pseudoAdminUser: AdminUser = {
    id: actor.uid,
    email: actor.email,
    displayName: actor.displayName,
    departments: actor.departments,
    status: actor.status,
    isSuperAdmin: actor.isSuperAdmin,
    permissions: actor.permissions,
    capabilities: actor.capabilities,
    createdAt: "",
    updatedAt: "",
  };

  return resolveUserPermissions(pseudoAdminUser, departments);
}

export async function verifyVivexaModuleRequest(
  request: NextRequest,
  module: AppModule,
  mode: "view" | "write" | "direct_write" | "delete" | "approve",
): Promise<{ actor: VerifiedVivexaActor; resolved: ModulePermissions }> {
  const actor = await verifyVivexaRequest(request);
  const resolved = await resolveActorVivexaPermissions(actor);

  const level = resolved[module] || "none";
  const allowed =
    actor.isPrimarySuperAdmin ||
    actor.isGlobalSuperAdmin ||
    actor.isSuperAdmin ||
    (mode === "view"
      ? canView(level)
      : mode === "write"
        ? canWrite(level) || requiresApproval(level)
        : mode === "direct_write"
          ? canWrite(level)
          : mode === "delete"
            ? canDelete(level) || Boolean(actor.capabilities?.canDelete)
            : canApprove(level) || Boolean(actor.capabilities?.canApprove));

  if (!allowed) {
    throw new ApiAuthError(
      403,
      `Forbidden: Insufficient ${module} (${mode}) permission.`,
    );
  }

  return { actor, resolved };
}

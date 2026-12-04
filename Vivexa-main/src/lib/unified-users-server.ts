import crypto from "node:crypto";
import { FieldValue } from "firebase-admin/firestore";
import type { Auth } from "firebase-admin/auth";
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
  VIT_ALL_PERMISSIONS,
  type OrganizationKey,
} from "@/lib/unified-constants";
import { ApiAuthError } from "@/lib/firebase/verify-vivexa-request";
import type { AppModule, GranularCapabilities, PermissionLevel, UserStatus } from "@/types/auth";
import type { Permission, UserRole } from "@/types/rbac";
import type {
  UnifiedSessionInfo,
  UnifiedUser,
  UnifiedUserUpsertInput,
  VitOrganizationMembership,
  VivexaOrganizationMembership,
} from "@/types/unified-auth";

function toIso(value: unknown): string {
  if (!value) return new Date().toISOString();
  if (typeof value === "string") return value;
  if (typeof value === "object" && value !== null && "toDate" in value) {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  if (value instanceof Date) return value.toISOString();
  return new Date().toISOString();
}

export function normalizeEmail(email: string): string {
  return String(email || "").trim().toLowerCase();
}

function defaultVivexaMembership(isSuper = false): VivexaOrganizationMembership {
  return {
    enabled: isSuper,
    isSuperAdmin: isSuper,
    roleLabel: isSuper ? "Super Admin" : undefined,
    departments: isSuper ? ["management"] : [],
    permissions: {},
    capabilities: isSuper
      ? {
          canDelete: true,
          canPublish: true,
          canApprove: true,
          canExport: true,
          canManageSettings: true,
          canManageUsers: true,
        }
      : {},
  };
}

function defaultVitMembership(isSuper = false): VitOrganizationMembership {
  return {
    enabled: isSuper,
    role: isSuper ? "Super Admin" : "Admin",
    roleLabel: isSuper ? "Super Admin" : undefined,
    permissions: isSuper ? VIT_ALL_PERMISSIONS : undefined,
    assignedBatchIds: [],
  };
}

export function mapUnifiedUserDoc(
  id: string,
  data: Record<string, unknown>,
): UnifiedUser {
  const email = normalizeEmail(String(data.email || id));
  const isPrimary = isPrimarySuperAdminEmail(email);
  const isGlobal = isPrimary || Boolean(data.isGlobalSuperAdmin);
  const orgs = (data.organizations as Record<string, unknown>) || {};
  const rawVivexa = (orgs.vivexa as Record<string, unknown>) || {};
  const rawVit = (orgs.vit as Record<string, unknown>) || {};

  return {
    id: email,
    email,
    displayName: String(data.displayName || (isPrimary ? "Vivek (Super Admin)" : email)),
    jobTitle: data.jobTitle ? String(data.jobTitle) : undefined,
    primaryAuthUid: data.primaryAuthUid ? String(data.primaryAuthUid) : undefined,
    vitAuthUid: data.vitAuthUid ? String(data.vitAuthUid) : undefined,
    status: isPrimary ? "active" : ((data.status as UserStatus) || "active"),
    isPrimarySuperAdmin: isPrimary,
    isGlobalSuperAdmin: isGlobal,
    organizations: {
      vivexa: isPrimary || isGlobal
        ? {
            enabled: true,
            isSuperAdmin: true,
            roleLabel:
              typeof rawVivexa.roleLabel === "string"
                ? rawVivexa.roleLabel
                : isPrimary
                  ? "Primary Super Admin"
                  : "Global Super Admin",
            departments:
              Array.isArray(rawVivexa.departments) && rawVivexa.departments.length > 0
                ? rawVivexa.departments.map(String)
                : ["management"],
            permissions:
              (rawVivexa.permissions as Partial<Record<AppModule, PermissionLevel>>) || {},
            capabilities: {
              canDelete: true,
              canPublish: true,
              canApprove: true,
              canExport: true,
              canManageSettings: true,
              canManageUsers: true,
            },
            reportingManagerId: rawVivexa.reportingManagerId
              ? String(rawVivexa.reportingManagerId)
              : undefined,
          }
        : {
            enabled: Boolean(rawVivexa.enabled),
            isSuperAdmin: Boolean(rawVivexa.isSuperAdmin),
            roleLabel: rawVivexa.roleLabel ? String(rawVivexa.roleLabel) : undefined,
            departments: Array.isArray(rawVivexa.departments)
              ? rawVivexa.departments.map(String)
              : [],
            permissions:
              (rawVivexa.permissions as Partial<Record<AppModule, PermissionLevel>>) || {},
            capabilities: (rawVivexa.capabilities as GranularCapabilities) || {},
            reportingManagerId: rawVivexa.reportingManagerId
              ? String(rawVivexa.reportingManagerId)
              : undefined,
          },
      vit: isPrimary || isGlobal
        ? {
            enabled: true,
            role: "Super Admin",
            roleLabel:
              typeof rawVit.roleLabel === "string"
                ? rawVit.roleLabel
                : isPrimary
                  ? "Primary Super Admin"
                  : "Global Super Admin",
            permissions: VIT_ALL_PERMISSIONS,
            assignedBatchIds: Array.isArray(rawVit.assignedBatchIds)
              ? rawVit.assignedBatchIds.map(String)
              : [],
            staffId: rawVit.staffId ? String(rawVit.staffId) : undefined,
          }
        : {
            enabled: Boolean(rawVit.enabled),
            role: (rawVit.role as UserRole) || "Admin",
            roleLabel: rawVit.roleLabel ? String(rawVit.roleLabel) : undefined,
            permissions: Array.isArray(rawVit.permissions)
              ? (rawVit.permissions as Permission[])
              : undefined,
            assignedBatchIds: Array.isArray(rawVit.assignedBatchIds)
              ? rawVit.assignedBatchIds.map(String)
              : [],
            staffId: rawVit.staffId ? String(rawVit.staffId) : undefined,
          },
    },
    createdAt: toIso(data.createdAt),
    updatedAt: toIso(data.updatedAt),
    createdBy: data.createdBy ? String(data.createdBy) : undefined,
    lastLoginAt: data.lastLoginAt ? toIso(data.lastLoginAt) : undefined,
  };
}

function assertPrimarySuperAdminProtected(emailLower: string, actionLabel: string) {
  if (isPrimarySuperAdminEmail(emailLower)) {
    throw new ApiAuthError(
      403,
      `Forbidden: Primary Super Admin (${PRIMARY_SUPER_ADMIN_EMAIL}) cannot be ${actionLabel}.`,
    );
  }
}

async function ensureAuthAccount(
  auth: Auth,
  params: {
    email: string;
    displayName: string;
    password?: string;
    disabled: boolean;
    createIfMissing: boolean;
  },
): Promise<{ uid: string; created: boolean } | null> {
  try {
    const existing = await auth.getUserByEmail(params.email);
    await auth.updateUser(existing.uid, {
      displayName: params.displayName,
      disabled: params.disabled,
      emailVerified: true,
      ...(params.password ? { password: params.password } : {}),
    });
    if (params.disabled) {
      await auth.revokeRefreshTokens(existing.uid).catch(() => {});
    }
    return { uid: existing.uid, created: false };
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code;
    if (code !== "auth/user-not-found") {
      throw err;
    }
    if (!params.createIfMissing) {
      return null;
    }
    const created = await auth.createUser({
      email: params.email,
      displayName: params.displayName,
      emailVerified: true,
      disabled: params.disabled,
      password: params.password || `${crypto.randomUUID()}Aa1!`,
    });
    return { uid: created.uid, created: true };
  }
}

async function generateNextVitStaffId(role: UserRole): Promise<string> {
  const db = getVitAdminDb();
  const isTrainer = role === "Trainer";
  const counterKey = isTrainer ? "staff_trainer_counter" : "staff_admin_counter";
  const prefix = isTrainer ? "TRN" : "ADM";

  return db.runTransaction(async (tx) => {
    const ref = db.collection("metadata").doc(counterKey);
    const snap = await tx.get(ref);
    const count = (snap.exists ? Number(snap.data()?.count || 0) : 0) + 1;
    tx.set(ref, { count }, { merge: true });
    return `${prefix}-${String(count).padStart(3, "0")}`;
  });
}

async function syncVitUserDoc(params: {
  emailLower: string;
  displayName: string;
  uid?: string;
  status: UserStatus;
  membership: VitOrganizationMembership;
  actorEmail: string;
}): Promise<string | undefined> {
  if (!isVitAdminConfigured()) return params.membership.staffId;
  const vitDb = getVitAdminDb();
  const docRef = vitDb.collection("users").doc(params.emailLower);
  const existing = await docRef.get();

  const existingData = existing.exists
    ? (existing.data() as Record<string, unknown>)
    : null;

  if (!params.membership.enabled || params.status !== "active") {
    if (existing.exists) {
      await docRef.set(
        {
          status: "suspended",
          updatedAt: FieldValue.serverTimestamp(),
          updatedBy: params.actorEmail,
        },
        { merge: true },
      );
    }
    return existingData?.staffId ? String(existingData.staffId) : params.membership.staffId;
  }

  let staffId =
    params.membership.staffId ||
    (existingData?.staffId ? String(existingData.staffId) : undefined);
  if (!staffId) {
    staffId = await generateNextVitStaffId(params.membership.role);
  }

  await docRef.set(
    {
      uid: params.uid || (existingData?.uid ? String(existingData.uid) : null),
      staffId,
      fullName: params.displayName,
      email: params.emailLower,
      role: params.membership.role,
      roleLabel: params.membership.roleLabel || params.membership.role,
      ...(Array.isArray(params.membership.permissions)
        ? { vitPermissions: params.membership.permissions }
        : {}),
      status: "active",
      mustChangePassword: false,
      assignedBatchIds: params.membership.assignedBatchIds || [],
      ...(existing.exists ? {} : { createdBy: params.actorEmail, createdAt: FieldValue.serverTimestamp() }),
      updatedBy: params.actorEmail,
      updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true },
  );

  return staffId;
}

async function syncVivexaAdminDoc(params: {
  emailLower: string;
  displayName: string;
  jobTitle?: string;
  uid?: string;
  status: UserStatus;
  membership: VivexaOrganizationMembership;
  actorId: string;
}): Promise<void> {
  const vivexaDb = getVivexaAdminDb();
  if (!vivexaDb) return;

  const targetUid = params.uid;
  const legacyByEmail = await vivexaDb
    .collection("admin_users")
    .where("email", "==", params.emailLower)
    .get();

  const effectiveStatus: UserStatus =
    params.membership.enabled && params.status === "active"
      ? "active"
      : params.status === "active"
        ? "suspended"
        : params.status;

  if (!params.membership.enabled && !targetUid && legacyByEmail.empty) {
    return;
  }

  const payload = {
    email: params.emailLower,
    displayName: params.displayName,
    jobTitle: params.jobTitle || null,
    departments: params.membership.departments || [],
    reportingManagerId: params.membership.reportingManagerId || null,
    status: effectiveStatus,
    isSuperAdmin: Boolean(params.membership.isSuperAdmin),
    permissions: params.membership.permissions || {},
    capabilities: params.membership.capabilities || {},
    updatedAt: FieldValue.serverTimestamp(),
  };

  if (targetUid) {
    const targetRef = vivexaDb.collection("admin_users").doc(targetUid);
    const snap = await targetRef.get();
    await targetRef.set(
      {
        ...payload,
        ...(snap.exists
          ? {}
          : { createdAt: FieldValue.serverTimestamp(), createdById: params.actorId }),
      },
      { merge: true },
    );
  }

  for (const doc of legacyByEmail.docs) {
    if (doc.id !== targetUid) {
      await doc.ref.set(payload, { merge: true });
    }
  }
}

export async function listUnifiedUsers(): Promise<UnifiedUser[]> {
  if (!isVivexaAdminConfigured()) {
    throw new ApiAuthError(
      503,
      "Server configuration error: Vivexa Firebase Admin SDK is not configured.",
    );
  }
  const db = getVivexaAdminDb();
  if (!db) {
    throw new ApiAuthError(503, "Vivexa Firestore Admin unavailable.");
  }

  const snap = await db.collection(UNIFIED_USERS_COLLECTION).get();
  const list = snap.docs.map((doc) =>
    mapUnifiedUserDoc(doc.id, doc.data() as Record<string, unknown>),
  );

  // Ensure Primary Super Admin always shows cleanly even prior to first login
  if (!list.some((u) => isPrimarySuperAdminEmail(u.email))) {
    list.unshift({
      id: PRIMARY_SUPER_ADMIN_EMAIL,
      email: PRIMARY_SUPER_ADMIN_EMAIL,
      displayName: "Vivek (Primary Super Admin)",
      status: "active",
      isPrimarySuperAdmin: true,
      isGlobalSuperAdmin: true,
      organizations: {
        vivexa: defaultVivexaMembership(true),
        vit: defaultVitMembership(true),
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  }

  return list.sort((a, b) => {
    if (a.isPrimarySuperAdmin !== b.isPrimarySuperAdmin) {
      return a.isPrimarySuperAdmin ? -1 : 1;
    }
    return a.email.localeCompare(b.email);
  });
}

export async function getUnifiedUserByEmail(
  email: string,
): Promise<UnifiedUser | null> {
  if (!isVivexaAdminConfigured()) {
    throw new ApiAuthError(503, "Vivexa Firebase Admin SDK is not configured.");
  }
  const db = getVivexaAdminDb();
  if (!db) return null;
  const emailLower = normalizeEmail(email);
  const snap = await db.collection(UNIFIED_USERS_COLLECTION).doc(emailLower).get();
  if (!snap.exists) return null;
  return mapUnifiedUserDoc(snap.id, snap.data() as Record<string, unknown>);
}

export async function upsertUnifiedUser(
  input: UnifiedUserUpsertInput,
  actor: { uid: string; email: string; displayName: string },
): Promise<{ user: UnifiedUser; passwordResetLink?: string }> {
  if (!isVivexaAdminConfigured()) {
    throw new ApiAuthError(
      503,
      "Server configuration error: Vivexa Firebase Admin SDK is not configured.",
    );
  }
  const vivexaDb = getVivexaAdminDb();
  const vivexaAuth = getVivexaAdminAuth();
  if (!vivexaDb || !vivexaAuth) {
    throw new ApiAuthError(503, "Vivexa Firebase Admin SDK is unavailable.");
  }

  const emailLower = normalizeEmail(input.email);
  if (!emailLower || !emailLower.includes("@")) {
    throw new ApiAuthError(400, "Valid email address is required.");
  }
  const displayName = String(input.displayName || "").trim();
  if (!displayName) {
    throw new ApiAuthError(400, "Display name is required.");
  }

  const isPrimary = isPrimarySuperAdminEmail(emailLower);
  const existingSnap = await vivexaDb
    .collection(UNIFIED_USERS_COLLECTION)
    .doc(emailLower)
    .get();
  const existing = existingSnap.exists
    ? mapUnifiedUserDoc(existingSnap.id, existingSnap.data() as Record<string, unknown>)
    : null;

  if (isPrimary) {
    if (
      input.status &&
      input.status !== "active"
    ) {
      assertPrimarySuperAdminProtected(emailLower, "suspended or deactivated");
    }
    if (
      input.organizations?.vivexa &&
      (!input.organizations.vivexa.enabled || !input.organizations.vivexa.isSuperAdmin)
    ) {
      assertPrimarySuperAdminProtected(emailLower, "demoted or removed from Vivexa Tech");
    }
    if (
      input.organizations?.vit &&
      (!input.organizations.vit.enabled || input.organizations.vit.role !== "Super Admin")
    ) {
      assertPrimarySuperAdminProtected(emailLower, "demoted or removed from VIT");
    }
  }

  const isGlobalSuper = isPrimary || Boolean(input.isGlobalSuperAdmin);
  const effectiveStatus: UserStatus = isPrimary ? "active" : input.status || "active";
  const vivexaEnabled = isGlobalSuper ? true : Boolean(input.organizations.vivexa.enabled);
  const vitEnabled = isGlobalSuper ? true : Boolean(input.organizations.vit.enabled);

  if (!vivexaEnabled && !vitEnabled) {
    throw new ApiAuthError(
      400,
      "At least one organization (Vivexa Tech or VIT) must be assigned.",
    );
  }

  const needsVitAdmin = vitEnabled || Boolean(existing?.organizations.vit.enabled);
  if (needsVitAdmin && !isVitAdminConfigured()) {
    throw new ApiAuthError(
      503,
      "Server configuration error: VIT Firebase Admin SDK is required to provision or update VIT access.",
    );
  }

  const vivexaMembership: VivexaOrganizationMembership = isGlobalSuper
    ? {
        ...defaultVivexaMembership(true),
        roleLabel: isPrimary ? "Primary Super Admin" : "Global Super Admin",
        departments:
          input.organizations.vivexa.departments?.length > 0
            ? input.organizations.vivexa.departments
            : ["management"],
      }
    : {
        enabled: vivexaEnabled,
        isSuperAdmin: Boolean(input.organizations.vivexa.isSuperAdmin),
        roleLabel: input.organizations.vivexa.roleLabel?.trim() || undefined,
        departments: Array.isArray(input.organizations.vivexa.departments)
          ? input.organizations.vivexa.departments
          : [],
        permissions: input.organizations.vivexa.permissions || {},
        capabilities: input.organizations.vivexa.capabilities || {},
        reportingManagerId: input.organizations.vivexa.reportingManagerId || undefined,
      };

  const vitMembership: VitOrganizationMembership = isGlobalSuper
    ? {
        ...defaultVitMembership(true),
        roleLabel: isPrimary ? "Primary Super Admin" : "Global Super Admin",
        staffId: existing?.organizations.vit.staffId || input.organizations.vit.staffId,
      }
    : {
        enabled: vitEnabled,
        role: input.organizations.vit.role || "Admin",
        roleLabel: input.organizations.vit.roleLabel?.trim() || undefined,
        permissions: Array.isArray(input.organizations.vit.permissions)
          ? input.organizations.vit.permissions
          : undefined,
        assignedBatchIds: Array.isArray(input.organizations.vit.assignedBatchIds)
          ? input.organizations.vit.assignedBatchIds
          : [],
        staffId: existing?.organizations.vit.staffId || input.organizations.vit.staffId,
      };

  // Provision/update Firebase Auth accounts in isolated projects
  const vivexaDisabled = effectiveStatus !== "active" || !vivexaEnabled;
  const vivexaAuthRes = await ensureAuthAccount(vivexaAuth, {
    email: emailLower,
    displayName,
    password: input.password || undefined,
    disabled: vivexaDisabled,
    createIfMissing: vivexaEnabled,
  });

  let vitAuthRes: { uid: string; created: boolean } | null = null;
  if (isVitAdminConfigured() && needsVitAdmin) {
    const vitAuth = getVitAdminAuth();
    const vitDisabled = effectiveStatus !== "active" || !vitEnabled;
    vitAuthRes = await ensureAuthAccount(vitAuth, {
      email: emailLower,
      displayName,
      password: input.password || undefined,
      disabled: vitDisabled,
      createIfMissing: vitEnabled,
    });
  }

  let vitStaffId = vitMembership.staffId;
  if (isVitAdminConfigured() && needsVitAdmin) {
    vitStaffId = await syncVitUserDoc({
      emailLower,
      displayName,
      uid: vitAuthRes?.uid || existing?.vitAuthUid,
      status: effectiveStatus,
      membership: vitMembership,
      actorEmail: actor.email,
    });
  }

  await syncVivexaAdminDoc({
    emailLower,
    displayName,
    jobTitle: input.jobTitle,
    uid: vivexaAuthRes?.uid || existing?.primaryAuthUid,
    status: effectiveStatus,
    membership: vivexaMembership,
    actorId: actor.uid,
  });

  const nowIso = new Date().toISOString();
  const unifiedPayload = {
    email: emailLower,
    displayName,
    jobTitle: input.jobTitle?.trim() || null,
    primaryAuthUid: vivexaAuthRes?.uid || existing?.primaryAuthUid || null,
    vitAuthUid: vitAuthRes?.uid || existing?.vitAuthUid || null,
    status: effectiveStatus,
    isPrimarySuperAdmin: isPrimary,
    isGlobalSuperAdmin: isGlobalSuper,
    organizations: {
      vivexa: vivexaMembership,
      vit: {
        ...vitMembership,
        staffId: vitStaffId || null,
      },
    },
    createdAt: existing?.createdAt || nowIso,
    updatedAt: nowIso,
    createdBy: existing?.createdBy || actor.email,
    ...(existing?.lastLoginAt ? { lastLoginAt: existing.lastLoginAt } : {}),
  };

  await vivexaDb
    .collection(UNIFIED_USERS_COLLECTION)
    .doc(emailLower)
    .set(unifiedPayload, { merge: false });

  await vivexaDb.collection("audit_logs").add({
    actorId: actor.uid,
    actorName: actor.displayName,
    actorEmail: actor.email,
    action: existing ? "unified_user.update" : "unified_user.create",
    module: "users",
    resourceType: "unified_user",
    resourceId: emailLower,
    resourceLabel: displayName,
    details: `Status=${effectiveStatus}; Vivexa=${vivexaEnabled}; VIT=${vitEnabled}`,
    timestamp: FieldValue.serverTimestamp(),
  });

  let passwordResetLink: string | undefined;
  if (input.sendResetLink) {
    try {
      const targetAuth = vivexaEnabled ? vivexaAuth : isVitAdminConfigured() ? getVitAdminAuth() : null;
      if (targetAuth) {
        passwordResetLink = await targetAuth.generatePasswordResetLink(emailLower);
      }
    } catch {
      // Optional reset link failure should not abort user creation
    }
  }

  return {
    user: mapUnifiedUserDoc(emailLower, unifiedPayload as Record<string, unknown>),
    ...(passwordResetLink ? { passwordResetLink } : {}),
  };
}

export async function setUnifiedUserStatus(
  email: string,
  status: UserStatus,
  actor: { uid: string; email: string; displayName: string },
): Promise<UnifiedUser> {
  const emailLower = normalizeEmail(email);
  assertPrimarySuperAdminProtected(emailLower, "suspended or deactivated");

  const existing = await getUnifiedUserByEmail(emailLower);
  if (!existing) {
    throw new ApiAuthError(404, "Unified user not found.");
  }

  const res = await upsertUnifiedUser(
    {
      displayName: existing.displayName,
      email: existing.email,
      jobTitle: existing.jobTitle,
      status,
      isGlobalSuperAdmin: existing.isGlobalSuperAdmin,
      organizations: existing.organizations,
    },
    actor,
  );
  return res.user;
}

export async function removeUnifiedUserOrgMembership(
  email: string,
  org: OrganizationKey,
  actor: { uid: string; email: string; displayName: string },
): Promise<UnifiedUser> {
  const emailLower = normalizeEmail(email);
  assertPrimarySuperAdminProtected(
    emailLower,
    `removed from ${org === "vivexa" ? "Vivexa Tech" : "VIT"}`,
  );

  const existing = await getUnifiedUserByEmail(emailLower);
  if (!existing) {
    throw new ApiAuthError(404, "Unified user not found.");
  }

  const nextOrgs = {
    vivexa: { ...existing.organizations.vivexa },
    vit: { ...existing.organizations.vit },
  };
  if (org === "vivexa") {
    nextOrgs.vivexa.enabled = false;
    nextOrgs.vivexa.isSuperAdmin = false;
  } else {
    nextOrgs.vit.enabled = false;
  }

  if (!nextOrgs.vivexa.enabled && !nextOrgs.vit.enabled) {
    throw new ApiAuthError(
      400,
      "Cannot remove the user's only organization. Suspend or delete the user instead.",
    );
  }

  const res = await upsertUnifiedUser(
    {
      displayName: existing.displayName,
      email: existing.email,
      jobTitle: existing.jobTitle,
      status: existing.status,
      isGlobalSuperAdmin: false,
      organizations: nextOrgs,
    },
    actor,
  );
  return res.user;
}

export async function deleteUnifiedUser(
  email: string,
  actor: { uid: string; email: string; displayName: string },
): Promise<void> {
  const emailLower = normalizeEmail(email);
  assertPrimarySuperAdminProtected(emailLower, "deleted");

  if (!isVivexaAdminConfigured()) {
    throw new ApiAuthError(503, "Vivexa Firebase Admin SDK is not configured.");
  }
  const vivexaDb = getVivexaAdminDb();
  const vivexaAuth = getVivexaAdminAuth();
  if (!vivexaDb || !vivexaAuth) {
    throw new ApiAuthError(503, "Vivexa Firebase Admin SDK unavailable.");
  }

  const existing = await getUnifiedUserByEmail(emailLower);
  if (!existing) {
    throw new ApiAuthError(404, "Unified user not found.");
  }

  // Disable Auth & revoke refresh tokens in both projects rather than deleting history
  try {
    const vRec = await vivexaAuth.getUserByEmail(emailLower);
    await vivexaAuth.updateUser(vRec.uid, { disabled: true });
    await vivexaAuth.revokeRefreshTokens(vRec.uid);
  } catch {
    // User might only exist in VIT Auth
  }

  if (existing.primaryAuthUid) {
    await vivexaDb
      .collection("admin_users")
      .doc(existing.primaryAuthUid)
      .set(
        { status: "revoked", updatedAt: FieldValue.serverTimestamp() },
        { merge: true },
      );
  }

  if (isVitAdminConfigured() && existing.organizations.vit.enabled) {
    try {
      const vitAuth = getVitAdminAuth();
      const vitRec = await vitAuth.getUserByEmail(emailLower);
      await vitAuth.updateUser(vitRec.uid, { disabled: true });
      await vitAuth.revokeRefreshTokens(vitRec.uid);
    } catch {
      // ignore if missing in VIT Auth
    }
    const vitDb = getVitAdminDb();
    await vitDb
      .collection("users")
      .doc(emailLower)
      .set(
        { status: "suspended", updatedAt: FieldValue.serverTimestamp(), updatedBy: actor.email },
        { merge: true },
      );
  }

  await vivexaDb.collection(UNIFIED_USERS_COLLECTION).doc(emailLower).delete();
  await vivexaDb.collection("audit_logs").add({
    actorId: actor.uid,
    actorName: actor.displayName,
    actorEmail: actor.email,
    action: "unified_user.delete",
    module: "users",
    resourceType: "unified_user",
    resourceId: emailLower,
    resourceLabel: existing.displayName,
    timestamp: FieldValue.serverTimestamp(),
  });
}

export async function migrateExistingUsersToUnified(actor: {
  uid: string;
  email: string;
  displayName: string;
}) {
  if (!isVivexaAdminConfigured()) {
    throw new ApiAuthError(503, "Vivexa Firebase Admin SDK is not configured.");
  }
  const vivexaDb = getVivexaAdminDb();
  if (!vivexaDb) throw new ApiAuthError(503, "Vivexa Firestore Admin unavailable.");

  const [vivexaUsersSnap, existingUnifiedSnap] = await Promise.all([
    vivexaDb.collection("admin_users").get(),
    vivexaDb.collection(UNIFIED_USERS_COLLECTION).get(),
  ]);

  const existingMap = new Map<string, UnifiedUser>();
  for (const doc of existingUnifiedSnap.docs) {
    const mapped = mapUnifiedUserDoc(doc.id, doc.data() as Record<string, unknown>);
    existingMap.set(mapped.email, mapped);
  }

  const merged = new Map<string, UnifiedUser>();
  let importedFromVivexa = 0;
  let importedFromVit = 0;
  let mergedDualOrg = 0;

  for (const doc of vivexaUsersSnap.docs) {
    const d = doc.data() as Record<string, unknown>;
    const email = normalizeEmail(String(d.email || ""));
    if (!email) continue;
    const isPrimary = isPrimarySuperAdminEmail(email);
    const prev = existingMap.get(email) || merged.get(email);
    const status = (d.status as UserStatus) || "active";

    const next: UnifiedUser = prev
      ? {
          ...prev,
          primaryAuthUid: prev.primaryAuthUid || doc.id,
        }
      : {
          id: email,
          email,
          displayName: String(d.displayName || email),
          jobTitle: d.jobTitle ? String(d.jobTitle) : undefined,
          primaryAuthUid: doc.id,
          status: isPrimary ? "active" : status,
          isPrimarySuperAdmin: isPrimary,
          isGlobalSuperAdmin: isPrimary,
          organizations: {
            vivexa: {
              enabled: status === "active" || isPrimary,
              isSuperAdmin: isPrimary || Boolean(d.isSuperAdmin),
              departments: Array.isArray(d.departments)
                ? d.departments.map(String)
                : isPrimary
                  ? ["management"]
                  : [],
              permissions:
                (d.permissions as Partial<Record<AppModule, PermissionLevel>>) || {},
              capabilities: (d.capabilities as GranularCapabilities) || {},
              reportingManagerId: d.reportingManagerId
                ? String(d.reportingManagerId)
                : undefined,
            },
            vit: defaultVitMembership(isPrimary),
          },
          createdAt: toIso(d.createdAt),
          updatedAt: new Date().toISOString(),
          createdBy: actor.email,
        };

    if (!prev) importedFromVivexa += 1;
    merged.set(email, next);
  }

  if (isVitAdminConfigured()) {
    const vitDb = getVitAdminDb();
    const vitSnap = await vitDb.collection("users").get();
    for (const doc of vitSnap.docs) {
      const d = doc.data() as Record<string, unknown>;
      const email = normalizeEmail(String(d.email || doc.id));
      if (!email || !email.includes("@")) continue;
      const isPrimary = isPrimarySuperAdminEmail(email);
      const vitRole = (d.role as UserRole) || "Admin";
      const vitStatus = d.status === "suspended" ? "suspended" : "active";
      const prev = merged.get(email) || existingMap.get(email);

      if (prev) {
        const hadVivexa = prev.organizations.vivexa.enabled;
        const alreadyUnified = existingMap.has(email);
        const updated: UnifiedUser = {
          ...prev,
          vitAuthUid: prev.vitAuthUid || (d.uid ? String(d.uid) : undefined),
          organizations: {
            ...prev.organizations,
            vit: alreadyUnified && prev.organizations.vit.enabled
              ? {
                  ...prev.organizations.vit,
                  staffId: prev.organizations.vit.staffId || (d.staffId ? String(d.staffId) : undefined),
                }
              : {
                  enabled: vitStatus === "active" || isPrimary,
                  role: isPrimary ? "Super Admin" : vitRole,
                  permissions: Array.isArray(d.vitPermissions)
                    ? (d.vitPermissions as Permission[])
                    : undefined,
                  assignedBatchIds: Array.isArray(d.assignedBatchIds)
                    ? d.assignedBatchIds.map(String)
                    : [],
                  staffId: d.staffId ? String(d.staffId) : undefined,
                },
          },
        };
        if (hadVivexa && updated.organizations.vit.enabled) {
          mergedDualOrg += 1;
        }
        merged.set(email, updated);
      } else {
        importedFromVit += 1;
        merged.set(email, {
          id: email,
          email,
          displayName: String(d.fullName || email),
          vitAuthUid: d.uid ? String(d.uid) : undefined,
          status: isPrimary ? "active" : vitStatus,
          isPrimarySuperAdmin: isPrimary,
          isGlobalSuperAdmin: isPrimary,
          organizations: {
            vivexa: defaultVivexaMembership(isPrimary),
            vit: {
              enabled: vitStatus === "active" || isPrimary,
              role: isPrimary ? "Super Admin" : vitRole,
              permissions: Array.isArray(d.vitPermissions)
                ? (d.vitPermissions as Permission[])
                : undefined,
              assignedBatchIds: Array.isArray(d.assignedBatchIds)
                ? d.assignedBatchIds.map(String)
                : [],
              staffId: d.staffId ? String(d.staffId) : undefined,
            },
          },
          createdAt: toIso(d.createdAt),
          updatedAt: new Date().toISOString(),
          createdBy: actor.email,
        });
      }
    }
  }

  // Always guarantee Primary Super Admin unified record exists
  const existingPrimary =
    merged.get(PRIMARY_SUPER_ADMIN_EMAIL) ||
    existingMap.get(PRIMARY_SUPER_ADMIN_EMAIL);
  merged.set(PRIMARY_SUPER_ADMIN_EMAIL, {
    id: PRIMARY_SUPER_ADMIN_EMAIL,
    email: PRIMARY_SUPER_ADMIN_EMAIL,
    displayName: existingPrimary?.displayName || "Vivek (Primary Super Admin)",
    primaryAuthUid: existingPrimary?.primaryAuthUid,
    vitAuthUid: existingPrimary?.vitAuthUid,
    status: "active",
    isPrimarySuperAdmin: true,
    isGlobalSuperAdmin: true,
    organizations: {
      vivexa: defaultVivexaMembership(true),
      vit: {
        ...defaultVitMembership(true),
        staffId: existingPrimary?.organizations.vit.staffId,
      },
    },
    createdAt: existingPrimary?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    createdBy: existingPrimary?.createdBy || actor.email,
  });

  const batch = vivexaDb.batch();
  for (const [email, record] of merged.entries()) {
    const ref = vivexaDb.collection(UNIFIED_USERS_COLLECTION).doc(email);
    batch.set(ref, record, { merge: true });
  }
  await batch.commit();

  return {
    importedFromVivexa,
    importedFromVit,
    mergedDualOrg,
    totalUnifiedUsers: merged.size,
  };
}

export async function buildOrSyncSessionForToken(
  token: string,
): Promise<UnifiedSessionInfo> {
  const vivexaConfigured = isVivexaAdminConfigured();
  const vitConfigured = isVitAdminConfigured();

  if (!vivexaConfigured && !vitConfigured) {
    throw new ApiAuthError(
      503,
      "Server configuration error: Neither Firebase Admin SDK is configured.",
    );
  }

  let emailLower = "";
  let displayNameFallback = "";
  let tokenUid = "";
  let source: "vivexa" | "vit" | null = null;

  if (vivexaConfigured) {
    const vivexaAuth = getVivexaAdminAuth();
    if (vivexaAuth) {
      try {
        const decoded = await vivexaAuth.verifyIdToken(token, true);
        emailLower = normalizeEmail(decoded.email || "");
        displayNameFallback = String(decoded.name || "");
        tokenUid = decoded.uid;
        source = "vivexa";
      } catch {
        // Fallback to verifying against VIT Firebase Auth below
      }
    }
  }

  if (!source && vitConfigured) {
    try {
      const vitAuth = getVitAdminAuth();
      const decoded = await vitAuth.verifyIdToken(token, true);
      emailLower = normalizeEmail(decoded.email || "");
      displayNameFallback = String(decoded.name || "");
      tokenUid = decoded.uid;
      source = "vit";
    } catch {
      // Handled below
    }
  }

  if (!source || !emailLower) {
    throw new ApiAuthError(401, "Unauthorized: Invalid or revoked session token.");
  }

  const isPrimary = isPrimarySuperAdminEmail(emailLower);
  const vivexaDb = vivexaConfigured ? getVivexaAdminDb() : null;
  const vivexaAuth = vivexaConfigured ? getVivexaAdminAuth() : null;

  let unified: UnifiedUser | null = null;
  if (vivexaDb) {
    const snap = await vivexaDb
      .collection(UNIFIED_USERS_COLLECTION)
      .doc(emailLower)
      .get();
    if (snap.exists) {
      unified = mapUnifiedUserDoc(snap.id, snap.data() as Record<string, unknown>);
    }
  }

  if (isPrimary) {
    const base: UnifiedUser = unified || {
      id: PRIMARY_SUPER_ADMIN_EMAIL,
      email: PRIMARY_SUPER_ADMIN_EMAIL,
      displayName: displayNameFallback || "Vivek (Primary Super Admin)",
      primaryAuthUid: source === "vivexa" ? tokenUid : undefined,
      vitAuthUid: source === "vit" ? tokenUid : undefined,
      status: "active",
      isPrimarySuperAdmin: true,
      isGlobalSuperAdmin: true,
      organizations: {
        vivexa: defaultVivexaMembership(true),
        vit: defaultVitMembership(true),
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    if (vivexaDb) {
      await vivexaDb
        .collection(UNIFIED_USERS_COLLECTION)
        .doc(PRIMARY_SUPER_ADMIN_EMAIL)
        .set(
          {
            ...base,
            ...(source === "vivexa" ? { primaryAuthUid: tokenUid } : { vitAuthUid: tokenUid }),
            lastLoginAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
          { merge: true },
        );
    }
    unified = base;
  }

  // Synthesize runtime unified session for non-migrated legacy users without merging orgs
  if (!unified) {
    let legacyVivexa = defaultVivexaMembership(false);
    let legacyVit = defaultVitMembership(false);
    let resolvedName = displayNameFallback || emailLower;
    let resolvedStatus: UserStatus = "active";

    if (vivexaDb) {
      const vQuery = await vivexaDb
        .collection("admin_users")
        .where("email", "==", emailLower)
        .limit(1)
        .get();
      if (!vQuery.empty) {
        const d = vQuery.docs[0].data() as Record<string, unknown>;
        resolvedName = String(d.displayName || resolvedName);
        resolvedStatus = (d.status as UserStatus) || "active";
        legacyVivexa = {
          enabled: resolvedStatus === "active",
          isSuperAdmin: Boolean(d.isSuperAdmin),
          departments: Array.isArray(d.departments) ? d.departments.map(String) : [],
          permissions:
            (d.permissions as Partial<Record<AppModule, PermissionLevel>>) || {},
          capabilities: (d.capabilities as GranularCapabilities) || {},
          reportingManagerId: d.reportingManagerId
            ? String(d.reportingManagerId)
            : undefined,
        };
      }
    }

    if (vitConfigured) {
      const vitDb = getVitAdminDb();
      const vitSnap = await vitDb.collection("users").doc(emailLower).get();
      if (vitSnap.exists) {
        const d = vitSnap.data() as Record<string, unknown>;
        const vStatus = d.status === "active" ? "active" : "suspended";
        if (!legacyVivexa.enabled && vStatus !== "active") {
          resolvedStatus = "suspended";
        }
        resolvedName = String(d.fullName || resolvedName);
        legacyVit = {
          enabled: vStatus === "active",
          role: (d.role as UserRole) || "Admin",
          permissions: Array.isArray(d.vitPermissions)
            ? (d.vitPermissions as Permission[])
            : undefined,
          assignedBatchIds: Array.isArray(d.assignedBatchIds)
            ? d.assignedBatchIds.map(String)
            : [],
          staffId: d.staffId ? String(d.staffId) : undefined,
        };
      }
    }

    if (!legacyVivexa.enabled && !legacyVit.enabled) {
      throw new ApiAuthError(403, "Forbidden: No active organization membership found.");
    }

    unified = {
      id: emailLower,
      email: emailLower,
      displayName: resolvedName,
      status: resolvedStatus,
      isPrimarySuperAdmin: false,
      isGlobalSuperAdmin: false,
      organizations: {
        vivexa: legacyVivexa,
        vit: legacyVit,
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } else if (!isPrimary && unified.status !== "active") {
    throw new ApiAuthError(403, `Forbidden: Account is ${unified.status}.`);
  } else if (vivexaDb) {
    await vivexaDb
      .collection(UNIFIED_USERS_COLLECTION)
      .doc(emailLower)
      .set(
        {
          lastLoginAt: new Date().toISOString(),
          ...(source === "vivexa" && !unified.primaryAuthUid ? { primaryAuthUid: tokenUid } : {}),
          ...(source === "vit" && !unified.vitAuthUid ? { vitAuthUid: tokenUid } : {}),
        },
        { merge: true },
      );
  }

  let vivexaCustomToken: string | null = null;
  let vitCustomToken: string | null = null;

  if (
    unified.organizations.vivexa.enabled &&
    vivexaAuth &&
    source !== "vivexa"
  ) {
    const ensured = await ensureAuthAccount(vivexaAuth, {
      email: emailLower,
      displayName: unified.displayName,
      disabled: false,
      createIfMissing: true,
    });
    if (ensured) {
      if (vivexaDb) {
        await vivexaDb
          .collection(UNIFIED_USERS_COLLECTION)
          .doc(emailLower)
          .set({ primaryAuthUid: ensured.uid }, { merge: true });
      }
      await syncVivexaAdminDoc({
        emailLower,
        displayName: unified.displayName,
        jobTitle: unified.jobTitle,
        uid: ensured.uid,
        status: unified.status,
        membership: unified.organizations.vivexa,
        actorId: ensured.uid,
      });
      vivexaCustomToken = await vivexaAuth.createCustomToken(ensured.uid, {
        email: emailLower,
        unifiedOrg: "vivexa",
      });
    }
  }

  if (
    unified.organizations.vit.enabled &&
    vitConfigured &&
    source !== "vit"
  ) {
    const vitAuth = getVitAdminAuth();
    const ensured = await ensureAuthAccount(vitAuth, {
      email: emailLower,
      displayName: unified.displayName,
      disabled: false,
      createIfMissing: true,
    });
    if (ensured) {
      if (vivexaDb) {
        await vivexaDb
          .collection(UNIFIED_USERS_COLLECTION)
          .doc(emailLower)
          .set({ vitAuthUid: ensured.uid }, { merge: true });
      }
      await syncVitUserDoc({
        emailLower,
        displayName: unified.displayName,
        uid: ensured.uid,
        status: unified.status,
        membership: unified.organizations.vit,
        actorEmail: emailLower,
      });
      vitCustomToken = await vitAuth.createCustomToken(ensured.uid, {
        email: emailLower,
        unifiedOrg: "vit",
      });
    }
  }

  return {
    email: unified.email,
    displayName: unified.displayName,
    status: unified.status,
    isPrimarySuperAdmin: unified.isPrimarySuperAdmin,
    isGlobalSuperAdmin: unified.isGlobalSuperAdmin,
    organizations: unified.organizations,
    customTokens: {
      vivexa: vivexaCustomToken,
      vit: vitCustomToken,
    },
    adminConfigured: {
      vivexa: vivexaConfigured,
      vit: vitConfigured,
    },
  };
}

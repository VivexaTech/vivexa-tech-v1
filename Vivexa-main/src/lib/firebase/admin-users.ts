import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from "firebase/firestore";
import type { User } from "firebase/auth";
import { getClientDb } from "./client";
import { ADMIN_USERS_COLLECTION } from "@/lib/constants";
import { isPrimarySuperAdminEmail } from "@/lib/unified-constants";
import type { AdminUser, AdminUserFormData, UserStatus } from "@/types/auth";
import { logAuditEvent } from "./audit";

function toIso(value: unknown): string {
  if (!value) return new Date().toISOString();
  if (typeof value === "string") return value;
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (value instanceof Date) return value.toISOString();
  return new Date().toISOString();
}

function mapAdminUser(id: string, data: Record<string, unknown>): AdminUser {
  return {
    id,
    email: String(data.email || "").trim().toLowerCase(),
    displayName: String(data.displayName || data.name || "").trim(),
    jobTitle: data.jobTitle ? String(data.jobTitle).trim() : undefined,
    departments: Array.isArray(data.departments)
      ? data.departments.map(String)
      : [],
    reportingManagerId: data.reportingManagerId
      ? String(data.reportingManagerId)
      : undefined,
    reportingManagerName: data.reportingManagerName
      ? String(data.reportingManagerName)
      : undefined,
    status: (data.status as UserStatus) || "active",
    isSuperAdmin: Boolean(data.isSuperAdmin),
    permissions: (data.permissions as AdminUser["permissions"]) || {},
    capabilities: (data.capabilities as AdminUser["capabilities"]) || {},
    lastLoginAt: data.lastLoginAt ? toIso(data.lastLoginAt) : undefined,
    createdAt: toIso(data.createdAt),
    updatedAt: toIso(data.updatedAt),
    createdById: data.createdById ? String(data.createdById) : undefined,
  };
}

export async function getAdminUsers(): Promise<AdminUser[]> {
  const db = getClientDb();
  const snap = await getDocs(
    query(collection(db, ADMIN_USERS_COLLECTION), orderBy("createdAt", "desc")),
  );
  return snap.docs.map((d) => mapAdminUser(d.id, d.data() as Record<string, unknown>));
}

export async function getAdminUser(id: string): Promise<AdminUser | null> {
  const db = getClientDb();
  const snap = await getDoc(doc(db, ADMIN_USERS_COLLECTION, id));
  if (!snap.exists()) return null;
  return mapAdminUser(snap.id, snap.data() as Record<string, unknown>);
}

export async function createAdminUser(
  userId: string,
  data: AdminUserFormData,
  actor?: { id: string; name: string; email: string },
): Promise<void> {
  const db = getClientDb();
  const userDoc = {
    email: data.email.trim().toLowerCase(),
    displayName: data.displayName.trim(),
    jobTitle: data.jobTitle?.trim() || null,
    departments: data.departments,
    reportingManagerId: data.reportingManagerId || null,
    status: data.status,
    isSuperAdmin: Boolean(data.isSuperAdmin),
    permissions: data.permissions || {},
    capabilities: data.capabilities || {},
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    createdById: actor?.id || null,
  };

  await setDoc(doc(db, ADMIN_USERS_COLLECTION, userId), userDoc);

  if (actor) {
    await logAuditEvent({
      actorId: actor.id,
      actorName: actor.name,
      actorEmail: actor.email,
      action: "user.create",
      module: "users",
      resourceType: "user",
      resourceId: userId,
      resourceName: data.displayName,
      details: {
        email: data.email,
        departments: data.departments,
        status: data.status,
        isSuperAdmin: data.isSuperAdmin,
      },
    });
  }
}

export async function updateAdminUser(
  userId: string,
  data: Partial<AdminUserFormData>,
  actor?: { id: string; name: string; email: string },
): Promise<void> {
  const db = getClientDb();
  const updateData: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (data.displayName !== undefined) updateData.displayName = data.displayName.trim();
  if (data.email !== undefined) updateData.email = data.email.trim().toLowerCase();
  if (data.jobTitle !== undefined) updateData.jobTitle = data.jobTitle.trim() || null;
  if (data.departments !== undefined) updateData.departments = data.departments;
  if (data.reportingManagerId !== undefined) {
    updateData.reportingManagerId = data.reportingManagerId || null;
  }
  if (data.status !== undefined) updateData.status = data.status;
  if (data.isSuperAdmin !== undefined) updateData.isSuperAdmin = data.isSuperAdmin;
  if (data.permissions !== undefined) updateData.permissions = data.permissions;
  if (data.capabilities !== undefined) updateData.capabilities = data.capabilities;

  await updateDoc(doc(db, ADMIN_USERS_COLLECTION, userId), updateData);

  if (actor) {
    await logAuditEvent({
      actorId: actor.id,
      actorName: actor.name,
      actorEmail: actor.email,
      action: "user.update",
      module: "users",
      resourceType: "user",
      resourceId: userId,
      resourceName: data.displayName,
      details: updateData,
    });
  }
}

export async function updateUserStatus(
  userId: string,
  status: UserStatus,
  actor?: { id: string; name: string; email: string },
): Promise<void> {
  const db = getClientDb();
  await updateDoc(doc(db, ADMIN_USERS_COLLECTION, userId), {
    status,
    updatedAt: serverTimestamp(),
  });

  if (actor) {
    await logAuditEvent({
      actorId: actor.id,
      actorName: actor.name,
      actorEmail: actor.email,
      action: `user.status.${status}`,
      module: "users",
      resourceType: "user",
      resourceId: userId,
      details: { newStatus: status },
    });
  }
}

export async function deleteAdminUser(
  userId: string,
  actor?: { id: string; name: string; email: string },
): Promise<void> {
  const db = getClientDb();
  const target = await getAdminUser(userId);
  if (target?.isSuperAdmin || isPrimarySuperAdminEmail(target?.email)) {
    throw new Error("Super administrator cannot be deleted.");
  }

  await deleteDoc(doc(db, ADMIN_USERS_COLLECTION, userId));

  if (actor) {
    await logAuditEvent({
      actorId: actor.id,
      actorName: actor.name,
      actorEmail: actor.email,
      action: "user.delete",
      module: "users",
      resourceType: "user",
      resourceId: userId,
      resourceName: target?.displayName,
    });
  }
}

/**
 * Resolves the active administrator profile for a signed-in Vivexa Firebase user.
 * Never resurrects suspended/deleted accounts; only bootstraps the Primary Super Admin
 * (`vivek38@gmail.com`) or the very first system user when `admin_users` is completely empty.
 */
export async function ensurePrimaryAdmin(
  firebaseUser: User,
): Promise<AdminUser | null> {
  const db = getClientDb();
  const emailLower = (firebaseUser.email || "").trim().toLowerCase();
  const isPrimary = isPrimarySuperAdminEmail(emailLower);

  const userRef = doc(db, ADMIN_USERS_COLLECTION, firebaseUser.uid);
  const snap = await getDoc(userRef);

  if (snap.exists()) {
    const mapped = mapAdminUser(snap.id, snap.data() as Record<string, unknown>);
    if (isPrimary) {
      await updateDoc(userRef, {
        status: "active",
        isSuperAdmin: true,
        lastLoginAt: serverTimestamp(),
      });
      return {
        ...mapped,
        status: "active",
        isSuperAdmin: true,
        departments: mapped.departments.length ? mapped.departments : ["management"],
      };
    }
    if (mapped.status === "active") {
      await updateDoc(userRef, { lastLoginAt: serverTimestamp() });
    }
    return mapped;
  }

  const allSnap = await getDocs(collection(db, ADMIN_USERS_COLLECTION));
  const isFirstUser = allSnap.empty;

  if (!isPrimary && !isFirstUser) {
    return null;
  }

  const newUser: AdminUser = {
    id: firebaseUser.uid,
    email: emailLower,
    displayName:
      firebaseUser.displayName ||
      (isPrimary ? "Vivek (Super Admin)" : emailLower.split("@")[0] || "Administrator"),
    departments: ["management"],
    status: "active",
    isSuperAdmin: true,
    permissions: {},
    capabilities: {
      canDelete: true,
      canPublish: true,
      canApprove: true,
      canExport: true,
      canManageSettings: true,
      canManageUsers: true,
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    lastLoginAt: new Date().toISOString(),
  };

  await setDoc(userRef, {
    email: newUser.email,
    displayName: newUser.displayName,
    departments: newUser.departments,
    status: newUser.status,
    isSuperAdmin: newUser.isSuperAdmin,
    permissions: {},
    capabilities: newUser.capabilities,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    lastLoginAt: serverTimestamp(),
  });

  return newUser;
}

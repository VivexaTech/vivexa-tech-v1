import { NextRequest, NextResponse } from "next/server";
import { getAdminAuth, getAdminDb, isVivexaAdminConfigured } from "@/lib/firebase/admin";
import { ADMIN_USERS_COLLECTION } from "@/lib/constants";
import {
  getApiErrorResponsePayload,
  verifyVivexaSuperAdminRequest,
} from "@/lib/firebase/verify-vivexa-request";
import {
  isPrimarySuperAdminEmail,
  UNIFIED_USERS_COLLECTION,
} from "@/lib/unified-constants";
import { FieldValue } from "firebase-admin/firestore";
import crypto from "crypto";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const performer = await verifyVivexaSuperAdminRequest(req);
    const body = await req.json();
    const {
      email,
      displayName,
      initialPassword,
      jobTitle,
      departments = [],
      reportingManagerId,
      status = "active",
      isSuperAdmin = false,
      permissions = {},
      capabilities = {},
    } = body;

    if (!email || !displayName) {
      return NextResponse.json(
        { error: "Name and email are required" },
        { status: 400 },
      );
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const cleanName = String(displayName).trim();

    if (isPrimarySuperAdminEmail(cleanEmail)) {
      return NextResponse.json(
        {
          error:
            "Primary Super Admin account permissions are managed globally and cannot be overwritten here.",
        },
        { status: 403 },
      );
    }

    if (!isVivexaAdminConfigured()) {
      return NextResponse.json(
        {
          error:
            "Server configuration error: Vivexa Firebase Admin SDK is not configured.",
        },
        { status: 503 },
      );
    }

    const adminAuth = getAdminAuth();
    const adminDb = getAdminDb();
    if (!adminAuth || !adminDb) {
      return NextResponse.json(
        { error: "Server configuration error: Admin services unavailable." },
        { status: 503 },
      );
    }

    const existingDocSnap = await adminDb
      .collection(ADMIN_USERS_COLLECTION)
      .where("email", "==", cleanEmail)
      .limit(1)
      .get();
    if (!existingDocSnap.empty) {
      return NextResponse.json(
        { error: "A user profile with this email already exists." },
        { status: 409 },
      );
    }

    let uid: string;
    let resetLink: string | null = null;

    try {
      const userRecord = await adminAuth.createUser({
        email: cleanEmail,
        displayName: cleanName,
        disabled: status !== "active",
        emailVerified: true,
        password: initialPassword || `${crypto.randomUUID()}!Aa1`,
      });
      uid = userRecord.uid;

      if (!initialPassword) {
        try {
          resetLink = await adminAuth.generatePasswordResetLink(cleanEmail);
        } catch {
          // Non-fatal if reset link generation fails
        }
      }
    } catch (authError: unknown) {
      const code = (authError as { code?: string })?.code;
      if (code === "auth/email-already-exists") {
        // Preserve existing identity without clobbering; attach Vivexa admin access cleanly
        const existing = await adminAuth.getUserByEmail(cleanEmail);
        uid = existing.uid;
        if (existing.disabled && status === "active") {
          await adminAuth.updateUser(uid, { disabled: false, displayName: cleanName });
        }
      } else {
        throw authError;
      }
    }

    await adminDb.collection(ADMIN_USERS_COLLECTION).doc(uid).set({
      email: cleanEmail,
      displayName: cleanName,
      jobTitle: jobTitle ? String(jobTitle).trim() : null,
      departments: Array.isArray(departments) ? departments : [],
      reportingManagerId: reportingManagerId || null,
      status,
      isSuperAdmin: Boolean(isSuperAdmin),
      permissions: permissions || {},
      capabilities: capabilities || {},
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
      createdById: performer.uid,
    });

    // Keep centralized unified_users directory synchronized without stripping VIT membership
    const unifiedRef = adminDb.collection(UNIFIED_USERS_COLLECTION).doc(cleanEmail);
    const unifiedSnap = await unifiedRef.get();
    const existingUnified = unifiedSnap.exists
      ? (unifiedSnap.data() as Record<string, unknown>)
      : null;
    const existingOrgs =
      (existingUnified?.organizations as Record<string, unknown>) || {};

    await unifiedRef.set(
      {
        email: cleanEmail,
        displayName: cleanName,
        jobTitle: jobTitle ? String(jobTitle).trim() : null,
        primaryAuthUid: uid,
        status: existingUnified?.status || status,
        isPrimarySuperAdmin: false,
        isGlobalSuperAdmin: Boolean(existingUnified?.isGlobalSuperAdmin),
        organizations: {
          ...existingOrgs,
          vivexa: {
            enabled: status === "active",
            isSuperAdmin: Boolean(isSuperAdmin),
            departments: Array.isArray(departments) ? departments : [],
            permissions: permissions || {},
            capabilities: capabilities || {},
            reportingManagerId: reportingManagerId || null,
          },
          vit: existingOrgs.vit || {
            enabled: false,
            role: "Admin",
            assignedBatchIds: [],
          },
        },
        createdAt: existingUnified?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        createdBy: existingUnified?.createdBy || performer.email,
      },
      { merge: true },
    );

    await adminDb.collection("audit_logs").add({
      actorId: performer.uid,
      actorName: performer.displayName,
      actorEmail: performer.email,
      action: "user.create",
      module: "users",
      resourceType: "user",
      resourceId: uid,
      resourceName: cleanName,
      details: {
        email: cleanEmail,
        departments,
        status,
        isSuperAdmin,
      },
      timestamp: FieldValue.serverTimestamp(),
    });

    return NextResponse.json(
      {
        success: true,
        uid,
        resetLink,
      },
      { status: 201 },
    );
  } catch (error: unknown) {
    const { status, error: message } = getApiErrorResponsePayload(
      error,
      "Failed to create user",
    );
    return NextResponse.json({ error: message }, { status });
  }
}

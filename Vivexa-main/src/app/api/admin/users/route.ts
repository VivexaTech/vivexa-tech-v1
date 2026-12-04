import { NextRequest, NextResponse } from "next/server";
import { verifyAdminNotTrainerRequest, VitAuthError } from "@/lib/vit/verifyAdminRequest";
import { getAdminAuth, getAdminDb } from "@/lib/vit/firebaseAdmin";
import {
  getAdminAuth as getVivexaAdminAuth,
  getAdminDb as getVivexaAdminDb,
  isVivexaAdminConfigured,
} from "@/lib/firebase/admin";
import {
  isPrimarySuperAdminEmail,
  UNIFIED_USERS_COLLECTION,
} from "@/lib/unified-constants";
import { FieldValue } from "firebase-admin/firestore";
import { generateSecurePassword, validatePasswordStrength } from "@/lib/vit/passwordUtils";
import { logServerAudit } from "@/lib/vit/serverAudit";

export const runtime = "nodejs";

async function nextStaffId(role: string): Promise<string> {
  const db = getAdminDb();
  const isTrainer = role === "Trainer" || role === "Teaching Team";
  const counterKey = isTrainer ? "staff_trainer_counter" : "staff_admin_counter";
  const prefix = isTrainer ? "TRN" : "ADM";

  return db.runTransaction(async (tx) => {
    const ref = db.collection("metadata").doc(counterKey);
    const snap = await tx.get(ref);
    const count = (snap.exists ? snap.data()?.count || 0 : 0) + 1;
    tx.set(ref, { count }, { merge: true });
    return `${prefix}-${String(count).padStart(3, "0")}`;
  });
}

export async function POST(request: NextRequest) {
  try {
    const performer = await verifyAdminNotTrainerRequest(request);
    const body = await request.json();

    const { fullName, email, role, password, useGeneratedPassword = true, status = "active" } = body;

    const emailLower = String(email || "")
      .trim()
      .toLowerCase();
    if (!fullName?.trim() || !emailLower) {
      return NextResponse.json({ error: "Full name and email are required." }, { status: 400 });
    }
    if (isPrimarySuperAdminEmail(emailLower)) {
      return NextResponse.json(
        { error: "Primary Super Admin permissions are managed globally and cannot be overwritten here." },
        { status: 403 },
      );
    }

    const allowedRoles =
      performer.role === "Super Admin"
        ? ["Admin", "Trainer", "Super Admin"]
        : ["Admin", "Trainer"];
    if (!allowedRoles.includes(role)) {
      return NextResponse.json(
        { error: performer.role === "Super Admin" ? "Invalid role." : "Admins can only create Admin or Trainer users." },
        { status: 400 }
      );
    }

    let temporaryPassword = "";
    if (useGeneratedPassword) {
      temporaryPassword = generateSecurePassword(12);
    } else {
      temporaryPassword = String(password || "");
      const err = validatePasswordStrength(temporaryPassword);
      if (err) return NextResponse.json({ error: err }, { status: 400 });
    }

    const db = getAdminDb();
    const auth = getAdminAuth();

    const existingUser = await db.collection("users").doc(emailLower).get();
    if (existingUser.exists) {
      return NextResponse.json({ error: "A user with this email already exists." }, { status: 409 });
    }

    let uid: string;
    try {
      const userRecord = await auth.createUser({
        email: emailLower,
        password: temporaryPassword,
        displayName: fullName.trim(),
        disabled: status !== "active",
      });
      uid = userRecord.uid;
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === "auth/email-already-exists") {
        return NextResponse.json({ error: "Firebase account already exists for this email." }, { status: 409 });
      }
      throw err;
    }

    const staffId = await nextStaffId(role);

    await db.collection("users").doc(emailLower).set({
      uid,
      staffId,
      fullName: fullName.trim(),
      email: emailLower,
      role,
      status,
      mustChangePassword: true,
      assignedBatchIds: [],
      createdBy: performer.email,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    await logServerAudit(performer, "user_created", {
      targetEmail: emailLower,
      targetUserId: staffId,
      details: `${role} account created — ${fullName.trim()}`,
    });

    if (isVivexaAdminConfigured()) {
      const vivexaDb = getVivexaAdminDb();
      const vivexaAuth = getVivexaAdminAuth();
      if (vivexaDb && vivexaAuth) {
        try {
          let vUid: string | null = null;
          try {
            const vRec = await vivexaAuth.getUserByEmail(emailLower);
            vUid = vRec.uid;
          } catch {
            // Optional Vivexa Auth record created upon unified sync or first login
          }
          const unifiedRef = vivexaDb.collection(UNIFIED_USERS_COLLECTION).doc(emailLower);
          const uSnap = await unifiedRef.get();
          const uData = uSnap.exists ? (uSnap.data() as Record<string, unknown>) : null;
          const orgs = (uData?.organizations as Record<string, unknown>) || {};
          await unifiedRef.set(
            {
              email: emailLower,
              displayName: fullName.trim(),
              ...(vUid ? { primaryAuthUid: vUid } : {}),
              vitAuthUid: uid,
              status: uData?.status || status,
              isPrimarySuperAdmin: false,
              isGlobalSuperAdmin: Boolean(uData?.isGlobalSuperAdmin),
              organizations: {
                vivexa: orgs.vivexa || { enabled: false, isSuperAdmin: false, departments: [] },
                vit: {
                  enabled: status === "active",
                  role,
                  staffId,
                  assignedBatchIds: [],
                },
              },
              createdAt: uData?.createdAt || new Date().toISOString(),
              updatedAt: new Date().toISOString(),
              createdBy: uData?.createdBy || performer.email,
            },
            { merge: true },
          );
        } catch (syncErr) {
          console.error("Unified directory sync warning (VIT user create):", syncErr);
        }
      }
    }

    return NextResponse.json({
      success: true,
      email: emailLower,
      staffId,
      role,
      temporaryPassword,
      mustChangePassword: true,
      message: "User created. Share credentials securely. Password change required on first login.",
    });
  } catch (error) {
    if (error instanceof VitAuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    const message = error instanceof Error ? error.message : "Failed to create user";
    const status = message.includes("Forbidden") ? 403 : message.includes("Unauthorized") ? 401 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}

import { NextRequest, NextResponse } from "next/server";
import { verifyAdminRequest, VitAuthError } from "@/lib/vit/verifyAdminRequest";
import { getAdminAuth, getAdminDb } from "@/lib/vit/firebaseAdmin";
import {
  getAdminAuth as getVivexaAdminAuth,
  isVivexaAdminConfigured,
} from "@/lib/firebase/admin";
import { FieldValue } from "firebase-admin/firestore";
import { validatePasswordStrength } from "@/lib/vit/passwordUtils";
import { logServerAudit } from "@/lib/vit/serverAudit";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const admin = await verifyAdminRequest(request);
    const { newPassword } = await request.json();

    const strengthErr = validatePasswordStrength(String(newPassword || ""));
    if (strengthErr) {
      return NextResponse.json({ error: strengthErr }, { status: 400 });
    }

    const auth = getAdminAuth();
    await auth.updateUser(admin.uid, { password: newPassword });

    // Keep unified single identity synchronized in Vivexa Auth when configured
    if (isVivexaAdminConfigured()) {
      const vivexaAuth = getVivexaAdminAuth();
      if (vivexaAuth) {
        const vUser = await vivexaAuth.getUserByEmail(admin.email).catch(() => null);
        if (vUser) {
          await vivexaAuth.updateUser(vUser.uid, { password: newPassword }).catch(() => {});
        }
      }
    }

    const db = getAdminDb();
    const userRef = db.collection("users").doc(admin.email);
    await userRef.set(
      {
        mustChangePassword: false,
        passwordChangedAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );

    await logServerAudit(admin, "password_changed", {
      targetEmail: admin.email,
      details: "Password changed successfully",
    });

    return NextResponse.json({ success: true, mustChangePassword: false });
  } catch (error) {
    if (error instanceof VitAuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    const message = error instanceof Error ? error.message : "Password change failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

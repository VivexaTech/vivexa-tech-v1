import { NextRequest, NextResponse } from "next/server";
import { verifyAdminNotTrainerRequest, VitAuthError } from "@/lib/vit/verifyAdminRequest";
import { getAdminAuth, getAdminDb } from "@/lib/vit/firebaseAdmin";
import { FieldValue } from "firebase-admin/firestore";
import { generateSecurePassword, validatePasswordStrength } from "@/lib/vit/passwordUtils";
import { logServerAudit } from "@/lib/vit/serverAudit";
import { isPrimarySuperAdminEmail } from "@/lib/unified-constants";

export const runtime = "nodejs";

type Params = { params: Promise<{ userId: string }> };

function resolveErrorStatus(error: unknown): { status: number; message: string } {
  if (error instanceof VitAuthError) {
    return { status: error.status, message: error.message };
  }
  const message = error instanceof Error ? error.message : "Password reset failed";
  if (message.startsWith("Unauthorized")) return { status: 401, message };
  if (message.startsWith("Forbidden")) return { status: 403, message };
  if (message.startsWith("Server configuration")) return { status: 503, message };
  return { status: 500, message };
}

export async function POST(request: NextRequest, { params }: Params) {
  try {
    const performer = await verifyAdminNotTrainerRequest(request);
    const { userId } = await params;
    const body = await request.json().catch(() => ({}));
    const { password, useGeneratedPassword = true } = body;

    const emailKey = decodeURIComponent(userId).trim().toLowerCase();
    if (isPrimarySuperAdminEmail(emailKey) && !isPrimarySuperAdminEmail(performer.email)) {
      return NextResponse.json(
        { error: "Forbidden: Only Primary Super Admin can reset Primary Super Admin password." },
        { status: 403 },
      );
    }

    const db = getAdminDb();
    const auth = getAdminAuth();

    let userSnap = await db.collection("users").doc(emailKey).get();
    if (!userSnap.exists) {
      const fallback = await db
        .collection("users")
        .where("email", "==", emailKey)
        .limit(1)
        .get();
      if (!fallback.empty) {
        userSnap = fallback.docs[0];
      }
    }

    if (!userSnap.exists) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    const userData = userSnap.data()!;
    if (userData.email === performer.email) {
      return NextResponse.json(
        { error: "Use Change Password to update your own password." },
        { status: 400 },
      );
    }
    if (performer.role !== "Super Admin" && userData.role === "Super Admin") {
      return NextResponse.json(
        { error: "Only Super Admin can reset Super Admin passwords." },
        { status: 403 },
      );
    }

    const uid = userData.uid as string;
    if (!uid) {
      return NextResponse.json(
        { error: "User has no linked Firebase Auth account." },
        { status: 400 },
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

    await auth.updateUser(uid, { password: temporaryPassword });
    await userSnap.ref.update({
      mustChangePassword: true,
      updatedAt: FieldValue.serverTimestamp(),
      lastPasswordResetBy: performer.email,
      lastPasswordResetAt: FieldValue.serverTimestamp(),
    });

    await logServerAudit(performer, "password_reset", {
      targetEmail: emailKey,
      targetUserId: userData.staffId || emailKey,
      details: `Password reset for ${userData.fullName || emailKey}`,
    });

    return NextResponse.json({
      success: true,
      email: emailKey,
      staffId: userData.staffId,
      temporaryPassword,
      mustChangePassword: true,
      message: "Password reset. User must change password on next login.",
    });
  } catch (error) {
    const { status, message } = resolveErrorStatus(error);
    return NextResponse.json({ error: message }, { status });
  }
}

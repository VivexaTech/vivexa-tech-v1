import { NextRequest, NextResponse } from "next/server";
import { verifyAdminNotTrainerRequest, VitAuthError } from "@/lib/vit/verifyAdminRequest";
import { getAdminAuth, getAdminDb } from "@/lib/vit/firebaseAdmin";
import { FieldValue } from "firebase-admin/firestore";
import { logServerAudit } from "@/lib/vit/serverAudit";
import { isPrimarySuperAdminEmail } from "@/lib/unified-constants";

export const runtime = "nodejs";

type Params = { params: Promise<{ userId: string }> };

function resolveVitErrorStatus(error: unknown): { status: number; message: string } {
  if (error instanceof VitAuthError) {
    return { status: error.status, message: error.message };
  }
  const message = error instanceof Error ? error.message : "Operation failed";
  if (message.startsWith("Unauthorized")) return { status: 401, message };
  if (message.startsWith("Forbidden")) return { status: 403, message };
  if (message.startsWith("Server configuration")) return { status: 503, message };
  return { status: 500, message };
}

async function findVitUserDoc(emailKey: string) {
  const db = getAdminDb();
  const byId = await db.collection("users").doc(emailKey).get();
  if (byId.exists) return byId;
  const byField = await db
    .collection("users")
    .where("email", "==", emailKey)
    .limit(1)
    .get();
  if (!byField.empty) return byField.docs[0];
  return null;
}

export async function PATCH(request: NextRequest, { params }: Params) {
  try {
    const performer = await verifyAdminNotTrainerRequest(request);
    const { userId } = await params;
    const { status } = await request.json();

    const emailKey = decodeURIComponent(userId).trim().toLowerCase();
    if (isPrimarySuperAdminEmail(emailKey)) {
      return NextResponse.json(
        { error: "Primary Super Admin account cannot be suspended or modified here." },
        { status: 403 },
      );
    }
    if (emailKey === performer.email) {
      return NextResponse.json(
        { error: "You cannot change your own status." },
        { status: 400 },
      );
    }

    const snap = await findVitUserDoc(emailKey);
    if (!snap) return NextResponse.json({ error: "User not found." }, { status: 404 });

    const targetRole = String(snap.data()?.role || "");
    if (performer.role !== "Super Admin" && targetRole === "Super Admin") {
      return NextResponse.json(
        { error: "Only Super Admin can modify Super Admin accounts." },
        { status: 403 },
      );
    }

    const auth = getAdminAuth();
    const newStatus = status === "active" ? "active" : "suspended";
    await snap.ref.update({
      status: newStatus,
      updatedAt: FieldValue.serverTimestamp(),
    });

    const uid = snap.data()?.uid as string | undefined;
    if (uid) {
      await auth.updateUser(uid, { disabled: newStatus !== "active" });
      if (newStatus !== "active") {
        await auth.revokeRefreshTokens(uid).catch(() => {});
      }
    }

    await logServerAudit(
      performer,
      newStatus === "active" ? "user_activated" : "user_deactivated",
      {
        targetEmail: emailKey,
        details: `Status set to ${newStatus}`,
      },
    );

    return NextResponse.json({ success: true, status: newStatus });
  } catch (error) {
    const { status, message } = resolveVitErrorStatus(error);
    return NextResponse.json({ error: message }, { status });
  }
}

export async function DELETE(request: NextRequest, { params }: Params) {
  try {
    const performer = await verifyAdminNotTrainerRequest(request);
    const { userId } = await params;
    const emailKey = decodeURIComponent(userId).trim().toLowerCase();

    if (isPrimarySuperAdminEmail(emailKey)) {
      return NextResponse.json(
        { error: "Primary Super Admin account cannot be deleted." },
        { status: 403 },
      );
    }
    if (emailKey === performer.email) {
      return NextResponse.json(
        { error: "You cannot delete yourself." },
        { status: 400 },
      );
    }

    const snap = await findVitUserDoc(emailKey);
    if (!snap) return NextResponse.json({ error: "User not found." }, { status: 404 });

    const targetRole = String(snap.data()?.role || "");
    if (performer.role !== "Super Admin" && targetRole === "Super Admin") {
      return NextResponse.json(
        { error: "Only Super Admin can delete Super Admin accounts." },
        { status: 403 },
      );
    }

    const auth = getAdminAuth();
    const uid = snap.data()?.uid as string | undefined;
    if (uid) {
      try {
        await auth.deleteUser(uid);
      } catch {
        /* auth user may already be removed */
      }
    }

    await snap.ref.delete();
    await logServerAudit(performer, "user_deleted", {
      targetEmail: emailKey,
      details: `Deleted user ${snap.data()?.fullName || emailKey}`,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    const { status, message } = resolveVitErrorStatus(error);
    return NextResponse.json({ error: message }, { status });
  }
}

import { NextResponse } from "next/server";
import {
  getVivexaAdminProjectId,
  isVivexaAdminConfigured,
} from "@/lib/firebase/admin";
import {
  getVivexaFirebaseProjectId,
  isVivexaFirebaseConfigured,
} from "@/lib/firebase/client";
import {
  getVitAdminProjectId,
  isAdminConfigured as isVitAdminConfigured,
} from "@/lib/vit/firebaseAdmin";
import {
  getVitFirebaseProjectId,
  isVitFirebaseConfigured,
} from "@/lib/vit/firebase";
import { getSharedCloudinaryStatus } from "@/lib/cloudinary";
import { isEmailConfigured } from "@/lib/vit/emailService";
import { isCloudflareConfigured } from "@/lib/vit/streaming/cloudflare";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const vitClientProjectId = getVitFirebaseProjectId();
  const vitAdminProjectId = getVitAdminProjectId();
  const vivexaClientProjectId = getVivexaFirebaseProjectId();
  const vivexaAdminProjectId = getVivexaAdminProjectId();

  const isolated =
    !vitClientProjectId ||
    !vivexaClientProjectId ||
    vitClientProjectId !== vivexaClientProjectId;

  const adminIsolated =
    !vitAdminProjectId ||
    !vivexaAdminProjectId ||
    vitAdminProjectId !== vivexaAdminProjectId;

  return NextResponse.json({
    isolated: isolated && adminIsolated,
    vit: {
      clientConfigured: isVitFirebaseConfigured(),
      clientProjectId: vitClientProjectId,
      adminConfigured: isVitAdminConfigured(),
      adminProjectId: vitAdminProjectId,
      resendConfigured: isEmailConfigured(),
      cloudflareStreamConfigured: isCloudflareConfigured(),
      youtubeConfigured: Boolean(process.env.YOUTUBE_API_KEY?.trim()),
    },
    vivexa: {
      clientConfigured: isVivexaFirebaseConfigured(),
      clientProjectId: vivexaClientProjectId,
      adminConfigured: isVivexaAdminConfigured(),
      adminProjectId: vivexaAdminProjectId,
    },
    cloudinary: getSharedCloudinaryStatus(),
  });
}

import { initializeApp, getApps, cert, type App } from "firebase-admin/app";
import { getAuth, type Auth } from "firebase-admin/auth";
import { getFirestore, type Firestore } from "firebase-admin/firestore";
import {
  normalizeClientEmail,
  normalizePrivateKey,
} from "@/lib/firebase/admin";

/**
 * Isolated Singleton Firebase Admin for Website 1 (Vivexa Institute of Technology).
 * Uses named app "vit-admin" and NEVER falls back to Website 2's FIREBASE_* vars.
 */
const VIT_ADMIN_APP_NAME = "vit-admin";

let adminApp: App | null = null;
let adminAuth: Auth | null = null;
let adminDb: Firestore | null = null;

function readServiceAccount() {
  const rawProjectId =
    process.env.VIT_FIREBASE_PROJECT_ID ||
    process.env.FIREBASE_ADMIN_PROJECT_ID ||
    process.env.NEXT_PUBLIC_VIT_FIREBASE_PROJECT_ID;
  const projectId = rawProjectId?.trim().replace(/^["']|["']$/g, "");

  const rawClientEmail =
    process.env.VIT_FIREBASE_CLIENT_EMAIL ||
    process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
  const clientEmail = rawClientEmail
    ? normalizeClientEmail(rawClientEmail)
    : undefined;

  const rawKey =
    process.env.VIT_FIREBASE_PRIVATE_KEY ||
    process.env.FIREBASE_ADMIN_PRIVATE_KEY;
  const privateKey = rawKey ? normalizePrivateKey(rawKey) : undefined;

  if (!projectId || !clientEmail || !privateKey) {
    return null;
  }

  if (
    !clientEmail.endsWith(".gserviceaccount.com") ||
    clientEmail.includes("xxxxx") ||
    clientEmail.includes("BEGIN") ||
    !privateKey.includes("BEGIN PRIVATE KEY") ||
    !privateKey.includes("\n") ||
    privateKey.includes("...")
  ) {
    return null;
  }

  const vivexaProjectId = (
    process.env.VIVEXA_FIREBASE_PROJECT_ID ||
    process.env.FIREBASE_PROJECT_ID ||
    process.env.NEXT_PUBLIC_VIVEXA_FIREBASE_PROJECT_ID ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
  )?.trim().replace(/^["']|["']$/g, "");
  if (vivexaProjectId && vivexaProjectId === projectId) {
    throw new Error(
      "Firebase Admin isolation error: VIT and Vivexa Tech cannot share the same service-account projectId.",
    );
  }

  return { projectId, clientEmail, privateKey };
}

export function isAdminConfigured(): boolean {
  try {
    return getAdminApp() !== null;
  } catch {
    return false;
  }
}

export function getVitAdminProjectId(): string | null {
  try {
    return readServiceAccount()?.projectId ?? null;
  } catch {
    return null;
  }
}

export function getAdminApp(): App {
  if (adminApp) return adminApp;

  const existing = getApps().find((app) => app.name === VIT_ADMIN_APP_NAME);
  if (existing) {
    adminApp = existing;
    return adminApp;
  }

  const serviceAccount = readServiceAccount();
  if (!serviceAccount) {
    throw new Error(
      "Server configuration error: VIT Firebase Admin SDK is not configured. Set VIT_FIREBASE_PROJECT_ID, VIT_FIREBASE_CLIENT_EMAIL, and VIT_FIREBASE_PRIVATE_KEY.",
    );
  }

  try {
    adminApp = initializeApp(
      {
        credential: cert(serviceAccount),
        projectId: serviceAccount.projectId,
      },
      VIT_ADMIN_APP_NAME,
    );
    return adminApp;
  } catch (err) {
    throw new Error(
      `Server configuration error: Invalid VIT service account (${err instanceof Error ? err.message : "cert parse failed"}).`,
    );
  }
}

export function getAdminAuth(): Auth {
  if (!adminAuth) {
    adminAuth = getAuth(getAdminApp());
  }
  return adminAuth;
}

export function getAdminDb(): Firestore {
  if (!adminDb) {
    adminDb = getFirestore(getAdminApp());
  }
  return adminDb;
}

import { getApps, initializeApp, cert, type App } from "firebase-admin/app";
import { getFirestore, type Firestore } from "firebase-admin/firestore";
import { getAuth, type Auth } from "firebase-admin/auth";

let adminApp: App | undefined;
let adminDb: Firestore | undefined;
let adminAuth: Auth | undefined;

/**
 * Normalize a Firebase service-account private key from .env / Vercel / JSON paste.
 * Common failure modes: escaped \n, wrapping quotes, trailing JSON `",`.
 */
export function normalizePrivateKey(raw: string): string {
  let key = raw.trim();

  // Trailing comma from pasting a JSON property line
  if (key.endsWith(",")) {
    key = key.slice(0, -1).trim();
  }

  const peelQuotes = (value: string) => {
    let next = value;
    while (
      (next.startsWith('"') && next.endsWith('"')) ||
      (next.startsWith("'") && next.endsWith("'"))
    ) {
      next = next.slice(1, -1).trim();
    }
    return next;
  };

  key = peelQuotes(key);
  key = key
    .replace(/\\n/g, "\n")
    .replace(/\\r/g, "\r")
    .replace(/\\"/g, '"')
    .replace(/\r\n/g, "\n")
    .trim();
  key = peelQuotes(key);

  // Prefer the PEM block if we can find it — ignores leading/trailing junk
  const pem = key.match(
    /-----BEGIN [^-]+-----[\s\S]*?-----END [^-]+-----/
  );
  if (pem) {
    return `${pem[0].trim()}\n`;
  }

  return key;
}

export function normalizeClientEmail(raw: string): string {
  let email = raw.trim().replace(/\r/g, "");
  if (email.endsWith(",")) email = email.slice(0, -1).trim();
  while (
    (email.startsWith('"') && email.endsWith('"')) ||
    (email.startsWith("'") && email.endsWith("'"))
  ) {
    email = email.slice(1, -1).trim();
  }
  // Unclosed quote in .env can swallow the next variable into this value
  const newline = email.search(/[\r\n]/);
  if (newline !== -1) {
    email = email.slice(0, newline).trim();
  }
  if (email.startsWith('"') || email.startsWith("'")) {
    email = email.slice(1).trim();
  }
  if (email.endsWith('"') || email.endsWith("'")) {
    email = email.slice(0, -1).trim();
  }
  return email;
}

const VIVEXA_ADMIN_APP_NAME = "vivexa-admin";

function getAdminCredentials() {
  const rawProjectId =
    process.env.VIVEXA_FIREBASE_PROJECT_ID ||
    process.env.FIREBASE_PROJECT_ID ||
    process.env.NEXT_PUBLIC_VIVEXA_FIREBASE_PROJECT_ID ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const projectId = rawProjectId?.trim().replace(/^["']|["']$/g, "");
  const rawClientEmail =
    process.env.VIVEXA_FIREBASE_CLIENT_EMAIL || process.env.FIREBASE_CLIENT_EMAIL;
  const clientEmail = rawClientEmail
    ? normalizeClientEmail(rawClientEmail)
    : undefined;
  const rawKey =
    process.env.VIVEXA_FIREBASE_PRIVATE_KEY || process.env.FIREBASE_PRIVATE_KEY;
  const privateKey = rawKey ? normalizePrivateKey(rawKey) : undefined;

  if (!projectId || !clientEmail || !privateKey) {
    return null;
  }

  const vitProjectId = (
    process.env.VIT_FIREBASE_PROJECT_ID ||
    process.env.FIREBASE_ADMIN_PROJECT_ID ||
    process.env.NEXT_PUBLIC_VIT_FIREBASE_PROJECT_ID
  )?.trim().replace(/^["']|["']$/g, "");
  if (vitProjectId && vitProjectId === projectId) {
    throw new Error(
      "Firebase Admin isolation error: Vivexa Tech and VIT cannot share the same service-account projectId."
    );
  }

  if (
    !clientEmail.endsWith(".gserviceaccount.com") ||
    clientEmail.includes("xxxxx") ||
    clientEmail.includes("BEGIN")
  ) {
    throw new Error(
      'VIVEXA_FIREBASE_CLIENT_EMAIL / FIREBASE_CLIENT_EMAIL is malformed. Use only the service account email (close the quote on its own line).'
    );
  }

  if (
    !privateKey.includes("BEGIN PRIVATE KEY") ||
    !privateKey.includes("\n") ||
    privateKey.includes("...")
  ) {
    throw new Error(
      'VIVEXA_FIREBASE_PRIVATE_KEY / FIREBASE_PRIVATE_KEY is malformed. Paste the private_key value only.'
    );
  }

  return { projectId, clientEmail, privateKey };
}

function getOrInitVivexaAdminApp(): App | null {
  if (adminApp) return adminApp;

  const existing = getApps().find((app) => app.name === VIVEXA_ADMIN_APP_NAME);
  if (existing) {
    adminApp = existing;
    return adminApp;
  }

  const credentials = getAdminCredentials();
  if (!credentials) return null;

  try {
    adminApp = initializeApp(
      {
        credential: cert(credentials),
        projectId: credentials.projectId,
      },
      VIVEXA_ADMIN_APP_NAME
    );
    return adminApp;
  } catch (err) {
    console.warn(
      "Vivexa Firebase Admin initialization skipped (invalid or placeholder service account):",
      err instanceof Error ? err.message : err
    );
    return null;
  }
}

export function isVivexaAdminConfigured(): boolean {
  try {
    return getOrInitVivexaAdminApp() !== null;
  } catch {
    return false;
  }
}

export function getVivexaAdminProjectId(): string | null {
  try {
    return getAdminCredentials()?.projectId ?? null;
  } catch {
    return null;
  }
}

export function getAdminDb(): Firestore | null {
  if (adminDb) return adminDb;

  const app = getOrInitVivexaAdminApp();
  if (!app) return null;

  adminDb = getFirestore(app);
  return adminDb;
}

export function getAdminAuth(): Auth | null {
  if (adminAuth) return adminAuth;

  const app = getOrInitVivexaAdminApp();
  if (!app) return null;

  adminAuth = getAuth(app);
  return adminAuth;
}

import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import { getFirestore, type Firestore } from "firebase/firestore";

const VIT_APP_NAME = "vit";

function readVitConfig() {
  return {
    apiKey: process.env.NEXT_PUBLIC_VIT_FIREBASE_API_KEY?.trim() || "",
    authDomain: process.env.NEXT_PUBLIC_VIT_FIREBASE_AUTH_DOMAIN?.trim() || "",
    projectId: process.env.NEXT_PUBLIC_VIT_FIREBASE_PROJECT_ID?.trim() || "",
    storageBucket: process.env.NEXT_PUBLIC_VIT_FIREBASE_STORAGE_BUCKET?.trim() || "",
    messagingSenderId:
      process.env.NEXT_PUBLIC_VIT_FIREBASE_MESSAGING_SENDER_ID?.trim() || "",
    appId: process.env.NEXT_PUBLIC_VIT_FIREBASE_APP_ID?.trim() || "",
  };
}

export function isVitFirebaseConfigured(): boolean {
  const cfg = readVitConfig();
  return Boolean(cfg.apiKey && cfg.projectId);
}

export function getVitFirebaseProjectId(): string | null {
  return readVitConfig().projectId || null;
}

function getVitFirebaseApp(): FirebaseApp {
  const existing = getApps().find((app) => app.name === VIT_APP_NAME);
  if (existing) {
    return existing;
  }

  const firebaseConfig = readVitConfig();
  if (!firebaseConfig.apiKey || !firebaseConfig.projectId) {
    throw new Error(
      "VIT Firebase client config is incomplete. Set NEXT_PUBLIC_VIT_FIREBASE_* environment variables.",
    );
  }

  const vivexaProjectId =
    process.env.NEXT_PUBLIC_VIVEXA_FIREBASE_PROJECT_ID?.trim() ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim();
  if (vivexaProjectId && vivexaProjectId === firebaseConfig.projectId) {
    throw new Error(
      "Firebase isolation error: VIT and Vivexa Tech cannot share the same Firebase projectId.",
    );
  }

  return initializeApp(firebaseConfig, VIT_APP_NAME);
}

let _vitAuth: Auth | undefined;
let _vitDb: Firestore | undefined;

export function getVitAuth(): Auth {
  if (!_vitAuth) {
    _vitAuth = getAuth(getVitFirebaseApp());
  }
  return _vitAuth;
}

export function getVitDb(): Firestore {
  if (!_vitDb) {
    _vitDb = getFirestore(getVitFirebaseApp());
  }
  return _vitDb;
}

/**
 * Lazy proxies bound strictly to the named "vit" Firebase app so existing VIT
 * services can import `{ auth, db }` safely without build-time init or
 * cross-project contamination.
 */
export const auth = new Proxy({} as Auth, {
  get(_target, prop, receiver) {
    return Reflect.get(getVitAuth(), prop, receiver);
  },
});

export const db = new Proxy({} as Firestore, {
  get(_target, prop, receiver) {
    return Reflect.get(getVitDb(), prop, receiver);
  },
});

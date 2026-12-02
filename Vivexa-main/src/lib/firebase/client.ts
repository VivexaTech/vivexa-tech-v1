import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import { getFirestore, type Firestore } from "firebase/firestore";

const VIVEXA_APP_NAME = "vivexa";

function readVivexaConfig() {
  return {
    apiKey:
      process.env.NEXT_PUBLIC_VIVEXA_FIREBASE_API_KEY?.trim() ||
      process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim() ||
      "",
    authDomain:
      process.env.NEXT_PUBLIC_VIVEXA_FIREBASE_AUTH_DOMAIN?.trim() ||
      process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN?.trim() ||
      "",
    projectId:
      process.env.NEXT_PUBLIC_VIVEXA_FIREBASE_PROJECT_ID?.trim() ||
      process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim() ||
      "",
    storageBucket:
      process.env.NEXT_PUBLIC_VIVEXA_FIREBASE_STORAGE_BUCKET?.trim() ||
      process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET?.trim() ||
      "",
    messagingSenderId:
      process.env.NEXT_PUBLIC_VIVEXA_FIREBASE_MESSAGING_SENDER_ID?.trim() ||
      process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID?.trim() ||
      "",
    appId:
      process.env.NEXT_PUBLIC_VIVEXA_FIREBASE_APP_ID?.trim() ||
      process.env.NEXT_PUBLIC_FIREBASE_APP_ID?.trim() ||
      "",
  };
}

export function isVivexaFirebaseConfigured(): boolean {
  const cfg = readVivexaConfig();
  return Boolean(cfg.apiKey && cfg.projectId);
}

export function getVivexaFirebaseProjectId(): string | null {
  return readVivexaConfig().projectId || null;
}

function getFirebaseApp(): FirebaseApp {
  const existing = getApps().find((app) => app.name === VIVEXA_APP_NAME);
  if (existing) {
    return existing;
  }

  const firebaseConfig = readVivexaConfig();
  if (!firebaseConfig.apiKey || !firebaseConfig.projectId) {
    throw new Error(
      "Vivexa Tech Firebase client config is incomplete. Set NEXT_PUBLIC_VIVEXA_FIREBASE_* (or NEXT_PUBLIC_FIREBASE_*) environment variables.",
    );
  }

  const vitProjectId = process.env.NEXT_PUBLIC_VIT_FIREBASE_PROJECT_ID?.trim();
  if (vitProjectId && vitProjectId === firebaseConfig.projectId) {
    throw new Error(
      "Firebase isolation error: Vivexa Tech and VIT cannot share the same NEXT_PUBLIC_*_FIREBASE_PROJECT_ID.",
    );
  }

  return initializeApp(firebaseConfig, VIVEXA_APP_NAME);
}

let _auth: Auth | undefined;
let _db: Firestore | undefined;

export function getClientAuth(): Auth {
  if (!_auth) {
    _auth = getAuth(getFirebaseApp());
  }
  return _auth;
}

export function getClientDb(): Firestore {
  if (!_db) {
    _db = getFirestore(getFirebaseApp());
  }
  return _db;
}

/** @deprecated Prefer getClientAuth() for lazy init */
export const auth = new Proxy({} as Auth, {
  get(_target, prop, receiver) {
    return Reflect.get(getClientAuth(), prop, receiver);
  },
});

/** @deprecated Prefer getClientDb() for lazy init */
export const db = new Proxy({} as Firestore, {
  get(_target, prop, receiver) {
    return Reflect.get(getClientDb(), prop, receiver);
  },
});

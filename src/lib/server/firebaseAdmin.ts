import "server-only";
import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getFirestore, type Firestore } from "firebase-admin/firestore";
import { getAuth, type Auth } from "firebase-admin/auth";

/**
 * Firebase Admin (solo servidor).
 * Credencial en la variable de entorno FIREBASE_SERVICE_ACCOUNT:
 * el JSON completo de la cuenta de servicio (tal cual o en base64).
 */
let app: App | null = null;

function readServiceAccount(): Record<string, string> | null {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT?.trim();
  if (!raw) return null;
  try {
    const json = raw.startsWith("{") ? raw : Buffer.from(raw, "base64").toString("utf8");
    const sa = JSON.parse(json);
    if (sa.private_key) sa.private_key = String(sa.private_key).replace(/\\n/g, "\n");
    return sa;
  } catch {
    console.error("FIREBASE_SERVICE_ACCOUNT no es un JSON válido");
    return null;
  }
}

export function firebaseReady(): boolean {
  return readServiceAccount() != null;
}

function getApp(): App {
  if (app) return app;
  if (getApps().length) return (app = getApps()[0]!);
  const sa = readServiceAccount();
  if (!sa) throw new Error("FIREBASE_NOT_CONFIGURED");
  app = initializeApp({ credential: cert(sa as never), projectId: sa.project_id });
  return app;
}

let store: Firestore | null = null;
export function db(): Firestore {
  if (store) return store;
  store = getFirestore(getApp());
  try {
    // los campos opcionales vacíos (nota, email…) se omiten en vez de dar error
    store.settings({ ignoreUndefinedProperties: true, preferRest: true }); // REST: arranca mucho más rápido en Vercel
  } catch {}
  return store;
}

export function adminAuth(): Auth {
  return getAuth(getApp());
}

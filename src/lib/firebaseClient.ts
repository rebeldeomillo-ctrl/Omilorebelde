"use client";
import { getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";

/** Configuración pública de Firebase (no es secreta). */
const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? "AIzaSyDEXSQyHM1PJXw839LfySNsxUQ_GKbHci8",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? "omilo-fa82a.firebaseapp.com",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "omilo-fa82a",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID ?? "1:213995874743:web:173f7bd17ef412e0dd6032",
};

export const firebaseClientReady = !!config.apiKey && !!config.projectId;

let app: FirebaseApp | null = null;
export function clientAuth(): Auth {
  if (!app) app = getApps()[0] ?? initializeApp(config);
  return getAuth(app);
}

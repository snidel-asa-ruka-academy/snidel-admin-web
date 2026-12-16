import { initializeApp, getApps, getApp, deleteApp, type FirebaseApp } from "firebase/app";
import {
  getAuth,
  createUserWithEmailAndPassword,
  updateProfile,
  deleteUser,
  signOut,
  type Auth,
} from "firebase/auth";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? "",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? "",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID ?? "",
};

let cachedApp: FirebaseApp | null = null;
let cachedAuth: Auth | null = null;

export function isFirebaseConfigured(): boolean {
  return Boolean(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId);
}

export function getFirebaseApp(): FirebaseApp {
  if (cachedApp) return cachedApp;
  cachedApp = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  return cachedApp;
}

export function getFirebaseAuth(): Auth {
  if (cachedAuth) return cachedAuth;
  cachedAuth = getAuth(getFirebaseApp());
  return cachedAuth;
}

export async function getFreshIdToken(forceRefresh = false): Promise<string | null> {
  if (!isFirebaseConfigured()) return null;
  const auth = getFirebaseAuth();
  const user = auth.currentUser;
  if (!user) return null;
  return user.getIdToken(forceRefresh);
}

/**
 * Provisions a staff/admin Firebase account using an isolated secondary Firebase app
 * so the active Admin session is never signed out or overwritten.
 * Automatically rolls back (deletes) the newly created Firebase user if backend registration fails.
 */
export async function provisionFirebaseAccount<T>(
  input: { email: string; password: string; fullName: string },
  registerInBackend: (firebaseUid: string) => Promise<T>,
): Promise<T> {
  if (!isFirebaseConfigured()) {
    throw new Error("Thiếu cấu hình Firebase trong biến môi trường.");
  }

  const secondaryName = `staff-provision-${Date.now()}`;
  const secondaryApp = initializeApp(firebaseConfig, secondaryName);
  const secondaryAuth = getAuth(secondaryApp);

  try {
    const credential = await createUserWithEmailAndPassword(
      secondaryAuth,
      input.email.trim().toLowerCase(),
      input.password,
    );

    if (input.fullName.trim()) {
      await updateProfile(credential.user, { displayName: input.fullName.trim() });
    }

    try {
      return await registerInBackend(credential.user.uid);
    } catch (backendError) {
      await deleteUser(credential.user).catch(() => undefined);
      throw backendError;
    }
  } finally {
    await signOut(secondaryAuth).catch(() => undefined);
    await deleteApp(secondaryApp).catch(() => undefined);
  }
}

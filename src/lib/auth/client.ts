import {
  GoogleAuthProvider,
  getRedirectResult,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from "firebase/auth";
import { getFirebaseAuth } from "@/lib/firebase/client";
import { SessionError } from "@/lib/auth/errors";
import { GOOGLE_REDIRECT_FLAG } from "@/lib/auth/events";

async function exchange(user: User): Promise<void> {
  const idToken = await user.getIdToken(true);
  const response = await fetch("/api/auth/session", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ idToken }),
    credentials: "same-origin",
  });
  if (!response.ok) throw new SessionError();
}

async function finish(user: User): Promise<void> {
  try {
    await exchange(user);
  } finally {
    await signOut(getFirebaseAuth());
  }
}

/** Leaves the page for Google and comes back, so there is no popup. A browser with no tab storage cannot remember the trip, so it falls back to the popup. */
export async function signInWithGoogle(): Promise<void> {
  const provider = new GoogleAuthProvider();
  try {
    window.sessionStorage.setItem(GOOGLE_REDIRECT_FLAG, "1");
  } catch {
    const { user } = await signInWithPopup(getFirebaseAuth(), provider);
    await finish(user);
    return;
  }
  await signInWithRedirect(getFirebaseAuth(), provider);
}

/** Called once on the page load after the trip to Google */
export async function completeGoogleRedirect(): Promise<void> {
  const result = await getRedirectResult(getFirebaseAuth());
  if (result) await finish(result.user);
}

export async function signInWithEmail(email: string, password: string): Promise<void> {
  const { user } = await signInWithEmailAndPassword(getFirebaseAuth(), email, password);
  await finish(user);
}

export async function signUpWithEmail(email: string, password: string): Promise<void> {
  const { user } = await createUserWithEmailAndPassword(
    getFirebaseAuth(),
    email,
    password,
  );
  try {
    await sendEmailVerification(user);
  } catch {}
  await finish(user);
}

export async function requestPasswordReset(email: string): Promise<void> {
  try {
    await sendPasswordResetEmail(getFirebaseAuth(), email);
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code !== "auth/user-not-found" && code !== "auth/invalid-email") throw error;
  }
}

export async function signOutEverywhere(): Promise<void> {
  await fetch("/api/auth/session", { method: "DELETE", credentials: "same-origin" });
}

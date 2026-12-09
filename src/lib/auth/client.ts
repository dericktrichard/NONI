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

/** "verify" means the email is not confirmed yet: no session is made until it is */
export type EmailOutcome = "done" | "verify";

/** Asks for the visitor to land back on the site, and falls back to the plain link if the address is not allowed */
async function sendVerification(user: User, strict: boolean): Promise<void> {
  try {
    await sendEmailVerification(user, { url: `${window.location.origin}/` });
  } catch (error) {
    try {
      await sendEmailVerification(user);
    } catch (second) {
      if (strict) throw second ?? error;
    }
  }
}

export async function signInWithEmail(
  email: string,
  password: string,
): Promise<EmailOutcome> {
  const { user } = await signInWithEmailAndPassword(getFirebaseAuth(), email, password);
  if (!user.emailVerified) return "verify";
  await finish(user);
  return "done";
}

export async function signUpWithEmail(
  email: string,
  password: string,
): Promise<EmailOutcome> {
  const { user } = await createUserWithEmailAndPassword(
    getFirebaseAuth(),
    email,
    password,
  );
  await sendVerification(user, false);
  return "verify";
}

export async function resendVerification(): Promise<void> {
  const user = getFirebaseAuth().currentUser;
  if (!user) throw new SessionError();
  await sendVerification(user, true);
}

/** True once the email is confirmed and the session is made. The check reads the account fresh from Firebase. */
export async function confirmVerified(): Promise<boolean> {
  const user = getFirebaseAuth().currentUser;
  if (!user) return false;
  await user.reload();
  if (!user.emailVerified) return false;
  await finish(user);
  return true;
}

export async function abandonVerification(): Promise<void> {
  await signOut(getFirebaseAuth());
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

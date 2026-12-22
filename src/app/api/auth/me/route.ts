import { NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase/admin";
import { COL } from "@/lib/firebase/paths";
import { cleanPins, pinLimit } from "@/lib/home/pins";
import { isActive } from "@/lib/plus/rules";
import { readLook } from "@/lib/profile/look";
import { roleOf } from "@/lib/security/roles";
import { readSession } from "@/lib/security/session";

export const runtime = "nodejs";

const HEADERS = { "Cache-Control": "no-store" };

export async function GET() {
  const session = await readSession("local");
  if (session.status === "unavailable")
    return NextResponse.json(
      { error: "Try again shortly." },
      { status: 503, headers: HEADERS },
    );
  if (session.status === "none") return NextResponse.json(null, { headers: HEADERS });
  const user = session.user;

  let handle: string | null = null;
  let avatarUrl: string | null = null;
  let avatarName: string | null = null;
  let pins: string[] = [];
  let plus = false;
  try {
    const doc = await adminDb().collection(COL.users).doc(user.uid).get();
    const stored = doc.get("handle");
    handle = typeof stored === "string" ? stored : null;
    const look = readLook(doc.data() ?? {});
    avatarUrl = look.avatarUrl;
    avatarName = look.avatarName;
    pins = cleanPins(doc.get("pinnedRails"), pinLimit(isActive(doc.get("plusUntil"), Date.now())));
    plus = isActive(doc.get("plusUntil"), Date.now());
  } catch (error) {
    // A failed read must never look like a new account, or the person is asked to pick a handle again
    console.error("auth me read failed", error);
    return NextResponse.json(
      { error: "Try again shortly." },
      { status: 503, headers: HEADERS },
    );
  }

  return NextResponse.json(
    {
      uid: user.uid,
      verified: user.email_verified === true,
      role: roleOf(user),
      handle,
      avatarUrl,
      avatarName,
      pins,
      plus,
    },
    { headers: HEADERS },
  );
}

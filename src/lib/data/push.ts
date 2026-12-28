import "server-only";
import { createHash } from "node:crypto";
import { FieldValue } from "firebase-admin/firestore";
import { sendNotification } from "web-push";
import { HttpError } from "@/lib/data/feats";
import { adminDb } from "@/lib/firebase/admin";
import { COL } from "@/lib/firebase/paths";
import { PUSH, pushPayload } from "@/lib/push/rules";

export interface Device {
  endpoint: string;
  p256dh: string;
  auth: string;
}

function vapid() {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;
  return publicKey && privateKey && subject ? { publicKey, privateKey, subject } : null;
}

const endpointId = (endpoint: string): string =>
  createHash("sha256").update(endpoint).digest("hex").slice(0, 40);

export async function saveDevice(uid: string, device: Device): Promise<void> {
  if (!vapid()) throw new HttpError(503, "Alerts are not set up yet.");
  const col = adminDb().collection(COL.pushSubs);
  const ref = col.doc(endpointId(device.endpoint));
  const mine = await col.where("uid", "==", uid).limit(PUSH.maxDevices + 1).get();
  if (mine.size >= PUSH.maxDevices && !mine.docs.some((doc) => doc.id === ref.id))
    throw new HttpError(409, "Alerts are on for too many devices. Turn one off first.");
  await ref.set({ uid, ...device, createdAt: FieldValue.serverTimestamp() });
}

export async function removeDevice(uid: string, endpoint: string): Promise<void> {
  const ref = adminDb().collection(COL.pushSubs).doc(endpointId(endpoint));
  const doc = await ref.get();
  if (doc.exists && doc.get("uid") === uid) await ref.delete();
}

export async function pushToUser(
  uid: string,
  message: { text: string; href: string; tag: string },
): Promise<void> {
  const details = vapid();
  if (!details) return;
  try {
    const devices = await adminDb()
      .collection(COL.pushSubs)
      .where("uid", "==", uid)
      .limit(PUSH.maxDevices)
      .get();
    const body = pushPayload(message);
    await Promise.allSettled(
      devices.docs.map(async (doc) => {
        try {
          await sendNotification(
            {
              endpoint: String(doc.get("endpoint")),
              keys: { p256dh: String(doc.get("p256dh")), auth: String(doc.get("auth")) },
            },
            body,
            { vapidDetails: details, TTL: PUSH.ttlSeconds, timeout: PUSH.timeoutMs },
          );
        } catch (error) {
          const status = (error as { statusCode?: number }).statusCode;
          if (status === 404 || status === 410) await doc.ref.delete();
          else console.warn("push not delivered", status);
        }
      }),
    );
  } catch (error) {
    console.warn("push lookup failed", error);
  }
}

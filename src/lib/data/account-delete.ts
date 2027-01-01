import "server-only";
import { FieldValue } from "firebase-admin/firestore";
import { removeImageItems } from "@/lib/data/account-images";
import { cleanUpPlay } from "@/lib/data/account-play";
import { removeDevices, removeTitleReports } from "@/lib/data/account-extras";
import { setBoards } from "@/lib/data/standing";
import { adminDb } from "@/lib/firebase/admin";
import { adminAuth } from "@/lib/firebase/admin-auth";
import { COL } from "@/lib/firebase/paths";
import { deleteUserImage } from "@/lib/storage/r2";

const BATCH = 400;

/**
 * Removes the person. The log entry holds no id, handle or email: profile, handle, Glaze ledger, favourites (and the fan count they added), fan points, bank contributor rows, alert devices, title reports, lists, image suggestions and reports, and sign-in.
 * Feats, arguments and votes stay. They only hold an opaque id and a pseudonym, and the id
 * no longer points to anyone once the account is gone.
 */
export async function deleteAccount(uid: string): Promise<{ handle: string | null }> {
  const db = adminDb();
  const userRef = db.collection(COL.users).doc(uid);
  const user = await userRef.get();
  const stored = user.get("handle");
  const handle = typeof stored === "string" ? stored : null;

  if (handle !== null) await setBoards(uid, false).catch(() => undefined);

  const lists = await db.collection(COL.lists).where("ownerUid", "==", uid).get();
  for (let i = 0; i < lists.docs.length; i += BATCH) {
    const batch = db.batch();
    for (const doc of lists.docs.slice(i, i + BATCH)) batch.delete(doc.ref);
    await batch.commit();
  }

  const imageItems = await removeImageItems(uid);
  const play = await cleanUpPlay(uid);
  const devices = await removeDevices(uid);
  const titleReports = await removeTitleReports(uid);

  if (handle !== null) {
    const handleRef = db.collection(COL.handles).doc(handle);
    const owner = await handleRef.get();
    if (owner.exists && owner.get("uid") === uid) await handleRef.delete();
  }

  await db.recursiveDelete(userRef);

  /* Uploaded pictures are files too, and are public by address, so they go with the account */
  for (const field of ["avatarKey", "bannerKey"]) {
    const held = user.get(field);
    if (typeof held === "string") {
      await deleteUserImage(held).catch((error) =>
        console.error("account image delete failed", error),
      );
    }
  }

  const auth = adminAuth();
  await auth.revokeRefreshTokens(uid).catch(() => undefined);
  await auth.deleteUser(uid).catch((error: { code?: string }) => {
    if (error.code !== "auth/user-not-found") throw error;
  });

  await db
    .collection(COL.modLog)
    .doc()
    .create({
      targetType: "account",
      action: "delete",
      initiator: "self",
      listsDeleted: lists.size,
      imageItemsDeleted: imageItems,
      favouritesReleased: play.favourites,
      fanRowsDeleted: play.fanRows,
      bankRowsDeleted: play.bankRows,
      pushDevicesDeleted: devices,
      titleReportsDeleted: titleReports,
      at: FieldValue.serverTimestamp(),
    })
    .catch((error) => console.error("account delete log failed", error));

  return { handle };
}

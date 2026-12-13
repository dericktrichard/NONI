import "server-only";
import { createHash } from "node:crypto";
import { AwsClient } from "aws4fetch";
import { getR2Env } from "@/lib/env.r2";
import { parseList, type StoredObject } from "@/lib/storage/orphans";

const USER_KEY = /^users\/[A-Za-z0-9_-]+\/(avatar|banner)\/[0-9a-f]{20}\.webp$/;
const CHARACTER_KEY = /^characters\/[a-z0-9]+(?:-[a-z0-9]+)*\/[0-9a-f]{20}\.webp$/;
const IDOL_KEY = /^idols\/[a-z0-9]+(?:-[a-z0-9]+)*\/[0-9a-f]{20}\.webp$/;

function connect() {
  const env = getR2Env();
  const client = new AwsClient({
    accessKeyId: env.accessKeyId,
    secretAccessKey: env.secretAccessKey,
    service: "s3",
    region: "auto",
  });
  return {
    env,
    client,
    object: (key: string) =>
      `https://${env.accountId}.r2.cloudflarestorage.com/${env.bucket}/${key}`,
  };
}

const digest = (data: Buffer) =>
  createHash("sha256").update(data).digest("hex").slice(0, 20);

async function put(key: string, data: Buffer): Promise<string> {
  const { env, client, object } = connect();
  const body = new Uint8Array(data);
  const headers = {
    "content-type": "image/webp",
    "cache-control": "public, max-age=31536000, immutable",
  };

  const signed = await client.sign(object(key), { method: "PUT", headers, body });
  const response = await fetch(signed.url, {
    method: "PUT",
    headers: signed.headers,
    body,
  });
  if (!response.ok) throw new Error(`R2 upload failed with status ${response.status}`);

  return `${env.publicUrl}/${key}`;
}

export const putImage = (slug: string, data: Buffer) =>
  put(`characters/${slug}/${digest(data)}.webp`, data);

export const putUserImage = (uid: string, kind: "avatar" | "banner", data: Buffer) =>
  put(`users/${uid}/${kind}/${digest(data)}.webp`, data);

export const putIdolImage = (slug: string, data: Buffer) =>
  put(`idols/${slug}/${digest(data)}.webp`, data);

async function remove(url: string, allowed: RegExp): Promise<void> {
  const { env, client, object } = connect();
  if (!url.startsWith(`${env.publicUrl}/`)) return;
  const key = url.slice(env.publicUrl.length + 1);
  if (!allowed.test(key)) return;

  const signed = await client.sign(object(key), { method: "DELETE" });
  const response = await fetch(signed.url, { method: "DELETE", headers: signed.headers });
  if (!response.ok && response.status !== 404)
    throw new Error(`R2 delete failed with status ${response.status}`);
}

/** Deletes an image this app stored for a user. Any other address is ignored. */
export const deleteUserImage = (url: string) => remove(url, USER_KEY);

/** Deletes a character image this app stored. Any other address is ignored. */
export const deleteCharacterImage = (url: string) => remove(url, CHARACTER_KEY);

/** Deletes an idol image this app stored. The orphan sweep does not list `idols/`, so replaced photos are deleted here. */
export const deleteIdolImage = (url: string) => remove(url, IDOL_KEY);

/** Every image file this app stored, for the orphan sweep */
export async function listStored(): Promise<StoredObject[]> {
  const { env, client } = connect();
  const base = `https://${env.accountId}.r2.cloudflarestorage.com/${env.bucket}`;
  const found: StoredObject[] = [];

  for (const prefix of ["characters/", "users/"]) {
    let token: string | null = null;
    do {
      const query = new URLSearchParams({ "list-type": "2", prefix, "max-keys": "1000" });
      if (token) query.set("continuation-token", token);
      const signed = await client.sign(`${base}?${query}`, { method: "GET" });
      const response = await fetch(signed.url, { headers: signed.headers });
      if (!response.ok) throw new Error(`R2 list failed with status ${response.status}`);
      const page = parseList(await response.text());
      found.push(...page.objects);
      token = page.next;
    } while (token);
  }
  return found;
}

import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { HttpError } from "@/lib/data/feats";
import { saveIdolImage } from "@/lib/data/idol-edit";
import { SLUG_RE } from "@/lib/firebase/paths";
import { guardRequest } from "@/lib/security/guard";
import { detectImageType } from "@/lib/storage/image-type";
import { IMAGE, processImage } from "@/lib/storage/images";
import { putIdolImage } from "@/lib/storage/r2";
import { creditField, sourceField } from "@/lib/validation/image-meta";

export const runtime = "nodejs";

const RULE = {
  scope: "admin-idol-image",
  limit: 100,
  windowMs: 60 * 60_000,
  role: "admin",
} as const;

const reply = (body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** One photo for one idol. Credit and an https source link are required and stored with it. */
export async function POST(request: Request) {
  const checked = await guardRequest(request, RULE);
  if (!checked.ok) return checked.response;

  const declared = Number(request.headers.get("content-length"));
  if (!Number.isFinite(declared) || declared <= 0 || declared > IMAGE.maxBytes + 8192) {
    return reply({ error: "Image must be under 4 MB." }, 413);
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return reply({ error: "Invalid request." }, 400);
  }

  const slug = form.get("slug");
  const file = form.get("file");
  if (typeof slug !== "string" || slug.length > 80 || !SLUG_RE.test(slug)) {
    return reply({ error: "Invalid request." }, 400);
  }
  if (!(file instanceof File) || file.size === 0) return reply({ error: "Invalid request." }, 400);
  if (file.size > IMAGE.maxBytes) return reply({ error: "Image must be under 4 MB." }, 413);

  const credit = creditField.safeParse(form.get("credit"));
  const source = sourceField.safeParse(form.get("source"));
  if (!credit.success || !source.success) {
    return reply({ error: "Add the credit and an https source link." }, 400);
  }

  const input = Buffer.from(await file.arrayBuffer());
  if (!detectImageType(input)) return reply({ error: "Use a JPEG, PNG or WebP image." }, 415);

  let output: Buffer;
  try {
    output = await processImage(input);
  } catch {
    return reply({ error: "Could not read that image." }, 422);
  }

  try {
    const url = await putIdolImage(slug, output);
    await saveIdolImage({
      slug,
      url,
      credit: credit.data,
      source: source.data,
      actorUid: checked.user.uid,
    });
    revalidatePath("/idols");
    revalidatePath(`/idols/${slug}`);
    return reply({ url });
  } catch (error) {
    if (error instanceof HttpError) return reply({ error: error.message }, error.status);
    console.error("idol image failed", error);
    return reply({ error: "Could not store the image." }, 502);
  }
}

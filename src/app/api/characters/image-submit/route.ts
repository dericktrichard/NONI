import { NextResponse } from "next/server";
import { assertCanSubmit, recordSubmission } from "@/lib/data/image-submissions";
import { HttpError } from "@/lib/data/feats";
import { SLUG_RE } from "@/lib/firebase/paths";
import { guardRequest, type Rule } from "@/lib/security/guard";
import { detectImageType } from "@/lib/storage/image-type";
import { IMAGE, processImage } from "@/lib/storage/images";
import { putImage } from "@/lib/storage/r2";
import { creditField, sourceField } from "@/lib/validation/image-meta";

export const runtime = "nodejs";

const RULE: Rule = { scope: "character-image-submit", limit: 10, windowMs: 60 * 60_000 };

const reply = (body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** A reader suggests an image for a character that has none. It is stored but not shown until a moderator approves it. */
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
  if (typeof slug !== "string" || slug.length > 80 || !SLUG_RE.test(slug))
    return reply({ error: "Invalid request." }, 400);
  if (!(file instanceof File) || file.size === 0)
    return reply({ error: "Invalid request." }, 400);
  if (file.size > IMAGE.maxBytes) return reply({ error: "Image must be under 4 MB." }, 413);
  if (form.get("rights") !== "1") {
    return reply({ error: "Confirm you made the image or have permission to share it." }, 400);
  }

  const credit = creditField.safeParse(form.get("credit"));
  const source = sourceField.safeParse(form.get("source"));
  if (!credit.success || !source.success) {
    return reply({ error: "Add the credit and an https source link." }, 400);
  }

  try {
    await assertCanSubmit(checked.user.uid, slug);

    const input = Buffer.from(await file.arrayBuffer());
    if (!detectImageType(input)) return reply({ error: "Use a JPEG, PNG or WebP image." }, 415);

    let output: Buffer;
    try {
      output = await processImage(input);
    } catch {
      return reply({ error: "Could not read that image." }, 422);
    }

    const url = await putImage(slug, output);
    await recordSubmission({
      uid: checked.user.uid,
      slug,
      url,
      credit: credit.data,
      source: source.data,
    });
    return reply({ ok: true }, 201);
  } catch (error) {
    if (error instanceof HttpError) return reply({ error: error.message }, error.status);
    console.error("image submission failed", error);
    return reply({ error: "Could not take the image." }, 502);
  }
}

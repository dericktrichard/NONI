import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { parseCode } from "@/lib/codes/format";
import { findImageTarget, saveCharacterImage } from "@/lib/data/admin-images";
import { guardRequest } from "@/lib/security/guard";
import { detectImageType } from "@/lib/storage/image-type";
import { IMAGE, processImage } from "@/lib/storage/images";
import { putImage } from "@/lib/storage/r2";
import { creditField, sourceField } from "@/lib/validation/image-meta";

export const runtime = "nodejs";

const RULE = {
  scope: "admin-image-batch",
  limit: 1000,
  windowMs: 60 * 60_000,
  role: "admin",
} as const;

const reply = (body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** One image of a batch. The file is matched to its character by the admin code, and the credit and source are stored with it. */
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

  const rawCode = form.get("code");
  const code = typeof rawCode === "string" ? parseCode(rawCode)?.code : undefined;
  const file = form.get("file");
  if (!code || !(file instanceof File) || file.size === 0) {
    return reply({ error: "Invalid request." }, 400);
  }
  if (file.size > IMAGE.maxBytes) return reply({ error: "Image must be under 4 MB." }, 413);

  const credit = creditField.safeParse(form.get("credit"));
  const source = sourceField.safeParse(form.get("source"));
  if (!credit.success || !source.success) {
    return reply({ error: "Add the credit and an https source link." }, 400);
  }

  try {
    const target = await findImageTarget(code, form.get("replace") === "1");
    if (target.status === "unknown") return reply({ status: "unknown" }, 404);
    if (target.status === "skipped") return reply({ status: "skipped", slug: target.slug });

    const input = Buffer.from(await file.arrayBuffer());
    if (!detectImageType(input)) return reply({ error: "Use a JPEG, PNG or WebP image." }, 415);

    let output: Buffer;
    try {
      output = await processImage(input);
    } catch {
      return reply({ error: "Could not read that image." }, 422);
    }

    const url = await putImage(target.slug, output);
    await saveCharacterImage({
      slug: target.slug,
      code,
      url,
      credit: credit.data,
      source: source.data,
      actorUid: checked.user.uid,
    });
    revalidatePath(`/characters/${target.slug}`);
    revalidatePath("/");
    return reply({ status: "done", slug: target.slug, url });
  } catch (error) {
    console.error("batch image failed", error);
    return reply({ error: "Could not store the image." }, 502);
  }
}

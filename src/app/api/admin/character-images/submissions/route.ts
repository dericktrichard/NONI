import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { HttpError } from "@/lib/data/feats";
import { moderateSubmission } from "@/lib/data/image-submissions";
import { guardWrite, type Rule } from "@/lib/security/guard";
import { moderateSubmissionSchema } from "@/lib/validation/image-submission";

export const runtime = "nodejs";

const NO_STORE = { "Cache-Control": "no-store" };
const RULE: Rule = {
  scope: "image-submission-moderate",
  limit: 200,
  windowMs: 60 * 60_000,
  role: "moderator",
};

export async function POST(request: Request) {
  const guarded = await guardWrite(request, RULE, moderateSubmissionSchema, 1_024);
  if (!guarded.ok) return guarded.response;

  try {
    await moderateSubmission(guarded.user.uid, guarded.body);
    if (guarded.body.action === "approve") {
      revalidatePath(`/characters/${guarded.body.slug}`);
      revalidatePath("/");
    }
    return NextResponse.json({ ok: true }, { headers: NO_STORE });
  } catch (error) {
    if (error instanceof HttpError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status, headers: NO_STORE },
      );
    }
    console.error("image submission moderation failed", error);
    return NextResponse.json(
      { error: "Something went wrong." },
      { status: 500, headers: NO_STORE },
    );
  }
}

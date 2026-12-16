import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { rerankIdols } from "@/lib/data/idols";
import { rerankIfPending } from "@/lib/data/rerank-soon";
import { adminDb } from "@/lib/firebase/admin";
import { isCronRequest } from "@/lib/security/cron";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

/** Daily recount of the idol ranking, so favourites move it without a button press. Safe to repeat. */
export async function GET(request: Request) {
  if (!isCronRequest(request)) {
    return NextResponse.json({ error: "Not allowed." }, { status: 401, headers: NO_STORE });
  }

  try {
    const result = await rerankIdols();
    await rerankIfPending(adminDb()).catch((error) => console.error("character recount failed", error));
    revalidatePath("/");
    revalidatePath("/idols");
    return NextResponse.json(result, { headers: NO_STORE });
  } catch (error) {
    console.error("idol recount failed", error);
    return NextResponse.json({ error: "Recount failed." }, { status: 500, headers: NO_STORE });
  }
}

import { NextResponse } from "next/server";
import { exportAccount } from "@/lib/data/account-export";
import { guardRequest, type Rule } from "@/lib/security/guard";

export const runtime = "nodejs";

const RULE: Rule = {
  scope: "account-export",
  limit: 3,
  windowMs: 60 * 60_000,
  allowUnverified: true,
};

export async function POST(request: Request) {
  const checked = await guardRequest(request, RULE);
  if (!checked.ok) return checked.response;

  try {
    const data = await exportAccount(checked.user.uid);
    return new NextResponse(JSON.stringify(data, null, 2), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": 'attachment; filename="noni-data.json"',
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("account export failed", error);
    return NextResponse.json(
      { error: "Could not prepare your data. Try again." },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}

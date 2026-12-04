import { NextRequest, NextResponse } from "next/server";
import { unsubscribeAction } from "@/lib/actions/email-actions";

// RFC 8058 one-click unsubscribe (mail clients POST here).
export async function POST(req: NextRequest) {
  const token = new URL(req.url).searchParams.get("t") || "";
  const res = await unsubscribeAction(token);
  return NextResponse.json({ ok: res.ok }, { status: res.ok ? 200 : 400 });
}

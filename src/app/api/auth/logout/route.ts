import { NextResponse } from "next/server";
import { clearSessionCookie } from "@/lib/api-auth";

export async function POST() {
  const res = NextResponse.json({ ok: true }, { status: 200 });
  return clearSessionCookie(res);
}

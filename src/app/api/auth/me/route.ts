import { NextResponse } from "next/server";
import { clearSessionCookie, getAuthenticatedUser } from "@/lib/api-auth";

export async function GET() {
  const auth = await getAuthenticatedUser();
  if (!auth) {
    return NextResponse.json({ authenticated: false, user: null }, { status: 200 });
  }
  return NextResponse.json({ authenticated: true, user: auth.user }, { status: 200 });
}

export async function POST() {
  const res = NextResponse.json({ ok: true }, { status: 200 });
  return clearSessionCookie(res);
}

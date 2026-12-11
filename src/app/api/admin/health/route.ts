import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/api-auth";
import { getRealSystemHealth } from "@/lib/data/store";

export async function GET() {
  const auth = await requireApiAuth(["admin"]);
  if (!auth.ok) return auth.response;

  const health = await getRealSystemHealth();
  return NextResponse.json({ ok: true, health }, { status: 200 });
}

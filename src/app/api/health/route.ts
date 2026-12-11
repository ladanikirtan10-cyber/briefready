import { NextResponse } from "next/server";
import { getRealSystemHealth } from "@/lib/data/store";

export async function GET() {
  const health = await getRealSystemHealth();
  return NextResponse.json({
    ok: true,
    service: "BriefReady",
    health,
  });
}

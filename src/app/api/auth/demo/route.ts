import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { DEMO_ACCOUNTS } from "@/db/seed-data";
import { toSafeUser } from "@/lib/auth";
import { attachSessionCookie } from "@/lib/api-auth";
import { findUserById, updateUserLastLogin } from "@/lib/data/store";

const DemoSchema = z.object({
  role: z.enum(["client", "freelancer", "admin"]),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = DemoSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid demo role." }, { status: 400 });
    }

    const targetMeta = DEMO_ACCOUNTS[parsed.data.role];
    const user = await findUserById(targetMeta.id);

    if (!user) {
      return NextResponse.json(
        { error: "Demo account is unavailable." },
        { status: 500 }
      );
    }

    if (!user.isActive) {
      return NextResponse.json(
        { error: "This demo account is currently deactivated." },
        { status: 403 }
      );
    }

    await updateUserLastLogin(user.id);
    const safeUser = toSafeUser({
      ...user,
      lastLoginAt: new Date().toISOString(),
    });

    const res = NextResponse.json(
      { ok: true, user: safeUser, demoMode: true },
      { status: 200 }
    );
    return attachSessionCookie(res, safeUser, false);
  } catch (err) {
    console.error("[Auth Demo] Error:", err instanceof Error ? err.message : "Unknown");
    return NextResponse.json(
      { error: "Unable to launch demo session." },
      { status: 500 }
    );
  }
}

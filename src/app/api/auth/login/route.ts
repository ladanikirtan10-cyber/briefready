import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { toSafeUser, verifyPassword } from "@/lib/auth";
import { attachSessionCookie } from "@/lib/api-auth";
import { findUserByEmail, updateUserLastLogin } from "@/lib/data/store";

const LoginSchema = z.object({
  email: z.string().email("Please enter a valid email address."),
  password: z.string().min(1, "Password is required."),
  rememberMe: z.boolean().optional().default(false),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = LoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid login input." },
        { status: 400 }
      );
    }

    const user = await findUserByEmail(parsed.data.email);
    if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    if (!user.isActive) {
      return NextResponse.json(
        {
          error: "This account has been deactivated by an administrator.",
          code: "ACCOUNT_DEACTIVATED",
        },
        { status: 403 }
      );
    }

    await updateUserLastLogin(user.id);
    const safeUser = toSafeUser({
      ...user,
      lastLoginAt: new Date().toISOString(),
    });

    const res = NextResponse.json({ ok: true, user: safeUser }, { status: 200 });
    return attachSessionCookie(res, safeUser, parsed.data.rememberMe);
  } catch (err) {
    console.error("[Auth Login] Error:", err instanceof Error ? err.message : "Unknown");
    return NextResponse.json(
      { error: "Unable to sign in right now. Please try again." },
      { status: 500 }
    );
  }
}

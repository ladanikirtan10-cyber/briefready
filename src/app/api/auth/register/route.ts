import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { hashPassword, toSafeUser } from "@/lib/auth";
import { attachSessionCookie } from "@/lib/api-auth";
import { createUser, findUserByEmail } from "@/lib/data/store";

const RegisterSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(80),
  email: z.string().trim().email("Please enter a valid email address."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128),
  // Self-registration is strictly limited to client or freelancer; admin cannot be self-assigned.
  role: z.enum(["client", "freelancer"]),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = RegisterSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid registration details." },
        { status: 400 }
      );
    }

    const existing = await findUserByEmail(parsed.data.email);
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const now = new Date().toISOString();
    const created = await createUser({
      id: `usr-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      email: parsed.data.email.toLowerCase(),
      name: parsed.data.name,
      passwordHash: hashPassword(parsed.data.password),
      role: parsed.data.role,
      isActive: true,
      isDemo: false,
      createdAt: now,
      lastLoginAt: now,
    });

    const safeUser = toSafeUser(created);
    const res = NextResponse.json({ ok: true, user: safeUser }, { status: 201 });
    return attachSessionCookie(res, safeUser, false);
  } catch (err) {
    console.error("[Auth Register] Error:", err instanceof Error ? err.message : "Unknown");
    return NextResponse.json(
      { error: "Unable to create account right now." },
      { status: 500 }
    );
  }
}

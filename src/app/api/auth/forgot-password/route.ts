import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isPostgresConfigured } from "@/lib/data/store";

const ForgotSchema = z.object({
  email: z.string().email("Please enter a valid email address."),
});

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = ForgotSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid email." },
      { status: 400 }
    );
  }

  return NextResponse.json({
    ok: true,
    emailDeliveryConfigured: false,
    message: isPostgresConfigured()
      ? "Outbound transactional email is not configured on this instance. Contact your workspace administrator or use a demo account."
      : "Password reset emails require an email delivery provider in production. For evaluation, use the instant Demo Access buttons on the login page.",
  });
}

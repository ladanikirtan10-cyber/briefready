import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { toSafeUser } from "@/lib/auth";
import { requireApiAuth } from "@/lib/api-auth";
import { appendActivityLog, setUserActiveStatus } from "@/lib/data/store";

const ToggleUserSchema = z.object({
  isActive: z.boolean(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(["admin"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (id === auth.user.id) {
    return NextResponse.json(
      { error: "You cannot deactivate your own active administrator account." },
      { status: 400 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = ToggleUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid account status update." }, { status: 400 });
  }

  const updated = await setUserActiveStatus(
    id,
    parsed.data.isActive,
    auth.user.isDemo
  );
  if (!updated) {
    return NextResponse.json({ error: "User not found in current scope." }, { status: 404 });
  }

  await appendActivityLog({
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    projectId: null,
    projectTitle: null,
    actorId: auth.user.id,
    actorName: auth.user.name,
    actorRole: "admin",
    action: parsed.data.isActive ? "Activated user account" : "Deactivated user account",
    detail: `${updated.email} (${updated.role}) set to ${
      parsed.data.isActive ? "Active" : "Inactive"
    }.`,
    isDemo: auth.user.isDemo,
    createdAt: new Date().toISOString(),
  });

  return NextResponse.json({ ok: true, user: toSafeUser(updated) }, { status: 200 });
}

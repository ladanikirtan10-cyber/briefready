import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAuth } from "@/lib/api-auth";
import {
  appendActivityLog,
  getProjectByIdForUser,
  saveProjectRecord,
} from "@/lib/data/store";
import { ProjectMessage } from "@/lib/saas-types";

const MessageSchema = z.object({
  body: z.string().trim().min(1, "Message cannot be empty.").max(2000),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(["client", "freelancer", "admin"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const existing = await getProjectByIdForUser(id, auth.user);
  if (!existing) {
    return NextResponse.json(
      { error: "Project not found or access denied." },
      { status: 404 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = MessageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid message." },
      { status: 400 }
    );
  }

  const now = new Date().toISOString();
  const message: ProjectMessage = {
    id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    projectId: existing.id,
    senderId: auth.user.id,
    senderName: auth.user.name,
    senderRole: auth.user.role,
    body: parsed.data.body,
    createdAt: now,
  };

  const saved = await saveProjectRecord({
    ...existing,
    messages: [...existing.messages, message],
  });

  await appendActivityLog({
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    projectId: saved.id,
    projectTitle: saved.title,
    actorId: auth.user.id,
    actorName: auth.user.name,
    actorRole: auth.user.role,
    action: "Sent project message",
    detail: parsed.data.body.slice(0, 100),
    isDemo: auth.user.isDemo,
    createdAt: now,
  });

  return NextResponse.json({ ok: true, project: saved, message }, { status: 201 });
}

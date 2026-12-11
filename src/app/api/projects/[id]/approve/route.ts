import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAuth } from "@/lib/api-auth";
import {
  appendActivityLog,
  getProjectByIdForUser,
  saveProjectRecord,
} from "@/lib/data/store";

const ApprovalSchema = z.object({
  action: z.enum(["approve", "request_corrections"]),
  note: z.string().trim().max(1000).optional(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(["client", "admin"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const existing = await getProjectByIdForUser(id, auth.user);
  if (!existing) {
    return NextResponse.json(
      { error: "Project not found or access denied." },
      { status: 404 }
    );
  }

  if (!existing.brief) {
    return NextResponse.json(
      { error: "No brief has been generated for this project yet." },
      { status: 400 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = ApprovalSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid approval request." },
      { status: 400 }
    );
  }

  const now = new Date().toISOString();
  const isApproved = parsed.data.action === "approve";

  const saved = await saveProjectRecord({
    ...existing,
    status: isApproved ? "approved" : "clarification_needed",
    progress: isApproved ? Math.max(existing.progress, 75) : existing.progress,
    brief: {
      ...existing.brief,
      clientApproved: isApproved,
      approvedAt: isApproved ? now : null,
      correctionRequestNote: isApproved
        ? null
        : parsed.data.note || "Client requested revisions before approval.",
      updatedAt: now,
    },
  });

  await appendActivityLog({
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    projectId: saved.id,
    projectTitle: saved.title,
    actorId: auth.user.id,
    actorName: auth.user.name,
    actorRole: auth.user.role,
    action: isApproved ? "Approved project brief" : "Requested brief corrections",
    detail: isApproved
      ? `Explicit client approval recorded by ${auth.user.name}.`
      : parsed.data.note || "Requested adjustments to project brief.",
    isDemo: auth.user.isDemo,
    createdAt: now,
  });

  return NextResponse.json({ ok: true, project: saved }, { status: 200 });
}

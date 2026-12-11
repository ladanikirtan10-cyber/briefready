import { NextRequest, NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/api-auth";
import {
  appendActivityLog,
  getProjectByIdForUser,
  saveProjectRecord,
} from "@/lib/data/store";
import { ProjectRecord } from "@/lib/saas-types";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(["client", "freelancer", "admin"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const project = await getProjectByIdForUser(id, auth.user);
  if (!project) {
    return NextResponse.json(
      { error: "Project not found or access denied." },
      { status: 404 }
    );
  }

  return NextResponse.json({ ok: true, project }, { status: 200 });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(["freelancer", "admin"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const existing = await getProjectByIdForUser(id, auth.user);
  if (!existing) {
    return NextResponse.json(
      { error: "Project not found or access denied." },
      { status: 404 }
    );
  }

  const body = (await req.json().catch(() => null)) as Partial<ProjectRecord> & {
    assignSelf?: boolean;
    activityAction?: string;
    activityDetail?: string;
  } | null;

  if (!body) {
    return NextResponse.json({ error: "Invalid update payload." }, { status: 400 });
  }

  const next: ProjectRecord = {
    ...existing,
    title: typeof body.title === "string" && body.title.trim() ? body.title.trim() : existing.title,
    status: body.status ?? existing.status,
    progress:
      typeof body.progress === "number"
        ? Math.max(0, Math.min(100, Math.round(body.progress)))
        : existing.progress,
    brief: body.brief !== undefined ? body.brief : existing.brief,
    deliverables: Array.isArray(body.deliverables) ? body.deliverables : existing.deliverables,
    questions: Array.isArray(body.questions) ? body.questions : existing.questions,
    freelancerId: body.assignSelf ? auth.user.id : existing.freelancerId,
    freelancerName: body.assignSelf ? auth.user.name : existing.freelancerName,
  };

  const saved = await saveProjectRecord(next);

  await appendActivityLog({
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    projectId: saved.id,
    projectTitle: saved.title,
    actorId: auth.user.id,
    actorName: auth.user.name,
    actorRole: auth.user.role,
    action: body.activityAction || "Updated project workspace",
    detail: body.activityDetail || `Saved updates to ${saved.title}.`,
    isDemo: auth.user.isDemo,
    createdAt: new Date().toISOString(),
  });

  return NextResponse.json({ ok: true, project: saved }, { status: 200 });
}

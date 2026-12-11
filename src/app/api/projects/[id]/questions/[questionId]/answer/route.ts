import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAuth } from "@/lib/api-auth";
import {
  appendActivityLog,
  getProjectByIdForUser,
  saveProjectRecord,
} from "@/lib/data/store";

const AnswerSchema = z.object({
  answerText: z
    .string()
    .trim()
    .min(1, "Please enter an answer.")
    .max(2000, "Answer is too long."),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string; questionId: string }> }
) {
  const auth = await requireApiAuth(["client", "freelancer", "admin"]);
  if (!auth.ok) return auth.response;

  const { id, questionId } = await context.params;
  const existing = await getProjectByIdForUser(id, auth.user);
  if (!existing) {
    return NextResponse.json(
      { error: "Project not found or access denied." },
      { status: 404 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = AnswerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid answer." },
      { status: 400 }
    );
  }

  const target = existing.questions.find((q) => q.id === questionId);
  if (!target) {
    return NextResponse.json({ error: "Question not found." }, { status: 404 });
  }

  const now = new Date().toISOString();
  const updatedQuestions = existing.questions.map((q) =>
    q.id === questionId
      ? {
          ...q,
          answered: true,
          answerText: parsed.data.answerText,
          answeredAt: now,
          answeredByName: auth.user.name,
        }
      : q
  );

  const unansweredCount = updatedQuestions.filter((q) => !q.answered).length;
  const nextStatus =
    existing.status === "clarification_needed" && unansweredCount === 0
      ? "brief_ready"
      : existing.status;

  const saved = await saveProjectRecord({
    ...existing,
    status: nextStatus,
    questions: updatedQuestions,
  });

  await appendActivityLog({
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    projectId: saved.id,
    projectTitle: saved.title,
    actorId: auth.user.id,
    actorName: auth.user.name,
    actorRole: auth.user.role,
    action: "Answered clarification question",
    detail: `Answered "${target.relatedField}": ${parsed.data.answerText.slice(0, 100)}`,
    isDemo: auth.user.isDemo,
    createdAt: now,
  });

  return NextResponse.json({ ok: true, project: saved }, { status: 200 });
}

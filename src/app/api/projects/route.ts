import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { DEMO_ACCOUNTS } from "@/db/seed-data";
import { analyzeProjectRequest } from "@/lib/ai-engine";
import { requireApiAuth } from "@/lib/api-auth";
import {
  appendActivityLog,
  appendAIUsageLog,
  createProjectRecord,
  listActivityLogs,
  listProjectsForUser,
} from "@/lib/data/store";
import { ProjectRecord } from "@/lib/saas-types";
import { ProjectTypeSchema } from "@/lib/schemas";

const CreateProjectSchema = z.object({
  title: z.string().trim().min(3, "Project title must be at least 3 characters.").max(120),
  category: ProjectTypeSchema.optional().default("website"),
  description: z
    .string()
    .trim()
    .min(5, "Please describe the project (at least 5 characters).")
    .max(12000),
  desiredDeadline: z.string().trim().max(100).optional().nullable(),
  budgetRange: z.string().trim().max(100).optional().nullable(),
  attachmentName: z.string().trim().max(150).optional().nullable(),
});

export async function GET() {
  const auth = await requireApiAuth(["client", "freelancer", "admin"]);
  if (!auth.ok) return auth.response;

  const projects = await listProjectsForUser(auth.user);
  const allActivities = await listActivityLogs(auth.user.isDemo);
  const projectIds = new Set(projects.map((p) => p.id));
  const activities =
    auth.user.role === "admin"
      ? allActivities
      : allActivities.filter((a) => !a.projectId || projectIds.has(a.projectId));

  return NextResponse.json({ ok: true, projects, activities }, { status: 200 });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(["client", "freelancer", "admin"]);
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json().catch(() => null);
    const parsed = CreateProjectSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid project submission." },
        { status: 400 }
      );
    }

    const analysis = await analyzeProjectRequest({
      requestText: parsed.data.description,
      projectType: parsed.data.category,
    });

    await appendAIUsageLog({
      id: `ai-prj-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      userId: auth.user.id,
      userRole: auth.user.role,
      isDemo: auth.user.isDemo,
      provider: analysis.meta.provider,
      model: analysis.meta.model,
      success: !analysis.meta.isFallback,
      isFallback: analysis.meta.isFallback,
      durationMs: analysis.meta.durationMs,
      errorMessage: analysis.meta.isFallback
        ? analysis.meta.fallbackReason ?? "Fallback triggered"
        : null,
      createdAt: new Date().toISOString(),
    });

    const now = new Date().toISOString();
    const isClientSubmit = auth.user.role === "client";
    const assignedFreelancer = isClientSubmit
      ? auth.user.isDemo
        ? { id: DEMO_ACCOUNTS.freelancer.id, name: DEMO_ACCOUNTS.freelancer.name }
        : { id: null, name: null }
      : { id: auth.user.id, name: auth.user.name };

    const newProject: ProjectRecord = {
      id: `prj-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title: parsed.data.title,
      category: analysis.detectedProjectType,
      description: parsed.data.description,
      desiredDeadline: parsed.data.desiredDeadline || null,
      budgetRange: parsed.data.budgetRange || null,
      attachmentName: parsed.data.attachmentName || null,
      status:
        analysis.clientQuestions.length > 0 ? "clarification_needed" : "brief_ready",
      progress: analysis.completenessScore >= 70 ? 50 : 25,
      clientId: isClientSubmit ? auth.user.id : `client-ext-${Date.now()}`,
      clientName: isClientSubmit ? auth.user.name : "Client Request",
      freelancerId: assignedFreelancer.id,
      freelancerName: assignedFreelancer.name,
      isDemo: auth.user.isDemo,
      createdAt: now,
      updatedAt: now,
      brief: {
        id: analysis.id,
        summary: analysis.summary,
        detectedProjectType: analysis.detectedProjectType,
        completenessScore: analysis.completenessScore,
        originalInput: analysis.originalInput,
        confirmedRequirements: analysis.confirmedRequirements,
        unclearRequirements: analysis.unclearRequirements,
        missingInformation: analysis.missingInformation,
        vagueTerms: analysis.vagueTerms,
        datesDetected: analysis.datesDetected,
        briefHtml: analysis.briefHtml,
        briefMarkdown: analysis.briefMarkdown,
        provider: analysis.meta.provider,
        model: analysis.meta.model,
        isFallback: analysis.meta.isFallback,
        fallbackReason: analysis.meta.fallbackReason,
        clientApproved: false,
        approvedAt: null,
        correctionRequestNote: null,
        improvementSuggestions: analysis.improvementSuggestions,
        updatedAt: now,
      },
      deliverables: analysis.deliverables,
      questions: analysis.clientQuestions.map((q) => ({
        ...q,
        answerText: null,
        answeredAt: null,
        answeredByName: null,
      })),
      messages: [],
    };

    const created = await createProjectRecord(newProject);

    await appendActivityLog({
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      projectId: created.id,
      projectTitle: created.title,
      actorId: auth.user.id,
      actorName: auth.user.name,
      actorRole: auth.user.role,
      action: isClientSubmit ? "Submitted project request" : "Created structured project brief",
      detail: `Extracted ${analysis.confirmedRequirements.length} confirmed requirement(s) and generated ${analysis.clientQuestions.length} clarification question(s).`,
      isDemo: auth.user.isDemo,
      createdAt: now,
    });

    return NextResponse.json({ ok: true, project: created }, { status: 201 });
  } catch (err) {
    console.error("[Projects POST] Error:", err instanceof Error ? err.message : "Unknown");
    return NextResponse.json(
      { error: "Unable to create project right now." },
      { status: 500 }
    );
  }
}

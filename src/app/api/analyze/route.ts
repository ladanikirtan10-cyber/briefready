import { NextRequest, NextResponse } from "next/server";
import { analyzeProjectRequest } from "@/lib/ai-engine";
import { getAuthenticatedUser } from "@/lib/api-auth";
import { appendAIUsageLog, recordSystemError } from "@/lib/data/store";
import { AnalyzeRequestSchema } from "@/lib/schemas";

export const maxDuration = 30;

const rateBucket = new Map<string, number[]>();
const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 25;

function checkRateLimit(clientKey: string): boolean {
  const now = Date.now();
  const timestamps = (rateBucket.get(clientKey) ?? []).filter(
    (t) => now - t < WINDOW_MS
  );
  if (timestamps.length >= MAX_REQUESTS_PER_WINDOW) {
    rateBucket.set(clientKey, timestamps);
    return false;
  }
  timestamps.push(now);
  rateBucket.set(clientKey, timestamps);
  return true;
}

export async function POST(req: NextRequest) {
  try {
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    if (!checkRateLimit(ip)) {
      return NextResponse.json(
        {
          error: "Too many analysis requests. Please wait a minute and try again.",
          code: "RATE_LIMITED",
        },
        { status: 429 }
      );
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body.", code: "INVALID_JSON" },
        { status: 400 }
      );
    }

    const parsed = AnalyzeRequestSchema.safeParse(body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message || "Invalid input.";
      return NextResponse.json(
        { error: firstIssue, code: "VALIDATION_ERROR" },
        { status: 400 }
      );
    }

    const auth = await getAuthenticatedUser();

    const result = await analyzeProjectRequest({
      requestText: parsed.data.requestText,
      projectType: parsed.data.projectType,
      maskPii: parsed.data.maskPii,
    });

    await appendAIUsageLog({
      id: `ai-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      userId: auth?.user.id ?? "anonymous",
      userRole: auth?.user.role ?? "freelancer",
      isDemo: auth?.user.isDemo ?? true,
      provider: result.meta.provider,
      model: result.meta.model,
      success: !result.meta.isFallback,
      isFallback: result.meta.isFallback,
      durationMs: result.meta.durationMs,
      errorMessage: result.meta.isFallback ? result.meta.fallbackReason ?? "Fallback triggered" : null,
      createdAt: new Date().toISOString(),
    });

    if (result.meta.isFallback && result.meta.fallbackReason) {
      await recordSystemError("api/analyze", result.meta.fallbackReason);
    }

    return NextResponse.json({ ok: true, result }, { status: 200 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown";
    console.error("[BriefReady API] Analysis error:", msg);
    await recordSystemError("api/analyze", msg);
    return NextResponse.json(
      {
        error: "Unable to complete analysis right now. Please try again.",
        code: "INTERNAL_ERROR",
      },
      { status: 500 }
    );
  }
}

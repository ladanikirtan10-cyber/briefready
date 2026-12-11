import { NextRequest, NextResponse } from "next/server";
import { analyzeProjectRequest } from "@/lib/ai-engine";
import { AnalyzeRequestSchema } from "@/lib/schemas";

export const maxDuration = 30;

// Simple in-memory sliding-window rate limiter per IP (protects public demo keys without DB)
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

    const result = await analyzeProjectRequest({
      requestText: parsed.data.requestText,
      projectType: parsed.data.projectType,
      maskPii: parsed.data.maskPii,
    });

    return NextResponse.json({ ok: true, result }, { status: 200 });
  } catch (err) {
    // Log only high-level error code/message, never raw client request text
    console.error("[BriefReady API] Analysis error:", err instanceof Error ? err.message : "Unknown");
    return NextResponse.json(
      {
        error: "Unable to complete analysis right now. Please try again.",
        code: "INTERNAL_ERROR",
      },
      { status: 500 }
    );
  }
}

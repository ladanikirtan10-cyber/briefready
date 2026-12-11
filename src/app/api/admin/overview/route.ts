import { NextResponse } from "next/server";
import { toSafeUser } from "@/lib/auth";
import { requireApiAuth } from "@/lib/api-auth";
import {
  listActivityLogs,
  listAIUsageLogs,
  listProjectsForUser,
  listUsersScoped,
} from "@/lib/data/store";

export async function GET() {
  const auth = await requireApiAuth(["admin"]);
  if (!auth.ok) return auth.response;

  const isDemoScope = auth.user.isDemo;
  const [users, projects, aiLogs, activities] = await Promise.all([
    listUsersScoped(isDemoScope),
    listProjectsForUser(auth.user),
    listAIUsageLogs(isDemoScope),
    listActivityLogs(isDemoScope),
  ]);

  const safeUsers = users.map(toSafeUser);
  const totalClients = safeUsers.filter((u) => u.role === "client").length;
  const totalBriefs = projects.filter((p) => Boolean(p.brief)).length;
  const totalAiRequests = aiLogs.length;
  const failedAiRequests = aiLogs.filter((l) => !l.success || l.isFallback).length;

  const providerCounts = {
    gemini: aiLogs.filter((l) => l.provider === "gemini").length,
    openai: aiLogs.filter((l) => l.provider === "openai").length,
    deterministic_fallback: aiLogs.filter(
      (l) => l.provider === "deterministic_fallback"
    ).length,
  };

  return NextResponse.json({
    ok: true,
    isDemoScope,
    summary: {
      totalUsers: safeUsers.length,
      totalClients,
      totalProjects: projects.length,
      totalBriefs,
      totalAiRequests,
      failedAiRequests,
      successRate:
        totalAiRequests > 0
          ? Math.round(((totalAiRequests - failedAiRequests) / totalAiRequests) * 100)
          : 100,
      providerCounts,
    },
    users: safeUsers,
    projects,
    aiLogs,
    activities,
  });
}

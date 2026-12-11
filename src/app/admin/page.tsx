import React from "react";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/api-auth";
import { toSafeUser } from "@/lib/auth";
import {
  getRealSystemHealth,
  listActivityLogs,
  listAIUsageLogs,
  listProjectsForUser,
  listUsersScoped,
} from "@/lib/data/store";
import { AdminPortalClient } from "@/components/portals/AdminPortalClient";

export default async function AdminPortalPage() {
  const auth = await getAuthenticatedUser();
  if (!auth) {
    redirect("/login?error=unauthorized");
  }
  if (auth.user.role !== "admin") {
    redirect("/login?error=forbidden");
  }

  const isDemoScope = auth.user.isDemo;
  const [users, projects, aiLogs, activities, health] = await Promise.all([
    listUsersScoped(isDemoScope),
    listProjectsForUser(auth.user),
    listAIUsageLogs(isDemoScope),
    listActivityLogs(isDemoScope),
    getRealSystemHealth(),
  ]);

  return (
    <AdminPortalClient
      user={auth.user}
      initialUsers={users.map(toSafeUser)}
      initialProjects={projects}
      initialAiLogs={aiLogs}
      initialActivities={activities}
      initialHealth={health}
    />
  );
}

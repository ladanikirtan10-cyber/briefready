import React from "react";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/api-auth";
import {
  isPostgresConfigured,
  listActivityLogs,
  listProjectsForUser,
} from "@/lib/data/store";
import { ClientPortalClient } from "@/components/portals/ClientPortalClient";

export default async function ClientPortalPage() {
  const auth = await getAuthenticatedUser();
  if (!auth) {
    redirect("/login?error=unauthorized");
  }

  const projects = await listProjectsForUser(auth.user);
  const allActivities = await listActivityLogs(auth.user.isDemo);
  const projectIds = new Set(projects.map((p) => p.id));
  const activities = allActivities.filter(
    (a) => !a.projectId || projectIds.has(a.projectId)
  );

  return (
    <ClientPortalClient
      user={auth.user}
      initialProjects={projects}
      initialActivities={activities}
      dbConfigured={isPostgresConfigured()}
    />
  );
}

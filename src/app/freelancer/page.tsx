import React from "react";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/api-auth";
import {
  isPostgresConfigured,
  listActivityLogs,
  listProjectsForUser,
} from "@/lib/data/store";
import { FreelancerPortalClient } from "@/components/portals/FreelancerPortalClient";

export default async function FreelancerPortalPage() {
  const auth = await getAuthenticatedUser();
  if (!auth) {
    redirect("/login?error=unauthorized");
  }

  const projects = await listProjectsForUser(auth.user);
  const activities = await listActivityLogs(auth.user.isDemo);

  return (
    <FreelancerPortalClient
      user={auth.user}
      initialProjects={projects}
      initialActivities={activities}
      dbConfigured={isPostgresConfigured()}
    />
  );
}

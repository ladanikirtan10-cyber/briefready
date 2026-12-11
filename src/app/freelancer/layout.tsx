import React from "react";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/api-auth";
import { roleHomePath } from "@/lib/auth";

export default async function FreelancerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const auth = await getAuthenticatedUser();
  if (!auth) {
    redirect("/login?error=unauthorized");
  }
  if (auth.user.role !== "freelancer") {
    redirect(roleHomePath(auth.user.role));
  }
  return <>{children}</>;
}

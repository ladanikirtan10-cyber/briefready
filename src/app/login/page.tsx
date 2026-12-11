import React, { Suspense } from "react";
import { getAuthenticatedUser } from "@/lib/api-auth";
import { LoginClient } from "@/components/auth/LoginClient";

export default async function LoginPage() {
  const auth = await getAuthenticatedUser();
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#F7F5F0] text-sm font-mono-label text-[#524E47]">
          Loading BriefReady Sign In...
        </div>
      }
    >
      <LoginClient existingUser={auth?.user ?? null} />
    </Suspense>
  );
}

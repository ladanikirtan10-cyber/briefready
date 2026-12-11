import React, { Suspense } from "react";
import { WorkspaceClient } from "@/components/workspace/WorkspaceClient";

export default function WorkspacePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#F7F5F0] text-sm font-mono-label text-[#524E47]">
          Loading BriefReady Workspace...
        </div>
      }
    >
      <WorkspaceClient />
    </Suspense>
  );
}

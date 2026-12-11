"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  LayoutDashboard,
  Sparkles,
  FolderKanban,
  Layers,
  ListChecks,
  MessageSquareMore,
  BookmarkCheck,
  Settings,
  ArrowRight,
  Save,
  AlertTriangle,
  Cpu,
  CheckCircle2,
  Send,
  Lightbulb,
} from "lucide-react";
import { ComingSoonSection } from "@/components/ComingSoonSection";
import { useToast } from "@/components/ToastProvider";
import { BriefEditorPanel } from "@/components/workspace/BriefEditorPanel";
import { ClientQuestionsPanel } from "@/components/workspace/ClientQuestionsPanel";
import { DeliverablesPanel } from "@/components/workspace/DeliverablesPanel";
import { RequestInputPanel } from "@/components/workspace/RequestInputPanel";
import { RequirementsReviewPanel } from "@/components/workspace/RequirementsReviewPanel";
import { ActiveHighlight, SourceHighlighter } from "@/components/workspace/SourceHighlighter";
import { buildProjectBrief } from "@/lib/brief-builder";
import {
  ActivityRecord,
  ProjectRecord,
  SafeUser,
} from "@/lib/saas-types";
import {
  AnalysisResult,
  ClientQuestion,
  ConfirmedRequirement,
  DeliverableItem,
  ProjectTypeOption,
  UnclearRequirement,
} from "@/lib/types";
import { PortalNavItem, PortalShell } from "./PortalShell";

const ANALYSIS_STEPS = [
  "Scanning vague wording & dates...",
  "Running Gemini AI requirement extraction...",
  "Verifying exact quotes in Safety Gate...",
  "Evaluating project checklist & ranking questions...",
  "Synthesizing editable brief...",
];

export function FreelancerPortalClient({
  user,
  initialProjects,
  initialActivities,
  dbConfigured,
}: {
  user: SafeUser;
  initialProjects: ProjectRecord[];
  initialActivities: ActivityRecord[];
  dbConfigured: boolean;
}) {
  const { toast } = useToast();
  const [activeNav, setActiveNav] = useState("overview");
  const [projects, setProjects] = useState<ProjectRecord[]>(initialProjects);
  const [activities, setActivities] = useState<ActivityRecord[]>(initialActivities);
  const [selectedProjectId, setSelectedProjectId] = useState<string>(
    initialProjects[0]?.id ?? ""
  );

  // Create Brief workbench state
  const [requestText, setRequestText] = useState("");
  const [projectType, setProjectType] = useState<ProjectTypeOption>("auto");
  const [maskPii, setMaskPii] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisStepIdx, setAnalysisStepIdx] = useState(0);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [activeHighlight, setActiveHighlight] = useState<ActiveHighlight | null>(null);
  const [newProjectTitle, setNewProjectTitle] = useState("");
  const [savingBrief, setSavingBrief] = useState(false);

  // Brief editor view inside Saved Briefs
  const [savedSearch, setSavedSearch] = useState("");
  const [messageInput, setMessageInput] = useState("");

  const selectedProject =
    projects.find((p) => p.id === selectedProjectId) ?? projects[0] ?? null;

  const refreshProjects = async () => {
    const res = await fetch("/api/projects");
    if (res.ok) {
      const data = await res.json();
      if (data.ok) {
        setProjects(data.projects);
        setActivities(data.activities);
      }
    }
  };

  const persistProjectUpdate = async (
    project: ProjectRecord,
    activityAction: string,
    activityDetail: string
  ) => {
    const res = await fetch(`/api/projects/${project.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: project.status,
        progress: project.progress,
        brief: project.brief,
        deliverables: project.deliverables,
        questions: project.questions,
        activityAction,
        activityDetail,
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      toast(data.error || "Unable to save project changes.", "warning");
      return false;
    }
    setProjects((prev) =>
      prev.map((p) => (p.id === data.project.id ? data.project : p))
    );
    await refreshProjects();
    return true;
  };

  const totalBriefsCreated = projects.filter((p) => Boolean(p.brief)).length;
  const activeProjectsCount = projects.filter((p) => p.status !== "completed").length;
  const completedBriefsCount = projects.filter(
    (p) => p.brief?.clientApproved || p.status === "completed"
  ).length;
  const pendingClarificationsCount = projects.reduce(
    (sum, p) => sum + p.questions.filter((q) => !q.answered).length,
    0
  );

  const navItems: PortalNavItem[] = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "create", label: "Create Brief", icon: Sparkles },
    { id: "projects", label: "My Projects", icon: FolderKanban, badge: projects.length },
    { id: "requirements", label: "Requirements", icon: Layers },
    { id: "deliverables", label: "Deliverables", icon: ListChecks },
    {
      id: "questions",
      label: "Client Questions",
      icon: MessageSquareMore,
      badge: pendingClarificationsCount > 0 ? pendingClarificationsCount : undefined,
    },
    {
      id: "saved",
      label: "Saved Briefs",
      icon: BookmarkCheck,
      badge: totalBriefsCreated,
    },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  const handleAnalyze = async () => {
    const trimmed = requestText.trim();
    if (trimmed.length < 3) {
      setValidationError("Please paste a client project request (at least 3 characters).");
      return;
    }
    if (trimmed.length > 12000) {
      setValidationError("Request exceeds the 12,000-character limit.");
      return;
    }

    setValidationError(null);
    setAnalysisStepIdx(0);
    setIsAnalyzing(true);
    setActiveHighlight(null);

    const ticker = setInterval(() => {
      setAnalysisStepIdx((prev) => (prev + 1) % ANALYSIS_STEPS.length);
    }, 900);

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestText: trimmed, projectType, maskPii }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setValidationError(data.error || "Analysis failed.");
        toast(data.error || "Analysis failed.", "warning");
        return;
      }

      const next = data.result as AnalysisResult;
      setAnalysisResult(next);
      setNewProjectTitle(
        `${next.detectedProjectType.replace("_", " ").toUpperCase()} Brief — ${new Date().toLocaleDateString()}`
      );
      if (next.confirmedRequirements[0]) {
        const first = next.confirmedRequirements[0];
        setActiveHighlight({
          id: first.id,
          label: first.requirement,
          quote: first.evidence,
          kind: "confirmed",
          range: first.matchRange,
        });
      }
      if (next.meta.isFallback) {
        toast("AI provider unavailable — deterministic fallback analysis active.", "warning");
      } else {
        toast("BriefReady analysis complete.");
      }
    } catch {
      setValidationError("Network error while analysing request.");
    } finally {
      clearInterval(ticker);
      setIsAnalyzing(false);
    }
  };

  const handleSaveAnalyzedAsProject = async () => {
    if (!analysisResult) return;
    const title = newProjectTitle.trim() || "New Scoped Project";
    setSavingBrief(true);
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          category: analysisResult.detectedProjectType,
          description: analysisResult.originalInput,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        toast(data.error || "Failed to save brief.", "warning");
        return;
      }

      // Preserve any inline edits made to briefHtml/deliverables/questions before saving
      const created: ProjectRecord = data.project;
      const synced: ProjectRecord = {
        ...created,
        brief: created.brief
          ? {
              ...created.brief,
              confirmedRequirements: analysisResult.confirmedRequirements,
              unclearRequirements: analysisResult.unclearRequirements,
              briefHtml: analysisResult.briefHtml,
              briefMarkdown: analysisResult.briefMarkdown,
            }
          : created.brief,
        deliverables: analysisResult.deliverables,
        questions: analysisResult.clientQuestions.map((q) => ({
          ...q,
          answerText: null,
          answeredAt: null,
          answeredByName: null,
        })),
      };

      await persistProjectUpdate(
        synced,
        "Saved new brief to workspace",
        `Saved "${title}" with ${synced.deliverables.length} deliverables and ${synced.questions.length} client questions.`
      );
      setSelectedProjectId(synced.id);
      toast(`Saved "${title}" to My Projects & Saved Briefs.`);
    } finally {
      setSavingBrief(false);
    }
  };

  const updateProjectRequirements = async (
    updater: (proj: ProjectRecord) => ProjectRecord,
    actionLabel: string
  ) => {
    if (!selectedProject) return;
    const next = updater(selectedProject);
    setProjects((prev) => prev.map((p) => (p.id === next.id ? next : p)));
    const ok = await persistProjectUpdate(next, actionLabel, `Updated ${next.title}.`);
    if (ok) toast(actionLabel);
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject || !messageInput.trim()) return;
    const res = await fetch(`/api/projects/${selectedProject.id}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body: messageInput.trim() }),
    });
    if (res.ok) {
      setMessageInput("");
      await refreshProjects();
      toast("Message sent to client.");
    }
  };

  const savedBriefProjects = projects.filter(
    (p) =>
      p.brief &&
      (!savedSearch.trim() ||
        p.title.toLowerCase().includes(savedSearch.toLowerCase()) ||
        p.brief.summary.toLowerCase().includes(savedSearch.toLowerCase()))
  );

  return (
    <PortalShell
      user={user}
      portalTitle="Freelancer Workspace"
      portalAccentClass="border-[#161614] bg-[#FDE047] text-[#161614]"
      navItems={navItems}
      activeNav={activeNav}
      onSelectNav={setActiveNav}
      headerAction={
        <button
          type="button"
          onClick={() => setActiveNav("create")}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#161614] bg-[#161614] px-3 py-1.5 text-xs font-semibold text-[#FDE047]"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Create New Brief</span>
        </button>
      }
    >
      {/* OVERVIEW */}
      {activeNav === "overview" && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#161614]">
                Freelancer Workspace
              </h1>
              <p className="text-sm text-[#524E47]">
                Turn incoming client messages into verified briefs, deliverables, and clear scope.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveNav("create")}
              className="inline-flex items-center gap-2 rounded-md border border-[#161614] bg-[#FDE047] px-5 py-2.5 text-sm font-bold text-[#161614] shadow-[3px_3px_0px_#161614]"
            >
              <Sparkles className="w-4 h-4" />
              Create New Brief
            </button>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: "Total Briefs Created", value: totalBriefsCreated, cls: "bg-white border-[#E4DFD4]" },
              { label: "Active Projects", value: activeProjectsCount, cls: "bg-white border-[#E4DFD4]" },
              {
                label: "Completed / Approved",
                value: completedBriefsCount,
                cls: "bg-[#DCFCE7]/50 border-[#86EFAC]",
              },
              {
                label: "Pending Clarifications",
                value: pendingClarificationsCount,
                cls: "bg-[#FEF9C3] border-[#FCD34D]",
              },
            ].map((stat, idx) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
                className={`rounded-xl border p-4 ${stat.cls}`}
              >
                <div className="font-mono-label text-[11px] uppercase text-[#524E47]">
                  {stat.label}
                </div>
                <div className="mt-1 font-display text-3xl font-bold text-[#161614]">
                  {stat.value}
                </div>
              </motion.div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-7 rounded-xl border border-[#E4DFD4] bg-white p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-[#161614]">
                  Assigned &amp; Incoming Projects
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveNav("projects")}
                  className="text-xs font-semibold underline"
                >
                  Manage all
                </button>
              </div>
              {projects.slice(0, 4).map((p) => (
                <div
                  key={p.id}
                  className="rounded-lg border border-[#E4DFD4] bg-[#FAF8F4] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="font-semibold text-sm text-[#161614]">{p.title}</div>
                    <div className="text-xs text-[#524E47]">
                      Client: {p.clientName} · {p.questions.filter((q) => !q.answered).length}{" "}
                      open question(s) · {p.deliverables.length} deliverable(s)
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedProjectId(p.id);
                        setActiveNav("requirements");
                      }}
                      className="rounded-md border border-[#161614] bg-white px-3 py-1.5 text-xs font-semibold text-[#161614] hover:bg-[#FDE047]"
                    >
                      Open Workspace <ArrowRight className="w-3 h-3 inline ml-1" />
                    </button>
                  </div>
                </div>
              ))}
            </section>

            <section className="lg:col-span-5 rounded-xl border border-[#E4DFD4] bg-white p-5 space-y-3">
              <h2 className="font-display text-lg font-bold text-[#161614]">Recent Activity</h2>
              <div className="space-y-3">
                {activities.slice(0, 6).map((act) => (
                  <div
                    key={act.id}
                    className="border-l-2 border-[#161614] pl-3 py-0.5 space-y-0.5"
                  >
                    <div className="text-xs font-semibold text-[#161614]">{act.action}</div>
                    <p className="text-xs text-[#524E47]">{act.detail}</p>
                    <div className="font-mono-label text-[10px] text-[#78716C]">
                      {act.actorName} · {new Date(act.createdAt).toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* CREATE BRIEF (FULL GEMINI/RULES WORKBENCH) */}
      {activeNav === "create" && (
        <div className="space-y-6">
          <RequestInputPanel
            requestText={requestText}
            onChangeText={(v) => {
              setRequestText(v);
              if (validationError) setValidationError(null);
            }}
            projectType={projectType}
            onChangeProjectType={setProjectType}
            maskPii={maskPii}
            onChangeMaskPii={setMaskPii}
            onAnalyze={handleAnalyze}
            onClear={() => {
              setRequestText("");
              setAnalysisResult(null);
              setActiveHighlight(null);
              setValidationError(null);
            }}
            isAnalyzing={isAnalyzing}
            validationError={validationError}
            hasResults={Boolean(analysisResult)}
            isCollapsed={false}
            onToggleCollapse={() => {}}
          />

          {isAnalyzing && (
            <div className="rounded-xl border border-[#161614] bg-white p-6 space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-display font-bold text-[#161614]">
                  {ANALYSIS_STEPS[analysisStepIdx]}
                </span>
                <span className="font-mono-label text-xs text-[#524E47]">
                  Step {analysisStepIdx + 1} / {ANALYSIS_STEPS.length}
                </span>
              </div>
              <div className="grid grid-cols-5 gap-2">
                {ANALYSIS_STEPS.map((st, idx) => (
                  <div
                    key={st}
                    className={`h-2 rounded-full ${
                      idx <= analysisStepIdx ? "bg-[#FDE047] border border-[#161614]" : "bg-[#EFEAE0]"
                    }`}
                  />
                ))}
              </div>
            </div>
          )}

          {analysisResult && !isAnalyzing && (
            <div className="space-y-6">
              {analysisResult.meta.isFallback ? (
                <div className="rounded-xl border border-[#FCD34D] bg-[#FEF3C7] px-5 py-3.5 flex items-start gap-3 text-xs sm:text-sm text-[#92400E]">
                  <AlertTriangle className="w-5 h-5 shrink-0" />
                  <div>
                    <div className="font-bold">
                      Fallback Deterministic Review Active (AI Providers Unavailable)
                    </div>
                    <p>{analysisResult.meta.fallbackReason}</p>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-[#E4DFD4] bg-white px-4 py-2.5 flex items-center gap-2 text-xs text-[#524E47]">
                  <Cpu className="w-4 h-4 text-[#166534]" />
                  <span>
                    Analysed via{" "}
                    <strong className="uppercase text-[#161614]">
                      {analysisResult.meta.provider}
                    </strong>{" "}
                    ({analysisResult.meta.model}) in {analysisResult.meta.durationMs}ms
                  </span>
                </div>
              )}

              {/* Save to Projects Bar */}
              <div className="rounded-xl border border-[#161614] bg-[#FEF9C3]/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex-1">
                  <label
                    htmlFor="new-project-save-title"
                    className="block font-mono-label text-[10px] uppercase text-[#524E47] mb-1"
                  >
                    Save this brief to My Projects &amp; Saved Briefs
                  </label>
                  <input
                    id="new-project-save-title"
                    type="text"
                    value={newProjectTitle}
                    onChange={(e) => setNewProjectTitle(e.target.value)}
                    className="w-full rounded-md border border-[#161614] bg-white px-3 py-1.5 text-sm font-semibold text-[#161614]"
                  />
                </div>
                <button
                  type="button"
                  disabled={savingBrief}
                  onClick={handleSaveAnalyzedAsProject}
                  className="inline-flex items-center gap-2 rounded-md border border-[#161614] bg-[#161614] px-5 py-2.5 text-xs font-bold text-[#FDE047] hover:bg-[#292824] shrink-0"
                >
                  <Save className="w-4 h-4" />
                  {savingBrief ? "Saving..." : "Save Brief & Create Project"}
                </button>
              </div>

              {/* Brief Improvement Suggestions */}
              {analysisResult.improvementSuggestions.length > 0 && (
                <div className="rounded-xl border border-[#E4DFD4] bg-white p-5 space-y-2.5">
                  <div className="flex items-center gap-2 font-display text-base font-bold text-[#161614]">
                    <Lightbulb className="w-4 h-4 text-[#92400E]" />
                    Brief Improvement Suggestions
                  </div>
                  <ul className="space-y-1.5 text-xs sm:text-sm text-[#524E47] list-disc pl-5">
                    {analysisResult.improvementSuggestions.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-4">
                  <SourceHighlighter
                    originalInput={analysisResult.originalInput}
                    activeHighlight={activeHighlight}
                    confirmedCount={analysisResult.confirmedRequirements.length}
                    unclearCount={analysisResult.unclearRequirements.length}
                    vagueCount={analysisResult.vagueTerms.length}
                  />
                </div>
                <div className="lg:col-span-8 space-y-8">
                  <RequirementsReviewPanel
                    confirmedRequirements={analysisResult.confirmedRequirements}
                    unclearRequirements={analysisResult.unclearRequirements}
                    missingInformation={analysisResult.missingInformation}
                    vagueTerms={analysisResult.vagueTerms}
                    activeHighlightId={activeHighlight?.id}
                    onSelectHighlight={setActiveHighlight}
                    onUpdateConfirmed={(id, updates) =>
                      setAnalysisResult((prev) =>
                        prev
                          ? {
                              ...prev,
                              confirmedRequirements: prev.confirmedRequirements.map((c) =>
                                c.id === id ? { ...c, ...updates } : c
                              ),
                            }
                          : prev
                      )
                    }
                    onUpdateUnclear={(id, updates) =>
                      setAnalysisResult((prev) =>
                        prev
                          ? {
                              ...prev,
                              unclearRequirements: prev.unclearRequirements.map((u) =>
                                u.id === id ? { ...u, ...updates } : u
                              ),
                            }
                          : prev
                      )
                    }
                    onMoveConfirmedToUnclear={(id) =>
                      setAnalysisResult((prev) => {
                        if (!prev) return prev;
                        const t = prev.confirmedRequirements.find((c) => c.id === id);
                        if (!t) return prev;
                        return {
                          ...prev,
                          confirmedRequirements: prev.confirmedRequirements.filter(
                            (c) => c.id !== id
                          ),
                          unclearRequirements: [
                            {
                              id: `unc-${Date.now()}`,
                              requirement: t.requirement,
                              evidence: t.evidence,
                              reason: "Reclassified as unclear during review.",
                              suggestedQuestion: `Could you clarify "${t.requirement}"?`,
                              status: "unclear",
                              validationStatus: "human_edited",
                              approvalStatus: "edited",
                              source: "human",
                              matchRange: t.matchRange,
                            },
                            ...prev.unclearRequirements,
                          ],
                        };
                      })
                    }
                    onPromoteUnclearToConfirmed={(id) =>
                      setAnalysisResult((prev) => {
                        if (!prev) return prev;
                        const t = prev.unclearRequirements.find((u) => u.id === id);
                        if (!t) return prev;
                        return {
                          ...prev,
                          unclearRequirements: prev.unclearRequirements.filter(
                            (u) => u.id !== id
                          ),
                          confirmedRequirements: [
                            {
                              id: `conf-${Date.now()}`,
                              requirement: t.requirement,
                              evidence: t.evidence,
                              category: "Scope",
                              status: "confirmed",
                              validationStatus: "human_edited",
                              approvalStatus: "approved",
                              source: "human",
                              matchRange: t.matchRange,
                            },
                            ...prev.confirmedRequirements,
                          ],
                        };
                      })
                    }
                  />

                  <BriefEditorPanel
                    briefHtml={analysisResult.briefHtml}
                    onChangeBriefHtml={(html) =>
                      setAnalysisResult((prev) => (prev ? { ...prev, briefHtml: html } : prev))
                    }
                    onRebuildBrief={() => {
                      const rebuilt = buildProjectBrief({
                        projectType: analysisResult.detectedProjectType,
                        summary: analysisResult.summary,
                        confirmedRequirements: analysisResult.confirmedRequirements,
                        unclearRequirements: analysisResult.unclearRequirements,
                        missingInformation: analysisResult.missingInformation,
                        deliverables: analysisResult.deliverables,
                        datesDetected: analysisResult.datesDetected,
                      });
                      setAnalysisResult((prev) =>
                        prev
                          ? {
                              ...prev,
                              briefHtml: rebuilt.briefHtml,
                              briefMarkdown: rebuilt.briefMarkdown,
                            }
                          : prev
                      );
                      toast("Synced brief with requirement edits.");
                    }}
                    projectTitle={analysisResult.detectedProjectType}
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* MY PROJECTS */}
      {activeNav === "projects" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-2xl font-bold text-[#161614]">My Projects</h1>
              <p className="text-sm text-[#524E47]">
                Manage assigned client projects, update progress, and message clients directly.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveNav("create")}
              className="rounded-md border border-[#161614] bg-[#FDE047] px-4 py-2 text-xs font-bold text-[#161614]"
            >
              + Create New Brief
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {projects.map((p) => (
              <div
                key={p.id}
                className="rounded-xl border border-[#161614] bg-white p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-display text-lg font-bold text-[#161614]">{p.title}</h2>
                    <div className="text-xs text-[#524E47]">
                      Client: {p.clientName} · Category: {p.category.replace("_", " ")}
                    </div>
                  </div>
                  <span className="rounded border border-[#CDC5B5] bg-[#FAF8F4] px-2 py-0.5 font-mono-label text-[10px] uppercase">
                    {p.status.replace("_", " ")}
                  </span>
                </div>

                <p className="text-xs text-[#524E47] line-clamp-2">{p.description}</p>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E4DFD4]">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedProjectId(p.id);
                      setActiveNav("requirements");
                    }}
                    className="rounded border border-[#CDC5B5] bg-[#FAF8F4] px-2.5 py-1 text-xs font-medium hover:border-[#161614]"
                  >
                    Requirements
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedProjectId(p.id);
                      setActiveNav("deliverables");
                    }}
                    className="rounded border border-[#CDC5B5] bg-[#FAF8F4] px-2.5 py-1 text-xs font-medium hover:border-[#161614]"
                  >
                    Deliverables ({p.deliverables.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedProjectId(p.id);
                      setActiveNav("questions");
                    }}
                    className="rounded border border-[#CDC5B5] bg-[#FAF8F4] px-2.5 py-1 text-xs font-medium hover:border-[#161614]"
                  >
                    Questions ({p.questions.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedProjectId(p.id);
                      setActiveNav("saved");
                    }}
                    className="rounded border border-[#161614] bg-[#FDE047] px-2.5 py-1 text-xs font-semibold"
                  >
                    Edit Brief
                  </button>
                </div>
              </div>
            ))}
          </div>

          {selectedProject && (
            <div className="rounded-xl border border-[#E4DFD4] bg-white p-5 space-y-3 max-w-2xl">
              <h3 className="font-display text-base font-bold text-[#161614]">
                Quick Client Thread — {selectedProject.title}
              </h3>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {selectedProject.messages.map((m) => (
                  <div key={m.id} className="rounded border border-[#E4DFD4] bg-[#FAF8F4] p-2.5 text-xs">
                    <strong>{m.senderName}:</strong> {m.body}
                  </div>
                ))}
              </div>
              <form onSubmit={handleSendMessage} className="flex gap-2">
                <input
                  type="text"
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  placeholder="Reply to client..."
                  className="flex-1 rounded-md border border-[#CDC5B5] bg-white px-3 py-1.5 text-xs"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-md border border-[#161614] bg-[#161614] px-3 py-1.5 text-xs font-semibold text-white"
                >
                  <Send className="w-3 h-3" /> Send
                </button>
              </form>
            </div>
          )}
        </div>
      )}

      {/* REQUIREMENTS */}
      {activeNav === "requirements" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-2xl font-bold text-[#161614]">
                Project Requirements &amp; Evidence
              </h1>
              <p className="text-sm text-[#524E47]">
                Verify quotes, resolve unclear phrases, and save changes back to the client&apos;s
                project.
              </p>
            </div>

            {projects.length > 0 && (
              <select
                aria-label="Select project for requirements"
                value={selectedProject?.id ?? ""}
                onChange={(e) => {
                  setSelectedProjectId(e.target.value);
                  setActiveHighlight(null);
                }}
                className="rounded-md border border-[#161614] bg-white px-3.5 py-2 text-sm font-semibold text-[#161614]"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            )}
          </div>

          {!selectedProject || !selectedProject.brief ? (
            <div className="rounded-xl border border-dashed border-[#CDC5B5] bg-white p-8 text-center text-sm text-[#524E47]">
              Select a project that has an analysed brief, or create one under &ldquo;Create
              Brief&rdquo;.
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-4">
                <SourceHighlighter
                  originalInput={selectedProject.brief.originalInput}
                  activeHighlight={activeHighlight}
                  confirmedCount={selectedProject.brief.confirmedRequirements.length}
                  unclearCount={selectedProject.brief.unclearRequirements.length}
                  vagueCount={selectedProject.brief.vagueTerms.length}
                />
              </div>
              <div className="lg:col-span-8">
                <RequirementsReviewPanel
                  confirmedRequirements={selectedProject.brief.confirmedRequirements}
                  unclearRequirements={selectedProject.brief.unclearRequirements}
                  missingInformation={selectedProject.brief.missingInformation}
                  vagueTerms={selectedProject.brief.vagueTerms}
                  activeHighlightId={activeHighlight?.id}
                  onSelectHighlight={setActiveHighlight}
                  onUpdateConfirmed={(id: string, updates: Partial<ConfirmedRequirement>) =>
                    updateProjectRequirements(
                      (proj) => ({
                        ...proj,
                        brief: proj.brief
                          ? {
                              ...proj.brief,
                              confirmedRequirements: proj.brief.confirmedRequirements.map(
                                (c) => (c.id === id ? { ...c, ...updates } : c)
                              ),
                            }
                          : proj.brief,
                      }),
                      "Updated confirmed requirement"
                    )
                  }
                  onUpdateUnclear={(id: string, updates: Partial<UnclearRequirement>) =>
                    updateProjectRequirements(
                      (proj) => ({
                        ...proj,
                        brief: proj.brief
                          ? {
                              ...proj.brief,
                              unclearRequirements: proj.brief.unclearRequirements.map((u) =>
                                u.id === id ? { ...u, ...updates } : u
                              ),
                            }
                          : proj.brief,
                      }),
                      "Updated unclear requirement"
                    )
                  }
                  onMoveConfirmedToUnclear={(id: string) =>
                    updateProjectRequirements((proj) => {
                      if (!proj.brief) return proj;
                      const t = proj.brief.confirmedRequirements.find((c) => c.id === id);
                      if (!t) return proj;
                      return {
                        ...proj,
                        brief: {
                          ...proj.brief,
                          confirmedRequirements: proj.brief.confirmedRequirements.filter(
                            (c) => c.id !== id
                          ),
                          unclearRequirements: [
                            {
                              id: `unc-${Date.now()}`,
                              requirement: t.requirement,
                              evidence: t.evidence,
                              reason: "Moved to unclear during freelancer review.",
                              suggestedQuestion: `Please confirm details for "${t.requirement}".`,
                              status: "unclear",
                              validationStatus: "human_edited",
                              approvalStatus: "edited",
                              source: "human",
                              matchRange: t.matchRange,
                            },
                            ...proj.brief.unclearRequirements,
                          ],
                        },
                      };
                    }, "Reclassified requirement as unclear")
                  }
                  onPromoteUnclearToConfirmed={(id: string) =>
                    updateProjectRequirements((proj) => {
                      if (!proj.brief) return proj;
                      const t = proj.brief.unclearRequirements.find((u) => u.id === id);
                      if (!t) return proj;
                      return {
                        ...proj,
                        brief: {
                          ...proj.brief,
                          unclearRequirements: proj.brief.unclearRequirements.filter(
                            (u) => u.id !== id
                          ),
                          confirmedRequirements: [
                            {
                              id: `conf-${Date.now()}`,
                              requirement: t.requirement,
                              evidence: t.evidence,
                              category: "Scope",
                              status: "confirmed",
                              validationStatus: "human_edited",
                              approvalStatus: "approved",
                              source: "human",
                              matchRange: t.matchRange,
                            },
                            ...proj.brief.confirmedRequirements,
                          ],
                        },
                      };
                    }, "Promoted requirement to confirmed")
                  }
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* DELIVERABLES */}
      {activeNav === "deliverables" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-2xl font-bold text-[#161614]">
                Deliverables Checklist
              </h1>
              <p className="text-sm text-[#524E47]">
                Track execution progress, edit items, filter by status, and add custom tasks.
              </p>
            </div>
            {projects.length > 0 && (
              <select
                aria-label="Select project for deliverables"
                value={selectedProject?.id ?? ""}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                className="rounded-md border border-[#161614] bg-white px-3.5 py-2 text-sm font-semibold text-[#161614]"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            )}
          </div>

          {selectedProject && (
            <DeliverablesPanel
              deliverables={selectedProject.deliverables}
              onToggleDeliverable={(id) =>
                updateProjectRequirements((proj) => {
                  const nextDel = proj.deliverables.map((d) =>
                    d.id === id
                      ? {
                          ...d,
                          status:
                            d.status === "completed"
                              ? ("pending" as const)
                              : ("completed" as const),
                        }
                      : d
                  );
                  const doneCount = nextDel.filter((d) => d.status === "completed").length;
                  const pct =
                    nextDel.length > 0
                      ? Math.round((doneCount / nextDel.length) * 100)
                      : proj.progress;
                  return { ...proj, deliverables: nextDel, progress: pct };
                }, "Updated deliverable checklist")
              }
              onAddDeliverable={(name, description, relatedRequirement) =>
                updateProjectRequirements(
                  (proj) => ({
                    ...proj,
                    deliverables: [
                      ...proj.deliverables,
                      {
                        id: `del-${Date.now()}`,
                        name,
                        description,
                        status: "pending",
                        relatedRequirement,
                        isCustom: true,
                      },
                    ],
                  }),
                  "Added deliverable"
                )
              }
              onEditDeliverable={(id: string, updates: Partial<DeliverableItem>) =>
                updateProjectRequirements(
                  (proj) => ({
                    ...proj,
                    deliverables: proj.deliverables.map((d) =>
                      d.id === id ? { ...d, ...updates } : d
                    ),
                  }),
                  "Edited deliverable"
                )
              }
              onRemoveDeliverable={(id) =>
                updateProjectRequirements(
                  (proj) => ({
                    ...proj,
                    deliverables: proj.deliverables.filter((d) => d.id !== id),
                  }),
                  "Removed deliverable"
                )
              }
            />
          )}
        </div>
      )}

      {/* CLIENT QUESTIONS */}
      {activeNav === "questions" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-2xl font-bold text-[#161614]">
                Client Questions &amp; Answers
              </h1>
              <p className="text-sm text-[#524E47]">
                Review answers submitted from the Client Portal or manage open clarification
                questions.
              </p>
            </div>
            {projects.length > 0 && (
              <select
                aria-label="Select project for client questions"
                value={selectedProject?.id ?? ""}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                className="rounded-md border border-[#161614] bg-white px-3.5 py-2 text-sm font-semibold text-[#161614]"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            )}
          </div>

          {selectedProject && (
            <div className="space-y-5">
              {/* Show any client-submitted answers clearly */}
              {selectedProject.questions.some((q) => q.answerText) && (
                <div className="rounded-xl border border-[#86EFAC] bg-[#DCFCE7]/40 p-4 space-y-2">
                  <div className="font-display text-sm font-bold text-[#166534] flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" /> Client Answers Received
                  </div>
                  {selectedProject.questions
                    .filter((q) => q.answerText)
                    .map((q) => (
                      <div
                        key={q.id}
                        className="rounded-md border border-[#86EFAC] bg-white p-3 text-xs space-y-1"
                      >
                        <div className="font-semibold text-[#161614]">{q.question}</div>
                        <div className="text-[#166534]">
                          <strong>Answer ({q.answeredByName || "Client"}):</strong>{" "}
                          {q.answerText}
                        </div>
                      </div>
                    ))}
                </div>
              )}

              <ClientQuestionsPanel
                questions={selectedProject.questions}
                onUpdateQuestion={(id: string, updates: Partial<ClientQuestion>) =>
                  updateProjectRequirements(
                    (proj) => ({
                      ...proj,
                      questions: proj.questions.map((q) =>
                        q.id === id ? { ...q, ...updates } : q
                      ),
                    }),
                    "Updated client question"
                  )
                }
                onRemoveQuestion={(id: string) =>
                  updateProjectRequirements(
                    (proj) => ({
                      ...proj,
                      questions: proj.questions.filter((q) => q.id !== id),
                    }),
                    "Removed question"
                  )
                }
              />
            </div>
          )}
        </div>
      )}

      {/* SAVED BRIEFS */}
      {activeNav === "saved" && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-2xl font-bold text-[#161614]">Saved Briefs</h1>
              <p className="text-sm text-[#524E47]">
                Select any saved brief to edit in Tiptap, save changes, copy, or export.
              </p>
            </div>
            <input
              type="search"
              value={savedSearch}
              onChange={(e) => setSavedSearch(e.target.value)}
              placeholder="Search saved briefs..."
              className="rounded-md border border-[#CDC5B5] bg-white px-3.5 py-2 text-xs text-[#161614] w-60"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {savedBriefProjects.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedProjectId(p.id)}
                className={`text-left rounded-xl border p-4 transition-all ${
                  selectedProject?.id === p.id
                    ? "border-[#161614] bg-[#FEF9C3]/60 shadow-[3px_3px_0px_#161614]"
                    : "border-[#E4DFD4] bg-white hover:border-[#161614]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-sm text-[#161614]">{p.title}</span>
                  {p.brief?.clientApproved && (
                    <span className="rounded bg-[#DCFCE7] px-2 py-0.5 font-mono-label text-[10px] text-[#166534]">
                      Approved
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-[#524E47] line-clamp-2">{p.brief?.summary}</p>
              </button>
            ))}
          </div>

          {selectedProject?.brief && (
            <div className="space-y-3">
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() =>
                    persistProjectUpdate(
                      selectedProject,
                      "Saved edited brief",
                      `Saved rich-text brief updates for ${selectedProject.title}.`
                    ).then((ok) => ok && toast("Brief edits saved to project!"))
                  }
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#161614] bg-[#161614] px-4 py-2 text-xs font-semibold text-[#FDE047]"
                >
                  <Save className="w-3.5 h-3.5" /> Save Brief Edits to Project
                </button>
              </div>
              <BriefEditorPanel
                briefHtml={selectedProject.brief.briefHtml}
                onChangeBriefHtml={(html) =>
                  setProjects((prev) =>
                    prev.map((p) =>
                      p.id === selectedProject.id && p.brief
                        ? { ...p, brief: { ...p.brief, briefHtml: html } }
                        : p
                    )
                  )
                }
                onRebuildBrief={() => {
                  if (!selectedProject.brief) return;
                  const rebuilt = buildProjectBrief({
                    projectType: selectedProject.brief.detectedProjectType,
                    summary: selectedProject.brief.summary,
                    confirmedRequirements: selectedProject.brief.confirmedRequirements,
                    unclearRequirements: selectedProject.brief.unclearRequirements,
                    missingInformation: selectedProject.brief.missingInformation,
                    deliverables: selectedProject.deliverables,
                    datesDetected: selectedProject.brief.datesDetected,
                  });
                  updateProjectRequirements(
                    (proj) => ({
                      ...proj,
                      brief: proj.brief
                        ? {
                            ...proj.brief,
                            briefHtml: rebuilt.briefHtml,
                            briefMarkdown: rebuilt.briefMarkdown,
                          }
                        : proj.brief,
                    }),
                    "Synced project brief from review"
                  );
                }}
                projectTitle={selectedProject.title}
              />
            </div>
          )}
        </div>
      )}

      {/* SETTINGS & UPCOMING FEATURES */}
      {activeNav === "settings" && (
        <div className="space-y-8">
          <div className="rounded-xl border border-[#E4DFD4] bg-white p-6 max-w-2xl space-y-4">
            <h1 className="font-display text-2xl font-bold text-[#161614]">
              Freelancer Workspace Settings
            </h1>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <span className="font-mono-label text-[11px] uppercase text-[#78716C] block">
                  Name
                </span>
                <span className="font-semibold text-[#161614]">{user.name}</span>
              </div>
              <div>
                <span className="font-mono-label text-[11px] uppercase text-[#78716C] block">
                  Email
                </span>
                <span className="font-semibold text-[#161614]">{user.email}</span>
              </div>
              <div>
                <span className="font-mono-label text-[11px] uppercase text-[#78716C] block">
                  Role
                </span>
                <span className="font-semibold capitalize text-[#161614]">{user.role}</span>
              </div>
              <div>
                <span className="font-mono-label text-[11px] uppercase text-[#78716C] block">
                  Storage Mode
                </span>
                <span className="font-semibold text-[#161614]">
                  {dbConfigured
                    ? "PostgreSQL Multi-User Storage"
                    : user.isDemo
                    ? "Demo Sandbox (Isolated Session)"
                    : "Local Server Persistence"}
                </span>
              </div>
            </div>
          </div>

          <ComingSoonSection compact />
        </div>
      )}
    </PortalShell>
  );
}

"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  LayoutDashboard,
  FolderKanban,
  PlusCircle,
  FileCheck2,
  MessageCircleQuestion,
  MessagesSquare,
  Settings,
  Clock,
  CheckCircle2,
  AlertCircle,
  Send,
  Loader2,
  ArrowRight,
  Paperclip,
  Sparkles,
} from "lucide-react";
import { ComingSoonSection } from "@/components/ComingSoonSection";
import { useToast } from "@/components/ToastProvider";
import {
  ActivityRecord,
  ProjectRecord,
  SafeUser,
} from "@/lib/saas-types";
import { ProjectType } from "@/lib/types";
import { PortalNavItem, PortalShell } from "./PortalShell";

const STATUS_BADGES: Record<string, { label: string; cls: string }> = {
  pending_review: {
    label: "Pending Review",
    cls: "bg-[#EFEAE0] text-[#524E47] border-[#CDC5B5]",
  },
  clarification_needed: {
    label: "Clarification Needed",
    cls: "bg-[#FEF3C7] text-[#92400E] border-[#FCD34D]",
  },
  brief_ready: {
    label: "Brief Ready for Approval",
    cls: "bg-[#DBEAFE] text-[#1E40AF] border-[#93C5FD]",
  },
  approved: {
    label: "Approved",
    cls: "bg-[#DCFCE7] text-[#166534] border-[#86EFAC]",
  },
  in_progress: {
    label: "In Progress",
    cls: "bg-[#DCFCE7] text-[#166534] border-[#86EFAC]",
  },
  completed: {
    label: "Completed",
    cls: "bg-[#161614] text-[#FDE047] border-[#161614]",
  },
};

export function ClientPortalClient({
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

  // Submit Request form state
  const [reqTitle, setReqTitle] = useState("");
  const [reqCategory, setReqCategory] = useState<ProjectType>("website");
  const [reqDescription, setReqDescription] = useState("");
  const [reqDeadline, setReqDeadline] = useState("");
  const [reqBudget, setReqBudget] = useState("");
  const [reqAttachment, setReqAttachment] = useState("");
  const [submittingReq, setSubmittingReq] = useState(false);

  // Answer / Corrections / Messages state
  const [answerDrafts, setAnswerDrafts] = useState<Record<string, string>>({});
  const [submittingAnswerId, setSubmittingAnswerId] = useState<string | null>(null);
  const [correctionNote, setCorrectionNote] = useState("");
  const [showCorrectionBox, setShowCorrectionBox] = useState(false);
  const [approving, setApproving] = useState(false);
  const [messageInput, setMessageInput] = useState("");
  const [sendingMsg, setSendingMsg] = useState(false);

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

  const totalProjects = projects.length;
  const activeProjects = projects.filter((p) => p.status !== "completed").length;
  const pendingApprovals = projects.filter(
    (p) => p.brief && !p.brief.clientApproved
  ).length;
  const unansweredQuestionsCount = projects.reduce(
    (sum, p) => sum + p.questions.filter((q) => !q.answered).length,
    0
  );

  const navItems: PortalNavItem[] = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "projects", label: "My Projects", icon: FolderKanban, badge: totalProjects },
    { id: "submit", label: "Submit a Request", icon: PlusCircle },
    {
      id: "briefs",
      label: "Project Briefs",
      icon: FileCheck2,
      badge: pendingApprovals > 0 ? pendingApprovals : undefined,
    },
    {
      id: "clarifications",
      label: "Clarifications",
      icon: MessageCircleQuestion,
      badge: unansweredQuestionsCount > 0 ? unansweredQuestionsCount : undefined,
    },
    { id: "messages", label: "Messages", icon: MessagesSquare },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  const handleCreateRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (reqTitle.trim().length < 3 || reqDescription.trim().length < 5) {
      toast("Please enter a project title and description.", "warning");
      return;
    }

    setSubmittingReq(true);
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: reqTitle.trim(),
          category: reqCategory,
          description: reqDescription.trim(),
          desiredDeadline: reqDeadline.trim() || null,
          budgetRange: reqBudget.trim() || null,
          attachmentName: reqAttachment.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        toast(data.error || "Unable to submit request.", "warning");
        return;
      }

      await refreshProjects();
      setSelectedProjectId(data.project.id);
      setReqTitle("");
      setReqDescription("");
      setReqDeadline("");
      setReqBudget("");
      setReqAttachment("");
      setActiveNav("briefs");
      toast("Request analysed and structured into a project brief!");
    } catch {
      toast("Network error while submitting request.", "warning");
    } finally {
      setSubmittingReq(false);
    }
  };

  const handleAnswerQuestion = async (projectId: string, questionId: string) => {
    const answerText = (answerDrafts[questionId] ?? "").trim();
    if (!answerText) {
      toast("Please enter your answer first.", "warning");
      return;
    }

    setSubmittingAnswerId(questionId);
    try {
      const res = await fetch(
        `/api/projects/${projectId}/questions/${questionId}/answer`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ answerText }),
        }
      );
      const data = await res.json();
      if (!res.ok || !data.ok) {
        toast(data.error || "Failed to save answer.", "warning");
        return;
      }
      setAnswerDrafts((prev) => ({ ...prev, [questionId]: "" }));
      await refreshProjects();
      toast("Clarification answer saved!");
    } finally {
      setSubmittingAnswerId(null);
    }
  };

  const handleBriefDecision = async (
    projectId: string,
    action: "approve" | "request_corrections"
  ) => {
    setApproving(true);
    try {
      const res = await fetch(`/api/projects/${projectId}/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          note: action === "request_corrections" ? correctionNote : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        toast(data.error || "Unable to update brief status.", "warning");
        return;
      }
      setShowCorrectionBox(false);
      setCorrectionNote("");
      await refreshProjects();
      toast(
        action === "approve"
          ? "Project brief approved!"
          : "Correction request sent to your freelancer."
      );
    } finally {
      setApproving(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject || !messageInput.trim()) return;
    setSendingMsg(true);
    try {
      const res = await fetch(`/api/projects/${selectedProject.id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: messageInput.trim() }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        toast(data.error || "Failed to send message.", "warning");
        return;
      }
      setMessageInput("");
      await refreshProjects();
      toast("Message sent.");
    } finally {
      setSendingMsg(false);
    }
  };

  return (
    <PortalShell
      user={user}
      portalTitle="Client Portal"
      portalAccentClass="border-[#86EFAC] bg-[#DCFCE7] text-[#166534]"
      navItems={navItems}
      activeNav={activeNav}
      onSelectNav={setActiveNav}
      headerAction={
        <button
          type="button"
          onClick={() => setActiveNav("submit")}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#161614] bg-[#FDE047] px-3 py-1.5 text-xs font-bold text-[#161614] hover:bg-[#FEF08A]"
        >
          <PlusCircle className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Submit Request</span>
        </button>
      }
    >
      {/* OVERVIEW */}
      {activeNav === "overview" && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#161614]">
                Welcome back, {user.name}
              </h1>
              <p className="text-sm text-[#524E47] mt-0.5">
                Track project clarity, answer open scope questions, and approve briefs before
                work starts.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveNav("submit")}
              className="inline-flex items-center gap-2 rounded-md border border-[#161614] bg-[#161614] px-4 py-2 text-xs font-semibold text-white shadow-[2px_2px_0px_#FDE047]"
            >
              Submit New Request <ArrowRight className="w-3.5 h-3.5 text-[#FDE047]" />
            </button>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: "Total Projects", value: totalProjects, cls: "bg-white border-[#E4DFD4]" },
              { label: "Active Projects", value: activeProjects, cls: "bg-white border-[#E4DFD4]" },
              {
                label: "Pending Approvals",
                value: pendingApprovals,
                cls: "bg-[#FEF9C3] border-[#FCD34D]",
              },
              {
                label: "Questions Awaiting Answers",
                value: unansweredQuestionsCount,
                cls: "bg-[#FEE2E2]/60 border-[#FCA5A5]",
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
            {/* Recently Updated Projects */}
            <section className="lg:col-span-7 rounded-xl border border-[#E4DFD4] bg-white p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-[#161614]">
                  Recently Updated Projects
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveNav("projects")}
                  className="text-xs font-semibold text-[#161614] hover:underline"
                >
                  View all
                </button>
              </div>
              {projects.length === 0 ? (
                <p className="text-sm text-[#524E47]">
                  No projects submitted yet. Click &ldquo;Submit a Request&rdquo; to start.
                </p>
              ) : (
                <div className="space-y-3">
                  {projects.slice(0, 4).map((p) => {
                    const badge = STATUS_BADGES[p.status] ?? STATUS_BADGES.pending_review;
                    return (
                      <div
                        key={p.id}
                        className="rounded-lg border border-[#E4DFD4] bg-[#FAF8F4] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-sm text-[#161614]">
                              {p.title}
                            </span>
                            <span
                              className={`rounded border px-2 py-0.5 font-mono-label text-[10px] font-semibold ${badge.cls}`}
                            >
                              {badge.label}
                            </span>
                          </div>
                          <div className="text-xs text-[#524E47]">
                            Assigned: {p.freelancerName || "Awaiting freelancer"} · Progress:{" "}
                            {p.progress}%
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedProjectId(p.id);
                            setActiveNav("briefs");
                          }}
                          className="rounded-md border border-[#161614] bg-white px-3 py-1.5 text-xs font-semibold text-[#161614] hover:bg-[#FDE047] shrink-0"
                        >
                          View Project
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Project Activity Feed */}
            <section className="lg:col-span-5 rounded-xl border border-[#E4DFD4] bg-white p-5 space-y-4">
              <h2 className="font-display text-lg font-bold text-[#161614]">
                Project Activity
              </h2>
              {activities.length === 0 ? (
                <p className="text-sm text-[#524E47]">No recent activity recorded.</p>
              ) : (
                <div className="space-y-3">
                  {activities.slice(0, 6).map((act) => (
                    <div
                      key={act.id}
                      className="border-l-2 border-[#FDE047] pl-3 py-0.5 space-y-0.5"
                    >
                      <div className="text-xs font-semibold text-[#161614]">
                        {act.action}{" "}
                        {act.projectTitle && (
                          <span className="font-normal text-[#524E47]">
                            · {act.projectTitle}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#524E47]">{act.detail}</p>
                      <div className="font-mono-label text-[10px] text-[#78716C]">
                        {act.actorName} · {new Date(act.createdAt).toLocaleString()}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {/* MY PROJECTS */}
      {activeNav === "projects" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-2xl font-bold text-[#161614]">My Projects</h1>
              <p className="text-sm text-[#524E47]">
                All project requests and briefs submitted under your account.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveNav("submit")}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#161614] bg-[#FDE047] px-4 py-2 text-xs font-bold text-[#161614]"
            >
              <PlusCircle className="w-4 h-4" /> Submit Request
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {projects.map((p) => {
              const badge = STATUS_BADGES[p.status] ?? STATUS_BADGES.pending_review;
              return (
                <div
                  key={p.id}
                  className="rounded-xl border border-[#161614] bg-white p-5 shadow-[3px_3px_0px_#E4DFD4] flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="font-display text-lg font-bold text-[#161614]">
                        {p.title}
                      </h2>
                      <span
                        className={`rounded border px-2 py-0.5 font-mono-label text-[10px] font-semibold shrink-0 ${badge.cls}`}
                      >
                        {badge.label}
                      </span>
                    </div>
                    <p className="text-xs text-[#524E47] line-clamp-2">{p.description}</p>
                    <div className="text-xs text-[#524E47] space-y-1 pt-1">
                      <div>
                        <strong>Assigned freelancer:</strong>{" "}
                        {p.freelancerName || "Awaiting assignment"}
                      </div>
                      <div>
                        <strong>Last updated:</strong>{" "}
                        {new Date(p.updatedAt).toLocaleDateString()}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-[#E4DFD4]">
                    <div className="flex items-center justify-between text-xs font-mono-label">
                      <span className="text-[#524E47]">Progress</span>
                      <span className="font-semibold text-[#161614]">{p.progress}%</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#EFEAE0] overflow-hidden">
                      <div
                        style={{ width: `${p.progress}%` }}
                        className="h-full bg-[#166534] rounded-full"
                      />
                    </div>
                    <div className="pt-2 flex items-center justify-between">
                      <span className="font-mono-label text-[11px] text-[#78716C]">
                        {p.questions.filter((q) => !q.answered).length} open question(s)
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedProjectId(p.id);
                          setActiveNav("briefs");
                        }}
                        className="rounded-md border border-[#161614] bg-[#FDE047] px-3.5 py-1.5 text-xs font-bold text-[#161614]"
                      >
                        View Project
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SUBMIT A REQUEST */}
      {activeNav === "submit" && (
        <div className="max-w-3xl space-y-5">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#161614]">
              Submit a Project Request
            </h1>
            <p className="text-sm text-[#524E47]">
              Write naturally—even informal or incomplete thoughts work. BriefReady will structure
              confirmed items and identify what needs clarification.
            </p>
          </div>

          <form
            onSubmit={handleCreateRequest}
            className="rounded-xl border border-[#161614] bg-white p-6 shadow-[4px_4px_0px_#161614] space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="client-req-title"
                  className="block text-xs font-semibold text-[#161614] mb-1"
                >
                  Project title
                </label>
                <input
                  id="client-req-title"
                  type="text"
                  required
                  value={reqTitle}
                  onChange={(e) => setReqTitle(e.target.value)}
                  placeholder="e.g., Horizon Dental Clinic Website"
                  className="w-full rounded-md border border-[#CDC5B5] bg-[#FAF8F4] px-3.5 py-2 text-sm text-[#161614] focus:border-[#161614] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="client-req-category"
                  className="block text-xs font-semibold text-[#161614] mb-1"
                >
                  Project category
                </label>
                <select
                  id="client-req-category"
                  value={reqCategory}
                  onChange={(e) => setReqCategory(e.target.value as ProjectType)}
                  className="w-full rounded-md border border-[#CDC5B5] bg-[#FAF8F4] px-3.5 py-2 text-sm text-[#161614] focus:border-[#161614] focus:bg-white focus:outline-none"
                >
                  <option value="website">Website</option>
                  <option value="ecommerce">E-Commerce Store</option>
                  <option value="mobile_app">Mobile Application</option>
                  <option value="dashboard">Dashboard / Portal</option>
                  <option value="general">General Software</option>
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="client-req-desc"
                className="block text-xs font-semibold text-[#161614] mb-1"
              >
                Project description (vague or informal requests supported)
              </label>
              <textarea
                id="client-req-desc"
                rows={5}
                required
                value={reqDescription}
                onChange={(e) => setReqDescription(e.target.value)}
                placeholder="Describe what you need, e.g.: We need a modern website for our clinic quickly with appointment booking and a contact form. Budget around 25k."
                className="w-full rounded-md border border-[#CDC5B5] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#161614] focus:border-[#161614] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label
                  htmlFor="client-req-deadline"
                  className="block text-xs font-semibold text-[#161614] mb-1"
                >
                  Desired deadline
                </label>
                <input
                  id="client-req-deadline"
                  type="text"
                  value={reqDeadline}
                  onChange={(e) => setReqDeadline(e.target.value)}
                  placeholder="e.g., May 15, 2027"
                  className="w-full rounded-md border border-[#CDC5B5] bg-[#FAF8F4] px-3 py-2 text-sm text-[#161614]"
                />
              </div>

              <div>
                <label
                  htmlFor="client-req-budget"
                  className="block text-xs font-semibold text-[#161614] mb-1"
                >
                  Budget range (optional)
                </label>
                <input
                  id="client-req-budget"
                  type="text"
                  value={reqBudget}
                  onChange={(e) => setReqBudget(e.target.value)}
                  placeholder="e.g., $2,000 – $3,000"
                  className="w-full rounded-md border border-[#CDC5B5] bg-[#FAF8F4] px-3 py-2 text-sm text-[#161614]"
                />
              </div>

              <div>
                <label
                  htmlFor="client-req-attachment"
                  className="block text-xs font-semibold text-[#161614] mb-1"
                >
                  Attachment reference (optional)
                </label>
                <div className="relative">
                  <Paperclip className="w-3.5 h-3.5 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="client-req-attachment"
                    type="text"
                    value={reqAttachment}
                    onChange={(e) => setReqAttachment(e.target.value)}
                    placeholder="brand-assets.zip"
                    className="w-full rounded-md border border-[#CDC5B5] bg-[#FAF8F4] pl-8 pr-3 py-2 text-sm text-[#161614]"
                  />
                </div>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end">
              <button
                type="submit"
                disabled={submittingReq}
                className="inline-flex items-center gap-2 rounded-md border border-[#161614] bg-[#FDE047] px-6 py-2.5 text-sm font-bold text-[#161614] shadow-[2px_2px_0px_#161614] disabled:opacity-50"
              >
                {submittingReq ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Analysing &amp; Creating Brief...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" /> Submit &amp; Structure Request
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* PROJECT BRIEFS */}
      {activeNav === "briefs" && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-2xl font-bold text-[#161614]">
                Project Briefs &amp; Approval
              </h1>
              <p className="text-sm text-[#524E47]">
                Review verified requirements, answer open questions, or explicitly approve the
                brief.
              </p>
            </div>

            {projects.length > 0 && (
              <select
                aria-label="Select project brief"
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

          {!selectedProject || !selectedProject.brief ? (
            <div className="rounded-xl border border-dashed border-[#CDC5B5] bg-white p-8 text-center text-sm text-[#524E47]">
              This project does not have a generated brief yet. Your freelancer will analyse it
              shortly.
            </div>
          ) : (
            <div className="space-y-6">
              {/* Explicit Approval Banner */}
              <div
                className={`rounded-xl border p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
                  selectedProject.brief.clientApproved
                    ? "border-[#86EFAC] bg-[#DCFCE7]/60"
                    : "border-[#161614] bg-[#FEF9C3]/70"
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    {selectedProject.brief.clientApproved ? (
                      <CheckCircle2 className="w-5 h-5 text-[#166534]" />
                    ) : (
                      <Clock className="w-5 h-5 text-[#92400E]" />
                    )}
                    <span className="font-display text-lg font-bold text-[#161614]">
                      {selectedProject.brief.clientApproved
                        ? "Brief Approved by Client"
                        : "Awaiting Your Brief Approval"}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#524E47]">
                    {selectedProject.brief.clientApproved
                      ? `Approved on ${
                          selectedProject.brief.approvedAt
                            ? new Date(selectedProject.brief.approvedAt).toLocaleString()
                            : "record"
                        }. Scope is locked for execution.`
                      : "Confirm that the confirmed requirements match your expectations, or request corrections."}
                  </p>
                  {selectedProject.brief.correctionRequestNote && (
                    <p className="text-xs font-medium text-[#991B1B]">
                      Last correction note: {selectedProject.brief.correctionRequestNote}
                    </p>
                  )}
                </div>

                {!selectedProject.brief.clientApproved && (
                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setShowCorrectionBox((p) => !p)}
                      className="rounded-md border border-[#161614] bg-white px-4 py-2 text-xs font-semibold text-[#161614]"
                    >
                      Request Corrections
                    </button>
                    <button
                      type="button"
                      disabled={approving}
                      onClick={() =>
                        handleBriefDecision(selectedProject.id, "approve")
                      }
                      className="rounded-md border border-[#161614] bg-[#166534] px-5 py-2 text-xs font-bold text-white hover:bg-[#14532D] disabled:opacity-50"
                    >
                      {approving ? "Saving..." : "Approve Brief"}
                    </button>
                  </div>
                )}
              </div>

              {showCorrectionBox && (
                <div className="rounded-xl border border-[#FCA5A5] bg-white p-4 space-y-3">
                  <label
                    htmlFor="correction-note-input"
                    className="block text-xs font-semibold text-[#161614]"
                  >
                    What should be corrected or updated in this brief?
                  </label>
                  <textarea
                    id="correction-note-input"
                    rows={3}
                    value={correctionNote}
                    onChange={(e) => setCorrectionNote(e.target.value)}
                    placeholder="Explain which deliverable, deadline, or requirement needs adjustment..."
                    className="w-full rounded-md border border-[#CDC5B5] bg-[#FAF8F4] px-3 py-2 text-sm text-[#161614]"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowCorrectionBox(false)}
                      className="rounded-md border border-[#CDC5B5] px-3 py-1.5 text-xs text-[#524E47]"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={approving}
                      onClick={() =>
                        handleBriefDecision(selectedProject.id, "request_corrections")
                      }
                      className="rounded-md border border-[#161614] bg-[#FEE2E2] px-4 py-1.5 text-xs font-bold text-[#991B1B]"
                    >
                      Send Correction Request
                    </button>
                  </div>
                </div>
              )}

              {/* Confirmed vs Unclear Requirements */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <section className="rounded-xl border border-[#E4DFD4] bg-white p-5 space-y-3">
                  <h2 className="font-display text-base font-bold text-[#166534]">
                    Confirmed Requirements ({selectedProject.brief.confirmedRequirements.length})
                  </h2>
                  {selectedProject.brief.confirmedRequirements.map((c) => (
                    <div
                      key={c.id}
                      className="rounded-lg border border-[#86EFAC] bg-[#DCFCE7]/30 p-3 space-y-1"
                    >
                      <div className="text-sm font-semibold text-[#161614]">
                        {c.requirement}
                      </div>
                      <div className="font-mono-label text-[11px] text-[#524E47]">
                        Quoted from your request: &ldquo;{c.evidence}&rdquo;
                      </div>
                    </div>
                  ))}
                </section>

                <section className="rounded-xl border border-[#E4DFD4] bg-white p-5 space-y-3">
                  <h2 className="font-display text-base font-bold text-[#92400E]">
                    Unclear Items Needing Alignment (
                    {selectedProject.brief.unclearRequirements.length})
                  </h2>
                  {selectedProject.brief.unclearRequirements.length === 0 ? (
                    <p className="text-xs text-[#524E47]">No ambiguous wording flagged.</p>
                  ) : (
                    selectedProject.brief.unclearRequirements.map((u) => (
                      <div
                        key={u.id}
                        className="rounded-lg border border-[#FCD34D] bg-[#FEF3C7]/40 p-3 space-y-1"
                      >
                        <div className="text-sm font-semibold text-[#161614]">
                          {u.requirement}
                        </div>
                        <p className="text-xs text-[#524E47]">{u.reason}</p>
                        <div className="font-mono-label text-[11px] text-[#92400E]">
                          &ldquo;{u.evidence}&rdquo;
                        </div>
                      </div>
                    ))
                  )}
                </section>
              </div>

              {/* Generated Document */}
              <section className="rounded-xl border border-[#E4DFD4] bg-white p-6 space-y-3">
                <div className="flex items-center justify-between border-b border-[#E4DFD4] pb-3">
                  <h2 className="font-display text-lg font-bold text-[#161614]">
                    Generated Project Brief
                  </h2>
                  <span className="font-mono-label text-xs text-[#524E47]">
                    Coverage: {selectedProject.brief.completenessScore}%
                  </span>
                </div>
                <div
                  className="prose prose-sm max-w-none text-[#161614] space-y-2 [&_h1]:font-display [&_h1]:text-xl [&_h1]:font-bold [&_h2]:font-display [&_h2]:text-base [&_h2]:font-bold [&_h2]:mt-4 [&_h2]:border-b [&_h2]:border-[#E4DFD4] [&_h2]:pb-1 [&_ul]:list-disc [&_ul]:pl-5"
                  dangerouslySetInnerHTML={{ __html: selectedProject.brief.briefHtml }}
                />
              </section>
            </div>
          )}
        </div>
      )}

      {/* CLARIFICATIONS */}
      {activeNav === "clarifications" && (
        <div className="space-y-5">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#161614]">
              Clarification Questions
            </h1>
            <p className="text-sm text-[#524E47]">
              Answer open questions from BriefReady or your assigned freelancer. Every answer
              remains linked to its original question.
            </p>
          </div>

          {projects.every((p) => p.questions.length === 0) ? (
            <div className="rounded-xl border border-dashed border-[#CDC5B5] bg-white p-8 text-center text-sm text-[#524E47]">
              No clarification questions pending right now.
            </div>
          ) : (
            <div className="space-y-6">
              {projects.map((p) => {
                if (p.questions.length === 0) return null;
                return (
                  <section
                    key={p.id}
                    className="rounded-xl border border-[#E4DFD4] bg-white p-5 space-y-4"
                  >
                    <div className="flex items-center justify-between border-b border-[#E4DFD4] pb-2.5">
                      <h2 className="font-display text-lg font-bold text-[#161614]">
                        {p.title}
                      </h2>
                      <span className="font-mono-label text-xs text-[#524E47]">
                        {p.questions.filter((q) => !q.answered).length} unanswered
                      </span>
                    </div>

                    <div className="space-y-3">
                      {p.questions.map((q) => (
                        <div
                          key={q.id}
                          className={`rounded-lg border p-4 space-y-2.5 ${
                            q.answered
                              ? "border-[#86EFAC] bg-[#DCFCE7]/30"
                              : "border-[#FCD34D] bg-[#FEF9C3]/40"
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-mono-label text-[10px] uppercase font-bold px-2 py-0.5 rounded border border-[#CDC5B5] bg-white text-[#161614]">
                              {q.priority} · {q.relatedField}
                            </span>
                            {q.answered ? (
                              <span className="text-xs font-semibold text-[#166534] inline-flex items-center gap-1">
                                <CheckCircle2 className="w-3.5 h-3.5" /> Answered
                              </span>
                            ) : (
                              <span className="text-xs font-semibold text-[#92400E] inline-flex items-center gap-1">
                                <AlertCircle className="w-3.5 h-3.5" /> Needs Your Answer
                              </span>
                            )}
                          </div>

                          <div className="font-semibold text-sm text-[#161614]">
                            {q.question}
                          </div>
                          <p className="text-xs text-[#524E47]">Why it matters: {q.reason}</p>

                          {q.answered && q.answerText ? (
                            <div className="rounded-md border border-[#86EFAC] bg-white px-3.5 py-2.5 text-xs space-y-1">
                              <div className="font-mono-label text-[10px] uppercase text-[#166534]">
                                Your Answer ({q.answeredByName || user.name})
                              </div>
                              <div className="text-[#161614] font-medium">{q.answerText}</div>
                            </div>
                          ) : (
                            <div className="flex flex-col sm:flex-row gap-2 pt-1">
                              <input
                                type="text"
                                value={answerDrafts[q.id] ?? ""}
                                onChange={(e) =>
                                  setAnswerDrafts((prev) => ({
                                    ...prev,
                                    [q.id]: e.target.value,
                                  }))
                                }
                                placeholder="Type your clear answer for this question..."
                                className="flex-1 rounded-md border border-[#CDC5B5] bg-white px-3 py-2 text-xs text-[#161614]"
                              />
                              <button
                                type="button"
                                disabled={submittingAnswerId === q.id}
                                onClick={() => handleAnswerQuestion(p.id, q.id)}
                                className="rounded-md border border-[#161614] bg-[#161614] px-4 py-2 text-xs font-semibold text-white hover:bg-[#292824] disabled:opacity-50"
                              >
                                {submittingAnswerId === q.id ? "Submitting..." : "Submit Answer"}
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </section>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* MESSAGES */}
      {activeNav === "messages" && (
        <div className="space-y-5 max-w-3xl">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-2xl font-bold text-[#161614]">
                Project Messages
              </h1>
              <p className="text-sm text-[#524E47]">
                Communicate directly with your assigned freelancer inside each project context.
              </p>
            </div>
            {projects.length > 0 && (
              <select
                aria-label="Select project messages"
                value={selectedProject?.id ?? ""}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                className="rounded-md border border-[#161614] bg-white px-3 py-2 text-xs font-semibold text-[#161614]"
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
            <div className="rounded-xl border border-[#161614] bg-white overflow-hidden">
              <div className="border-b border-[#E4DFD4] bg-[#FAF8F4] px-5 py-3 text-xs font-mono-label text-[#524E47]">
                {selectedProject.title} · Assigned to:{" "}
                {selectedProject.freelancerName || "Unassigned"}
              </div>
              <div className="p-5 space-y-3 min-h-[260px] max-h-[420px] overflow-y-auto">
                {selectedProject.messages.length === 0 ? (
                  <p className="text-sm text-[#78716C]">
                    No messages yet. Start the conversation below.
                  </p>
                ) : (
                  selectedProject.messages.map((m) => (
                    <div
                      key={m.id}
                      className={`rounded-lg border p-3.5 text-sm ${
                        m.senderRole === "client"
                          ? "border-[#86EFAC] bg-[#DCFCE7]/30 ml-6"
                          : "border-[#E4DFD4] bg-[#FAF8F4] mr-6"
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] font-mono-label text-[#524E47] mb-1">
                        <span>
                          {m.senderName} ({m.senderRole})
                        </span>
                        <span>{new Date(m.createdAt).toLocaleString()}</span>
                      </div>
                      <p className="text-[#161614]">{m.body}</p>
                    </div>
                  ))
                )}
              </div>
              <form
                onSubmit={handleSendMessage}
                className="border-t border-[#E4DFD4] p-3.5 bg-[#FAF8F4] flex gap-2"
              >
                <input
                  type="text"
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  placeholder="Write a message about this project..."
                  className="flex-1 rounded-md border border-[#CDC5B5] bg-white px-3.5 py-2 text-sm text-[#161614]"
                />
                <button
                  type="submit"
                  disabled={sendingMsg || !messageInput.trim()}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#161614] bg-[#FDE047] px-4 py-2 text-xs font-bold text-[#161614] disabled:opacity-40"
                >
                  <Send className="w-3.5 h-3.5" /> Send
                </button>
              </form>
            </div>
          )}
        </div>
      )}

      {/* SETTINGS & UPCOMING FEATURES */}
      {activeNav === "settings" && (
        <div className="space-y-8">
          <div className="rounded-xl border border-[#E4DFD4] bg-white p-6 max-w-2xl space-y-4">
            <h1 className="font-display text-2xl font-bold text-[#161614]">
              Client Account Settings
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
                  Persistence Mode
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

"use client";

import React, { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  ShieldCheck,
  AlertTriangle,
  Sparkles,
  FileText,
  ListChecks,
  MessageSquareMore,
  Layers,
  Download,
  Info,
  Cpu,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { useToast } from "@/components/ToastProvider";
import { buildProjectBrief } from "@/lib/brief-builder";
import { EXAMPLE_REQUESTS } from "@/lib/examples";
import {
  AnalysisResult,
  ClientQuestion,
  ConfirmedRequirement,
  ProjectTypeOption,
  UnclearRequirement,
} from "@/lib/types";
import { RequestInputPanel } from "./RequestInputPanel";
import { ActiveHighlight, SourceHighlighter } from "./SourceHighlighter";
import { RequirementsReviewPanel } from "./RequirementsReviewPanel";
import { BriefEditorPanel } from "./BriefEditorPanel";
import { DeliverablesPanel } from "./DeliverablesPanel";
import { ClientQuestionsPanel } from "./ClientQuestionsPanel";

const STORAGE_KEY = "briefready:workspace:v1";

type WorkspaceTab = "review" | "brief" | "deliverables" | "questions";

const ANALYSIS_STEPS = [
  "Scanning vague wording & dates...",
  "Running AI requirement extraction...",
  "Verifying exact quotes in Safety Gate...",
  "Evaluating project checklist & ranking questions...",
  "Synthesizing editable brief...",
];

const PROJECT_TYPE_BADGES: Record<string, string> = {
  website: "Business Website",
  ecommerce: "E-Commerce Platform",
  mobile_app: "Mobile Application",
  dashboard: "Dashboard / Internal Tool",
  general: "General Digital Product",
};

interface SavedWorkspaceState {
  requestText: string;
  projectType: ProjectTypeOption;
  maskPii: boolean;
  result: AnalysisResult | null;
  activeTab: WorkspaceTab;
}

export function WorkspaceClient() {
  const { toast } = useToast();
  const searchParams = useSearchParams();

  const [hydrated, setHydrated] = useState(false);
  const [requestText, setRequestText] = useState("");
  const [projectType, setProjectType] = useState<ProjectTypeOption>("auto");
  const [maskPii, setMaskPii] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("review");
  const [activeHighlight, setActiveHighlight] = useState<ActiveHighlight | null>(null);
  const [isInputCollapsed, setIsInputCollapsed] = useState(false);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisStepIdx, setAnalysisStepIdx] = useState(0);
  const [validationError, setValidationError] = useState<string | null>(null);

  // Hydrate from localStorage or ?example= parameter
  useEffect(() => {
    const hydrate = () => {
      try {
        const exampleParam = searchParams.get("example");
        const rawSaved = localStorage.getItem(STORAGE_KEY);
        if (exampleParam) {
          const matched = EXAMPLE_REQUESTS.find(
            (ex) =>
              ex.id === exampleParam ||
              ex.id.startsWith(exampleParam) ||
              (exampleParam === "bakery" && ex.id === "business-website") ||
              (exampleParam === "ecommerce" && ex.id === "ecommerce-platform") ||
              (exampleParam === "mobile" && ex.id === "mobile-application")
          );
          if (matched) {
            setRequestText(matched.text);
            setProjectType(matched.projectType);
            setHydrated(true);
            return;
          }
        }
        if (rawSaved) {
          const parsed = JSON.parse(rawSaved) as SavedWorkspaceState;
          if (typeof parsed.requestText === "string") setRequestText(parsed.requestText);
          if (parsed.projectType) setProjectType(parsed.projectType);
          if (typeof parsed.maskPii === "boolean") setMaskPii(parsed.maskPii);
          if (parsed.result) {
            setResult(parsed.result);
            setIsInputCollapsed(true);
          }
          if (parsed.activeTab) setActiveTab(parsed.activeTab);
        }
      } catch {
        // Ignore corrupt storage
      } finally {
        setHydrated(true);
      }
    };
    const timer = setTimeout(hydrate, 0);
    return () => clearTimeout(timer);
  }, [searchParams]);

  // Persist changes to localStorage
  useEffect(() => {
    if (!hydrated) return;
    try {
      const payload: SavedWorkspaceState = {
        requestText,
        projectType,
        maskPii,
        result,
        activeTab,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota errors
    }
  }, [hydrated, requestText, projectType, maskPii, result, activeTab]);

  // Progress indicator ticker only while request is actively running
  useEffect(() => {
    if (!isAnalyzing) return;
    const timer = setInterval(() => {
      setAnalysisStepIdx((prev) => (prev + 1) % ANALYSIS_STEPS.length);
    }, 950);
    return () => clearInterval(timer);
  }, [isAnalyzing]);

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

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestText: trimmed,
          projectType,
          maskPii,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.ok) {
        setValidationError(data.error || "Analysis failed. Please try again.");
        toast(data.error || "Analysis failed.", "warning");
        return;
      }

      const nextResult = data.result as AnalysisResult;
      setResult(nextResult);
      setActiveTab("review");
      setIsInputCollapsed(true);

      if (nextResult.confirmedRequirements[0]) {
        const first = nextResult.confirmedRequirements[0];
        setActiveHighlight({
          id: first.id,
          label: first.requirement,
          quote: first.evidence,
          kind: "confirmed",
          range: first.matchRange,
        });
      }

      if (nextResult.meta.isFallback) {
        toast(
          "AI providers unavailable — generated deterministic rule-based review.",
          "warning"
        );
      } else {
        toast("BriefReady analysis complete.");
      }
    } catch {
      setValidationError("Network error while reaching the analysis API.");
      toast("Network error while analysing request.", "warning");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleClear = () => {
    setRequestText("");
    setResult(null);
    setActiveHighlight(null);
    setValidationError(null);
    setIsInputCollapsed(false);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    toast("Workspace cleared.", "info");
  };

  // Requirement mutation handlers
  const handleUpdateConfirmed = (id: string, updates: Partial<ConfirmedRequirement>) => {
    setResult((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        confirmedRequirements: prev.confirmedRequirements.map((item) =>
          item.id === id ? { ...item, ...updates } : item
        ),
      };
    });
  };

  const handleUpdateUnclear = (id: string, updates: Partial<UnclearRequirement>) => {
    setResult((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        unclearRequirements: prev.unclearRequirements.map((item) =>
          item.id === id ? { ...item, ...updates } : item
        ),
      };
    });
  };

  const handleMoveConfirmedToUnclear = (id: string) => {
    setResult((prev) => {
      if (!prev) return prev;
      const target = prev.confirmedRequirements.find((c) => c.id === id);
      if (!target) return prev;
      const moved: UnclearRequirement = {
        id: `unclear-moved-${Date.now()}`,
        requirement: target.requirement,
        evidence: target.evidence,
        reason: "Marked unclear during human review.",
        suggestedQuestion: `Could you clarify the details for "${target.requirement}"?`,
        status: "unclear",
        validationStatus: "human_edited",
        approvalStatus: "edited",
        source: "human",
        matchRange: target.matchRange,
      };
      return {
        ...prev,
        confirmedRequirements: prev.confirmedRequirements.filter((c) => c.id !== id),
        unclearRequirements: [moved, ...prev.unclearRequirements],
      };
    });
    toast("Reclassified as Unclear.", "info");
  };

  const handlePromoteUnclearToConfirmed = (id: string) => {
    setResult((prev) => {
      if (!prev) return prev;
      const target = prev.unclearRequirements.find((u) => u.id === id);
      if (!target) return prev;
      const promoted: ConfirmedRequirement = {
        id: `conf-promoted-${Date.now()}`,
        requirement: target.requirement,
        evidence: target.evidence,
        category: "Scope",
        status: "confirmed",
        validationStatus: "human_edited",
        approvalStatus: "approved",
        source: "human",
        matchRange: target.matchRange,
      };
      return {
        ...prev,
        unclearRequirements: prev.unclearRequirements.filter((u) => u.id !== id),
        confirmedRequirements: [promoted, ...prev.confirmedRequirements],
      };
    });
    toast("Promoted to Confirmed after human verification.");
  };

  const handleRebuildBrief = () => {
    if (!result) return;
    const rebuilt = buildProjectBrief({
      projectType: result.detectedProjectType,
      summary: result.summary,
      confirmedRequirements: result.confirmedRequirements,
      unclearRequirements: result.unclearRequirements,
      missingInformation: result.missingInformation,
      deliverables: result.deliverables,
      datesDetected: result.datesDetected,
    });
    setResult({
      ...result,
      briefHtml: rebuilt.briefHtml,
      briefMarkdown: rebuilt.briefMarkdown,
    });
    toast("Project brief synced with your updated requirements.");
  };

  const handleToggleDeliverable = (id: string) => {
    setResult((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        deliverables: prev.deliverables.map((d) =>
          d.id === id
            ? { ...d, status: d.status === "completed" ? "pending" : "completed" }
            : d
        ),
      };
    });
  };

  const handleAddDeliverable = (
    name: string,
    description: string,
    relatedRequirement: string
  ) => {
    setResult((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        deliverables: [
          ...prev.deliverables,
          {
            id: `del-custom-${Date.now()}`,
            name,
            description,
            status: "pending",
            relatedRequirement,
            isCustom: true,
          },
        ],
      };
    });
  };

  const handleRemoveDeliverable = (id: string) => {
    setResult((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        deliverables: prev.deliverables.filter((d) => d.id !== id),
      };
    });
    toast("Deliverable removed.", "info");
  };

  const handleUpdateQuestion = (id: string, updates: Partial<ClientQuestion>) => {
    setResult((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        clientQuestions: prev.clientQuestions.map((q) =>
          q.id === id ? { ...q, ...updates } : q
        ),
      };
    });
  };

  const handleRemoveQuestion = (id: string) => {
    setResult((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        clientQuestions: prev.clientQuestions.filter((q) => q.id !== id),
      };
    });
    toast("Question removed.", "info");
  };

  const handleExportFullJson = () => {
    if (!result) return;
    const blob = new Blob([JSON.stringify(result, null, 2)], {
      type: "application/json;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `briefready-${result.detectedProjectType}-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast("Exported full BriefReady analysis package (.json).");
  };

  const tabs: Array<{
    id: WorkspaceTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    {
      id: "review",
      label: "Review & Evidence",
      icon: Layers,
      badge: result
        ? result.confirmedRequirements.length +
          result.unclearRequirements.length +
          result.missingInformation.length
        : undefined,
    },
    { id: "brief", label: "Editable Brief", icon: FileText },
    {
      id: "deliverables",
      label: "Deliverables",
      icon: ListChecks,
      badge: result?.deliverables.length,
    },
    {
      id: "questions",
      label: "Client Questions",
      icon: MessageSquareMore,
      badge: result?.clientQuestions.length,
    },
  ];

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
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
          onClear={handleClear}
          isAnalyzing={isAnalyzing}
          validationError={validationError}
          hasResults={Boolean(result)}
          isCollapsed={isInputCollapsed}
          onToggleCollapse={() => setIsInputCollapsed((p) => !p)}
        />

        {/* ANALYSIS LOADING SKELETON & REAL PROGRESS */}
        <AnimatePresence>
          {isAnalyzing && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="rounded-xl border border-[#161614] bg-white p-6 space-y-5 shadow-[4px_4px_0px_#FDE047]"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Sparkles className="w-5 h-5 text-[#161614] animate-pulse" />
                  <span className="font-display text-lg font-bold text-[#161614]">
                    {ANALYSIS_STEPS[analysisStepIdx]}
                  </span>
                </div>
                <span className="font-mono-label text-xs text-[#524E47]">
                  Step {analysisStepIdx + 1} of {ANALYSIS_STEPS.length}
                </span>
              </div>

              <div className="grid grid-cols-5 gap-2">
                {ANALYSIS_STEPS.map((st, idx) => (
                  <div
                    key={st}
                    className={`h-2 rounded-full transition-colors ${
                      idx <= analysisStepIdx ? "bg-[#FDE047] border border-[#161614]" : "bg-[#EFEAE0]"
                    }`}
                  />
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 animate-pulse">
                <div className="h-24 rounded-lg bg-[#FAF8F4] border border-[#E4DFD4]" />
                <div className="h-24 rounded-lg bg-[#FAF8F4] border border-[#E4DFD4]" />
                <div className="h-24 rounded-lg bg-[#FAF8F4] border border-[#E4DFD4]" />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* EMPTY WORKSPACE STATE */}
        {!result && !isAnalyzing && (
          <div className="rounded-xl border border-dashed border-[#CDC5B5] bg-white/70 p-8 sm:p-12 text-center space-y-3">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl border border-[#161614] bg-[#FDE047] mx-auto">
              <ShieldCheck className="w-6 h-6 text-[#161614]" />
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#161614]">
              Paste a client request above or pick an example to begin.
            </h2>
            <p className="text-sm text-[#524E47] max-w-xl mx-auto">
              BriefReady will separate confirmed requirements from unclear wording, surface missing
              decisions, verify exact quotations, and build an editable project brief.
            </p>
          </div>
        )}

        {/* RESULTS DASHBOARD */}
        {result && !isAnalyzing && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="space-y-6"
          >
            {/* Honest Fallback / Provider Status Banner */}
            {result.meta.isFallback ? (
              <div
                role="status"
                className="rounded-xl border border-[#FCD34D] bg-[#FEF3C7] px-5 py-3.5 flex items-start gap-3 text-xs sm:text-sm text-[#92400E]"
              >
                <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <div className="font-bold">
                    Fallback Deterministic Review Active (AI Providers Unavailable)
                  </div>
                  <p>{result.meta.fallbackReason}</p>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-[#E4DFD4] bg-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#524E47]">
                <div className="flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-[#166534]" />
                  <span>
                    Analysed via{" "}
                    <strong className="text-[#161614] uppercase">
                      {result.meta.provider}
                    </strong>{" "}
                    ({result.meta.model}) in {result.meta.durationMs}ms · Safety Gate verified{" "}
                    {result.meta.validationSummary.exactVerified +
                      result.meta.validationSummary.fuzzyVerified}{" "}
                    quote(s)
                  </span>
                  {result.meta.piiMasked && (
                    <span className="rounded bg-[#DCFCE7] px-2 py-0.5 font-mono-label text-[10px] text-[#166534]">
                      PII Masked
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleExportFullJson}
                  className="inline-flex items-center gap-1.5 font-mono-label text-[11px] font-semibold text-[#161614] hover:underline"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export Audit JSON
                </button>
              </div>
            )}

            {/* Overview Metrics Panel */}
            <section
              aria-label="Brief overview"
              className="rounded-xl border border-[#161614] bg-white p-5 sm:p-6 shadow-[4px_4px_0px_#161614] space-y-5"
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1.5 max-w-3xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-[#FDE047] border border-[#161614] px-2.5 py-0.5 font-mono-label text-xs font-bold text-[#161614]">
                      {PROJECT_TYPE_BADGES[result.detectedProjectType] ?? "Project Brief"}
                    </span>
                    <span className="font-mono-label text-[11px] text-[#78716C]">
                      Draft ID: {result.id}
                    </span>
                  </div>
                  <p className="text-sm sm:text-base text-[#161614] leading-relaxed">
                    {result.summary}
                  </p>
                </div>

                {/* Information Coverage Meter */}
                <div className="lg:w-64 shrink-0 rounded-lg border border-[#E4DFD4] bg-[#FAF8F4] p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono-label uppercase text-[#524E47] flex items-center gap-1">
                      Info Coverage
                      <span title="Measures how much scoping information was supplied, not guaranteed project quality.">
                        <Info className="w-3.5 h-3.5 text-[#78716C]" />
                      </span>
                    </span>
                    <span className="font-display text-lg font-bold text-[#161614]">
                      {result.completenessScore}%
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#EFEAE0] overflow-hidden">
                    <div
                      style={{ width: `${result.completenessScore}%` }}
                      className={`h-full rounded-full transition-all ${
                        result.completenessScore >= 70
                          ? "bg-[#166534]"
                          : result.completenessScore >= 40
                          ? "bg-[#D97706]"
                          : "bg-[#991B1B]"
                      }`}
                    />
                  </div>
                  <p className="text-[11px] text-[#78716C]">
                    Reflects stated requirements vs open scoping decisions.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-[#E4DFD4]">
                <div className="rounded-lg border border-[#86EFAC] bg-[#DCFCE7]/40 px-4 py-3">
                  <div className="font-mono-label text-[11px] uppercase text-[#166534]">
                    Confirmed
                  </div>
                  <div className="font-display text-2xl font-bold text-[#166534]">
                    {result.confirmedRequirements.length}
                  </div>
                </div>
                <div className="rounded-lg border border-[#FCD34D] bg-[#FEF3C7]/60 px-4 py-3">
                  <div className="font-mono-label text-[11px] uppercase text-[#92400E]">
                    Unclear
                  </div>
                  <div className="font-display text-2xl font-bold text-[#92400E]">
                    {result.unclearRequirements.length}
                  </div>
                </div>
                <div className="rounded-lg border border-[#FCA5A5] bg-[#FEE2E2]/50 px-4 py-3">
                  <div className="font-mono-label text-[11px] uppercase text-[#991B1B]">
                    Missing Decisions
                  </div>
                  <div className="font-display text-2xl font-bold text-[#991B1B]">
                    {result.missingInformation.length}
                  </div>
                </div>
                <div className="rounded-lg border border-[#CDC5B5] bg-[#FAF8F4] px-4 py-3">
                  <div className="font-mono-label text-[11px] uppercase text-[#524E47]">
                    Client Questions
                  </div>
                  <div className="font-display text-2xl font-bold text-[#161614]">
                    {result.clientQuestions.length}
                  </div>
                </div>
              </div>
            </section>

            {/* SIDE-BY-SIDE TRACEABILITY + TABBED WORKSPACE */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Sticky Original Request Highlighter */}
              <div className="lg:col-span-4">
                <SourceHighlighter
                  originalInput={result.originalInput}
                  activeHighlight={activeHighlight}
                  confirmedCount={result.confirmedRequirements.length}
                  unclearCount={result.unclearRequirements.length}
                  vagueCount={result.vagueTerms.length}
                />
              </div>

              {/* Right Interactive Tabs */}
              <div className="lg:col-span-8 space-y-5">
                <div
                  role="tablist"
                  aria-label="Workspace result views"
                  className="flex flex-wrap gap-1.5 rounded-xl border border-[#E4DFD4] bg-white p-1.5"
                >
                  {tabs.map((tab) => {
                    const Icon = tab.icon;
                    const active = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        role="tab"
                        aria-selected={active}
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                        className={`relative flex-1 min-w-[130px] inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs sm:text-sm font-semibold transition-colors ${
                          active ? "text-[#161614]" : "text-[#524E47] hover:text-[#161614]"
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="workspace-tab-pill"
                            transition={{ type: "spring", stiffness: 380, damping: 30 }}
                            className="absolute inset-0 rounded-lg bg-[#FDE047] border border-[#161614]"
                          />
                        )}
                        <span className="relative z-10 inline-flex items-center gap-1.5">
                          <Icon className="w-4 h-4" />
                          <span>{tab.label}</span>
                          {typeof tab.badge === "number" && (
                            <span className="rounded-full bg-[#161614]/10 px-1.5 py-0.5 font-mono-label text-[10px]">
                              {tab.badge}
                            </span>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeTab}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2 }}
                  >
                    {activeTab === "review" && (
                      <RequirementsReviewPanel
                        confirmedRequirements={result.confirmedRequirements}
                        unclearRequirements={result.unclearRequirements}
                        missingInformation={result.missingInformation}
                        vagueTerms={result.vagueTerms}
                        activeHighlightId={activeHighlight?.id}
                        onSelectHighlight={setActiveHighlight}
                        onUpdateConfirmed={handleUpdateConfirmed}
                        onUpdateUnclear={handleUpdateUnclear}
                        onMoveConfirmedToUnclear={handleMoveConfirmedToUnclear}
                        onPromoteUnclearToConfirmed={handlePromoteUnclearToConfirmed}
                      />
                    )}

                    {activeTab === "brief" && (
                      <BriefEditorPanel
                        briefHtml={result.briefHtml}
                        onChangeBriefHtml={(html) =>
                          setResult((prev) => (prev ? { ...prev, briefHtml: html } : prev))
                        }
                        onRebuildBrief={handleRebuildBrief}
                        projectTitle={
                          PROJECT_TYPE_BADGES[result.detectedProjectType] ?? "project"
                        }
                      />
                    )}

                    {activeTab === "deliverables" && (
                      <DeliverablesPanel
                        deliverables={result.deliverables}
                        onToggleDeliverable={handleToggleDeliverable}
                        onAddDeliverable={handleAddDeliverable}
                        onRemoveDeliverable={handleRemoveDeliverable}
                      />
                    )}

                    {activeTab === "questions" && (
                      <ClientQuestionsPanel
                        questions={result.clientQuestions}
                        onUpdateQuestion={handleUpdateQuestion}
                        onRemoveQuestion={handleRemoveQuestion}
                      />
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </motion.div>
        )}
      </main>
    </div>
  );
}

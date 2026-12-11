"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  CheckCircle2,
  HelpCircle,
  AlertOctagon,
  AlertTriangle,
  Pencil,
  Check,
  X,
  ArrowLeftRight,
  ShieldCheck,
  ShieldAlert,
} from "lucide-react";
import {
  ConfirmedRequirement,
  MissingDecision,
  UnclearRequirement,
  VagueTermFlag,
  ValidationStatus,
} from "@/lib/types";
import { ActiveHighlight } from "./SourceHighlighter";

interface RequirementsReviewPanelProps {
  confirmedRequirements: ConfirmedRequirement[];
  unclearRequirements: UnclearRequirement[];
  missingInformation: MissingDecision[];
  vagueTerms: VagueTermFlag[];
  activeHighlightId?: string;
  onSelectHighlight: (hl: ActiveHighlight) => void;
  onUpdateConfirmed: (id: string, updates: Partial<ConfirmedRequirement>) => void;
  onUpdateUnclear: (id: string, updates: Partial<UnclearRequirement>) => void;
  onMoveConfirmedToUnclear: (id: string) => void;
  onPromoteUnclearToConfirmed: (id: string) => void;
}

function ValidationPill({ status }: { status: ValidationStatus }) {
  if (status === "verified_exact" || status === "verified_fuzzy") {
    return (
      <span className="inline-flex items-center gap-1 rounded bg-[#DCFCE7] border border-[#86EFAC] px-2 py-0.5 font-mono-label text-[10px] font-medium text-[#166534]">
        <ShieldCheck className="w-3 h-3" />
        {status === "verified_exact" ? "Quote verified" : "Fuzzy quote verified"}
      </span>
    );
  }
  if (status === "human_edited") {
    return (
      <span className="inline-flex items-center gap-1 rounded bg-[#EFEAE0] border border-[#CDC5B5] px-2 py-0.5 font-mono-label text-[10px] font-medium text-[#161614]">
        <Pencil className="w-3 h-3" />
        Human reviewed
      </span>
    );
  }
  const label =
    status === "negation_flagged"
      ? "Negation flagged"
      : status === "conditional_flagged"
      ? "Conditional flagged"
      : "Unverified quote";
  return (
    <span className="inline-flex items-center gap-1 rounded bg-[#FEE2E2] border border-[#FCA5A5] px-2 py-0.5 font-mono-label text-[10px] font-medium text-[#991B1B]">
      <ShieldAlert className="w-3 h-3" />
      {label}
    </span>
  );
}

export function RequirementsReviewPanel({
  confirmedRequirements,
  unclearRequirements,
  missingInformation,
  vagueTerms,
  activeHighlightId,
  onSelectHighlight,
  onUpdateConfirmed,
  onUpdateUnclear,
  onMoveConfirmedToUnclear,
  onPromoteUnclearToConfirmed,
}: RequirementsReviewPanelProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editSecondary, setEditSecondary] = useState("");

  const startEditConfirmed = (item: ConfirmedRequirement) => {
    setEditingId(item.id);
    setEditTitle(item.requirement);
    setEditSecondary(item.category);
  };

  const saveEditConfirmed = (id: string) => {
    if (!editTitle.trim()) return;
    onUpdateConfirmed(id, {
      requirement: editTitle.trim(),
      category: editSecondary.trim() || "Scope",
      approvalStatus: "edited",
      validationStatus: "human_edited",
    });
    setEditingId(null);
  };

  const startEditUnclear = (item: UnclearRequirement) => {
    setEditingId(item.id);
    setEditTitle(item.requirement);
    setEditSecondary(item.suggestedQuestion);
  };

  const saveEditUnclear = (id: string) => {
    if (!editTitle.trim()) return;
    onUpdateUnclear(id, {
      requirement: editTitle.trim(),
      suggestedQuestion: editSecondary.trim(),
      approvalStatus: "edited",
    });
    setEditingId(null);
  };

  return (
    <div className="space-y-8">
      {/* 1. CONFIRMED REQUIREMENTS */}
      <section aria-labelledby="confirmed-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-[#166534]" />
            <h2 id="confirmed-heading" className="font-display text-lg font-bold text-[#161614]">
              Confirmed Requirements ({confirmedRequirements.length})
            </h2>
          </div>
          <span className="font-mono-label text-[11px] text-[#524E47]">
            Explicitly stated · Quote-verified · Enters draft brief
          </span>
        </div>

        {confirmedRequirements.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[#CDC5B5] bg-[#FAF8F4] p-5 text-sm text-[#524E47]">
            No concrete requirements were verified in the client&apos;s request yet. Review the
            unclear items below or clarify missing decisions with the client.
          </div>
        ) : (
          <div className="space-y-2.5">
            {confirmedRequirements.map((item) => {
              const isSelected = activeHighlightId === item.id;
              const isEditing = editingId === item.id;

              return (
                <motion.div
                  layout
                  key={item.id}
                  onClick={() =>
                    !isEditing &&
                    onSelectHighlight({
                      id: item.id,
                      label: item.requirement,
                      quote: item.evidence,
                      kind: "confirmed",
                      range: item.matchRange,
                    })
                  }
                  className={`rounded-lg border p-4 transition-all cursor-pointer ${
                    isSelected
                      ? "border-[#161614] bg-[#DCFCE7]/35 shadow-[2px_2px_0px_#161614]"
                      : "border-[#E4DFD4] bg-white hover:border-[#CDC5B5]"
                  }`}
                >
                  {isEditing ? (
                    <div
                      className="space-y-2.5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        aria-label="Edit requirement description"
                        className="w-full rounded border border-[#161614] bg-white px-3 py-1.5 text-sm font-medium text-[#161614]"
                      />
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={editSecondary}
                          onChange={(e) => setEditSecondary(e.target.value)}
                          aria-label="Edit category"
                          placeholder="Category"
                          className="rounded border border-[#CDC5B5] bg-white px-2.5 py-1 text-xs text-[#161614]"
                        />
                        <button
                          type="button"
                          onClick={() => saveEditConfirmed(item.id)}
                          className="inline-flex items-center gap-1 rounded bg-[#161614] px-3 py-1 text-xs font-semibold text-white"
                        >
                          <Check className="w-3.5 h-3.5" /> Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="inline-flex items-center gap-1 rounded border border-[#CDC5B5] bg-white px-2.5 py-1 text-xs text-[#524E47]"
                        >
                          <X className="w-3.5 h-3.5" /> Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded bg-[#DCFCE7] border border-[#86EFAC] px-2 py-0.5 font-mono-label text-[10px] font-bold uppercase text-[#166534]">
                              CONFIRMED
                            </span>
                            <span className="rounded bg-[#FAF8F4] border border-[#E4DFD4] px-2 py-0.5 font-mono-label text-[10px] text-[#524E47]">
                              {item.category}
                            </span>
                            <ValidationPill status={item.validationStatus} />
                            <span
                              className={`rounded px-2 py-0.5 font-mono-label text-[10px] ${
                                item.approvalStatus === "approved"
                                  ? "bg-[#161614] text-[#FDE047]"
                                  : "bg-[#EFEAE0] text-[#524E47]"
                              }`}
                            >
                              {item.approvalStatus === "approved"
                                ? "Human approved"
                                : item.approvalStatus === "edited"
                                ? "Human edited"
                                : "Awaiting human approval"}
                            </span>
                          </div>
                          <p className="font-semibold text-sm sm:text-base text-[#161614] pt-0.5">
                            {item.requirement}
                          </p>
                        </div>

                        <div
                          className="flex items-center gap-1.5"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateConfirmed(item.id, {
                                approvalStatus:
                                  item.approvalStatus === "approved"
                                    ? "pending_review"
                                    : "approved",
                              })
                            }
                            title="Toggle human approval"
                            className={`rounded border px-2 py-1 text-[11px] font-medium transition-colors ${
                              item.approvalStatus === "approved"
                                ? "border-[#166534] bg-[#DCFCE7] text-[#166534]"
                                : "border-[#CDC5B5] bg-white text-[#524E47] hover:border-[#161614]"
                            }`}
                          >
                            {item.approvalStatus === "approved" ? "Approved" : "Approve"}
                          </button>
                          <button
                            type="button"
                            onClick={() => startEditConfirmed(item)}
                            aria-label={`Edit ${item.requirement}`}
                            className="rounded border border-[#CDC5B5] bg-white p-1.5 text-[#524E47] hover:border-[#161614] hover:text-[#161614]"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onMoveConfirmedToUnclear(item.id)}
                            title="Reclassify as Unclear"
                            className="rounded border border-[#CDC5B5] bg-white px-2 py-1 text-[11px] text-[#524E47] hover:border-[#92400E] hover:text-[#92400E]"
                          >
                            Mark Unclear
                          </button>
                        </div>
                      </div>

                      <div className="rounded bg-[#FAF8F4] border border-[#E4DFD4] px-3 py-1.5 text-xs text-[#524E47] font-mono-label">
                        Evidence: &ldquo;{item.evidence}&rdquo;
                      </div>
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>
        )}
      </section>

      {/* 2. UNCLEAR REQUIREMENTS */}
      <section aria-labelledby="unclear-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-[#92400E]" />
            <h2 id="unclear-heading" className="font-display text-lg font-bold text-[#161614]">
              Unclear Requirements ({unclearRequirements.length})
            </h2>
          </div>
          <span className="font-mono-label text-[11px] text-[#524E47]">
            Ambiguous or flagged by Safety Gate · Excluded from confirmed brief
          </span>
        </div>

        {unclearRequirements.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[#CDC5B5] bg-[#FAF8F4] p-4 text-sm text-[#524E47]">
            No ambiguous requirements flagged.
          </div>
        ) : (
          <div className="space-y-2.5">
            {unclearRequirements.map((item) => {
              const isSelected = activeHighlightId === item.id;
              const isEditing = editingId === item.id;

              return (
                <motion.div
                  layout
                  key={item.id}
                  onClick={() =>
                    !isEditing &&
                    onSelectHighlight({
                      id: item.id,
                      label: item.requirement,
                      quote: item.evidence,
                      kind: "unclear",
                      range: item.matchRange,
                    })
                  }
                  className={`rounded-lg border p-4 transition-all cursor-pointer ${
                    isSelected
                      ? "border-[#161614] bg-[#FEF3C7]/60 shadow-[2px_2px_0px_#161614]"
                      : "border-[#E4DFD4] bg-white hover:border-[#CDC5B5]"
                  }`}
                >
                  {isEditing ? (
                    <div className="space-y-2.5" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        aria-label="Edit unclear requirement"
                        className="w-full rounded border border-[#161614] bg-white px-3 py-1.5 text-sm font-medium text-[#161614]"
                      />
                      <input
                        type="text"
                        value={editSecondary}
                        onChange={(e) => setEditSecondary(e.target.value)}
                        aria-label="Edit suggested clarification question"
                        placeholder="Suggested question"
                        className="w-full rounded border border-[#CDC5B5] bg-white px-3 py-1.5 text-xs text-[#161614]"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => saveEditUnclear(item.id)}
                          className="inline-flex items-center gap-1 rounded bg-[#161614] px-3 py-1 text-xs font-semibold text-white"
                        >
                          <Check className="w-3.5 h-3.5" /> Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="inline-flex items-center gap-1 rounded border border-[#CDC5B5] bg-white px-2.5 py-1 text-xs text-[#524E47]"
                        >
                          <X className="w-3.5 h-3.5" /> Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded bg-[#FEF3C7] border border-[#FCD34D] px-2 py-0.5 font-mono-label text-[10px] font-bold uppercase text-[#92400E]">
                              UNCLEAR
                            </span>
                            <ValidationPill status={item.validationStatus} />
                          </div>
                          <p className="font-semibold text-sm sm:text-base text-[#161614] pt-0.5">
                            {item.requirement}
                          </p>
                        </div>

                        <div
                          className="flex items-center gap-1.5"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => startEditUnclear(item)}
                            aria-label={`Edit ${item.requirement}`}
                            className="rounded border border-[#CDC5B5] bg-white p-1.5 text-[#524E47] hover:border-[#161614] hover:text-[#161614]"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onPromoteUnclearToConfirmed(item.id)}
                            title="Promote to Confirmed after human verification"
                            className="inline-flex items-center gap-1 rounded border border-[#CDC5B5] bg-white px-2 py-1 text-[11px] text-[#524E47] hover:border-[#166534] hover:text-[#166534]"
                          >
                            <ArrowLeftRight className="w-3 h-3" />
                            Confirm
                          </button>
                        </div>
                      </div>

                      <div className="rounded bg-[#FAF8F4] border border-[#E4DFD4] px-3 py-1.5 text-xs text-[#524E47] font-mono-label">
                        Quote: &ldquo;{item.evidence}&rdquo;
                      </div>
                      <p className="text-xs text-[#524E47]">
                        <strong className="text-[#161614]">Why unclear:</strong> {item.reason}
                      </p>
                      <p className="text-xs text-[#92400E]">
                        <strong>Suggested clarification:</strong> {item.suggestedQuestion}
                      </p>
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>
        )}
      </section>

      {/* 3. MISSING INFORMATION */}
      <section aria-labelledby="missing-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertOctagon className="w-5 h-5 text-[#991B1B]" />
            <h2 id="missing-heading" className="font-display text-lg font-bold text-[#161614]">
              Missing Information ({missingInformation.length})
            </h2>
          </div>
          <span className="font-mono-label text-[11px] text-[#524E47]">
            Unstated scoping decisions · Marked &ldquo;To be confirmed.&rdquo; in brief
          </span>
        </div>

        {missingInformation.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[#86EFAC] bg-[#DCFCE7]/30 p-4 text-sm text-[#166534]">
            All core checklist decisions for this project type appear covered!
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {missingInformation.map((m) => {
              const prioCls =
                m.priority === "critical"
                  ? "bg-[#FEE2E2] text-[#991B1B] border-[#FCA5A5]"
                  : m.priority === "important"
                  ? "bg-[#FEF3C7] text-[#92400E] border-[#FCD34D]"
                  : "bg-[#EFEAE0] text-[#524E47] border-[#CDC5B5]";
              return (
                <div
                  key={m.id}
                  className="rounded-lg border border-[#E4DFD4] bg-white p-4 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded bg-[#FEE2E2] border border-[#FCA5A5] px-2 py-0.5 font-mono-label text-[10px] font-bold uppercase text-[#991B1B]">
                      MISSING
                    </span>
                    <span
                      className={`rounded border px-2 py-0.5 font-mono-label text-[10px] font-semibold uppercase ${prioCls}`}
                    >
                      {m.priority}
                    </span>
                  </div>
                  <div className="font-semibold text-sm text-[#161614]">{m.field}</div>
                  <p className="text-xs text-[#524E47] leading-relaxed">{m.reason}</p>
                  <div className="pt-1 border-t border-[#E4DFD4] text-xs text-[#161614]">
                    <span className="font-mono-label text-[10px] uppercase text-[#78716C] block">
                      Ask client:
                    </span>
                    {m.suggestedQuestion}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 4. VAGUE LANGUAGE PANEL */}
      <section aria-labelledby="vague-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-[#92400E]" />
            <h2 id="vague-heading" className="font-display text-lg font-bold text-[#161614]">
              Vague Language Detected ({vagueTerms.length})
            </h2>
          </div>
          <span className="font-mono-label text-[11px] text-[#524E47]">
            Context-aware scan (ignores concretely qualified phrases)
          </span>
        </div>

        {vagueTerms.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[#CDC5B5] bg-[#FAF8F4] p-4 text-sm text-[#524E47]">
            No unqualified vague terms detected in this request.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {vagueTerms.map((v) => {
              const isSelected = activeHighlightId === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() =>
                    onSelectHighlight({
                      id: v.id,
                      label: `Vague term: "${v.term}"`,
                      quote: v.term,
                      kind: "vague",
                      range: v.matchRange,
                    })
                  }
                  className={`text-left rounded-lg border p-4 space-y-1.5 transition-all ${
                    isSelected
                      ? "border-[#161614] bg-[#FEF9C3] shadow-[2px_2px_0px_#161614]"
                      : "border-[#E4DFD4] bg-white hover:border-[#CDC5B5]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="bg-[#FDE047] px-2 py-0.5 rounded font-mono-label text-xs font-bold text-[#161614]">
                      &ldquo;{v.term}&rdquo;
                    </span>
                    <span className="font-mono-label text-[10px] uppercase text-[#78716C]">
                      {v.category}
                    </span>
                  </div>
                  <p className="text-xs text-[#524E47]">{v.explanation}</p>
                  <p className="text-[11px] font-mono-label text-[#161614]">
                    Context: &ldquo;{v.evidence}&rdquo;
                  </p>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

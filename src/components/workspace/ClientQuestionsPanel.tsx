"use client";

import React, { useState } from "react";
import {
  MessageSquareMore,
  Copy,
  Pencil,
  Check,
  X,
  Trash2,
  CheckCircle2,
} from "lucide-react";
import { ClientQuestion, QuestionPriority } from "@/lib/types";
import { useToast } from "@/components/ToastProvider";

interface ClientQuestionsPanelProps {
  questions: ClientQuestion[];
  onUpdateQuestion: (id: string, updates: Partial<ClientQuestion>) => void;
  onRemoveQuestion: (id: string) => void;
}

const GROUPS: Array<{
  priority: QuestionPriority;
  title: string;
  subtitle: string;
  badgeCls: string;
}> = [
  {
    priority: "critical",
    title: "Critical — Blocks Accurate Scoping",
    subtitle: "Must be answered before quoting price or timeline.",
    badgeCls: "bg-[#FEE2E2] text-[#991B1B] border-[#FCA5A5]",
  },
  {
    priority: "important",
    title: "Important — Needed for Estimating Work",
    subtitle: "Clarifies workflows, assets, and technical boundaries.",
    badgeCls: "bg-[#FEF3C7] text-[#92400E] border-[#FCD34D]",
  },
  {
    priority: "optional",
    title: "Optional — Can Follow During Kickoff",
    subtitle: "Helpful polish or acceptance rules that can be confirmed next.",
    badgeCls: "bg-[#EFEAE0] text-[#524E47] border-[#CDC5B5]",
  },
];

export function ClientQuestionsPanel({
  questions,
  onUpdateQuestion,
  onRemoveQuestion,
}: ClientQuestionsPanelProps) {
  const { toast } = useToast();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [editReason, setEditReason] = useState("");

  const copySingle = async (q: ClientQuestion) => {
    try {
      await navigator.clipboard.writeText(q.question);
      toast("Question copied to clipboard.");
    } catch {
      toast("Clipboard unavailable.", "warning");
    }
  };

  const copyAllFormatted = async (format: "chat" | "markdown") => {
    const unanswered = questions.filter((q) => !q.answered);
    const list = unanswered.length > 0 ? unanswered : questions;

    const payload =
      format === "markdown"
        ? [
            "## Client Clarification Questions",
            ...list.map(
              (q, i) =>
                `${i + 1}. **[${q.priority.toUpperCase()}]** ${q.question}\n   - _Why it matters:_ ${q.reason}`
            ),
          ].join("\n")
        : [
            "Hi! Thanks for sending the project details. Before we share an accurate quote and timeline, could you confirm a few quick points?",
            "",
            ...list.map((q, i) => `${i + 1}. ${q.question}`),
          ].join("\n");

    try {
      await navigator.clipboard.writeText(payload);
      toast(
        format === "markdown"
          ? "All questions copied as Markdown."
          : "Client-ready question message copied!"
      );
    } catch {
      toast("Clipboard unavailable.", "warning");
    }
  };

  const startEdit = (q: ClientQuestion) => {
    setEditingId(q.id);
    setEditText(q.question);
    setEditReason(q.reason);
  };

  const saveEdit = (id: string) => {
    if (!editText.trim()) return;
    onUpdateQuestion(id, {
      question: editText.trim(),
      reason: editReason.trim(),
    });
    setEditingId(null);
    toast("Question updated.");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-[#161614] flex items-center gap-2">
            <MessageSquareMore className="w-5 h-5" />
            Prioritised Client Questions ({questions.length})
          </h2>
          <p className="text-xs text-[#524E47]">
            Deduplicated and ranked by how strongly each decision blocks accurate scoping.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={questions.length === 0}
            onClick={() => copyAllFormatted("chat")}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#161614] bg-[#FDE047] px-3.5 py-1.5 text-xs font-semibold text-[#161614] hover:bg-[#FEF08A] disabled:opacity-40"
          >
            <Copy className="w-3.5 h-3.5" />
            Copy Client Message
          </button>
          <button
            type="button"
            disabled={questions.length === 0}
            onClick={() => copyAllFormatted("markdown")}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#CDC5B5] bg-white px-3 py-1.5 text-xs font-medium text-[#161614] hover:border-[#161614] disabled:opacity-40"
          >
            <Copy className="w-3.5 h-3.5" />
            Copy Markdown
          </button>
        </div>
      </div>

      {questions.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#CDC5B5] bg-[#FAF8F4] p-5 text-sm text-[#524E47]">
          No open client questions remaining.
        </div>
      ) : (
        <div className="space-y-6">
          {GROUPS.map((group) => {
            const groupItems = questions.filter((q) => q.priority === group.priority);
            if (groupItems.length === 0) return null;

            return (
              <section key={group.priority} className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4DFD4] pb-1.5">
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded border px-2 py-0.5 font-mono-label text-[10px] font-bold uppercase ${group.badgeCls}`}
                    >
                      {group.priority}
                    </span>
                    <h3 className="font-display text-sm sm:text-base font-bold text-[#161614]">
                      {group.title}
                    </h3>
                  </div>
                  <span className="text-[11px] text-[#78716C]">{group.subtitle}</span>
                </div>

                <div className="space-y-2.5">
                  {groupItems.map((q) => {
                    const isEditing = editingId === q.id;
                    return (
                      <div
                        key={q.id}
                        className={`rounded-lg border p-4 transition-colors ${
                          q.answered
                            ? "border-[#86EFAC] bg-[#DCFCE7]/30"
                            : "border-[#E4DFD4] bg-white"
                        }`}
                      >
                        {isEditing ? (
                          <div className="space-y-2">
                            <input
                              type="text"
                              value={editText}
                              onChange={(e) => setEditText(e.target.value)}
                              aria-label="Edit client question"
                              className="w-full rounded border border-[#161614] bg-white px-3 py-1.5 text-sm font-medium text-[#161614]"
                            />
                            <input
                              type="text"
                              value={editReason}
                              onChange={(e) => setEditReason(e.target.value)}
                              aria-label="Edit reason why this question matters"
                              className="w-full rounded border border-[#CDC5B5] bg-white px-3 py-1.5 text-xs text-[#524E47]"
                            />
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => saveEdit(q.id)}
                                className="inline-flex items-center gap-1 rounded bg-[#161614] px-3 py-1 text-xs font-semibold text-white"
                              >
                                <Check className="w-3.5 h-3.5" /> Save
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingId(null)}
                                className="inline-flex items-center gap-1 rounded border border-[#CDC5B5] px-2.5 py-1 text-xs text-[#524E47]"
                              >
                                <X className="w-3.5 h-3.5" /> Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div className="space-y-1 flex-1">
                                <div className="flex items-center gap-2">
                                  <span className="font-mono-label text-[10px] uppercase text-[#78716C]">
                                    Topic: {q.relatedField}
                                  </span>
                                  {q.answered && (
                                    <span className="inline-flex items-center gap-1 rounded bg-[#DCFCE7] px-2 py-0.5 font-mono-label text-[10px] font-semibold text-[#166534]">
                                      <CheckCircle2 className="w-3 h-3" /> Answered
                                    </span>
                                  )}
                                </div>
                                <p
                                  className={`font-semibold text-sm sm:text-base ${
                                    q.answered
                                      ? "line-through text-[#524E47]"
                                      : "text-[#161614]"
                                  }`}
                                >
                                  {q.question}
                                </p>
                              </div>

                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    onUpdateQuestion(q.id, { answered: !q.answered })
                                  }
                                  className={`rounded border px-2.5 py-1 text-[11px] font-medium ${
                                    q.answered
                                      ? "border-[#166534] bg-[#DCFCE7] text-[#166534]"
                                      : "border-[#CDC5B5] bg-white text-[#524E47] hover:border-[#161614]"
                                  }`}
                                >
                                  {q.answered ? "Reopen" : "Mark Answered"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => copySingle(q)}
                                  aria-label={`Copy question: ${q.question}`}
                                  title="Copy question"
                                  className="rounded border border-[#CDC5B5] bg-white p-1.5 text-[#524E47] hover:border-[#161614] hover:text-[#161614]"
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => startEdit(q)}
                                  aria-label={`Edit question: ${q.question}`}
                                  className="rounded border border-[#CDC5B5] bg-white p-1.5 text-[#524E47] hover:border-[#161614] hover:text-[#161614]"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onRemoveQuestion(q.id)}
                                  aria-label={`Remove question: ${q.question}`}
                                  className="rounded border border-[#CDC5B5] bg-white p-1.5 text-[#78716C] hover:border-[#991B1B] hover:text-[#991B1B]"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            <p className="text-xs text-[#524E47]">
                              <strong className="text-[#161614]">Why it matters:</strong> {q.reason}
                            </p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}

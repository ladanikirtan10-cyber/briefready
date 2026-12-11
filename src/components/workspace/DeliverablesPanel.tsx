"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, Plus, Trash2, Copy, ListChecks, Pencil, X } from "lucide-react";
import { DeliverableItem } from "@/lib/types";
import { useToast } from "@/components/ToastProvider";

interface DeliverablesPanelProps {
  deliverables: DeliverableItem[];
  onToggleDeliverable: (id: string) => void;
  onAddDeliverable: (name: string, description: string, relatedRequirement: string) => void;
  onEditDeliverable?: (id: string, updates: Partial<DeliverableItem>) => void;
  onRemoveDeliverable: (id: string) => void;
}

export function DeliverablesPanel({
  deliverables,
  onToggleDeliverable,
  onAddDeliverable,
  onEditDeliverable,
  onRemoveDeliverable,
}: DeliverablesPanelProps) {
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [related, setRelated] = useState("Custom scope item");
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "completed">("all");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editDesc, setEditDesc] = useState("");

  const completedCount = deliverables.filter((d) => d.status === "completed").length;
  const pct = deliverables.length > 0 ? Math.round((completedCount / deliverables.length) * 100) : 0;

  const filteredDeliverables = deliverables.filter((d) =>
    statusFilter === "all" ? true : d.status === statusFilter
  );

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAddDeliverable(
      name.trim(),
      description.trim() || "Added manually to deliverables checklist",
      related.trim() || "Custom scope item"
    );
    setName("");
    setDescription("");
    toast("Added custom deliverable.");
  };

  const handleSaveEdit = (id: string) => {
    if (!editName.trim() || !onEditDeliverable) return;
    onEditDeliverable(id, {
      name: editName.trim(),
      description: editDesc.trim(),
    });
    setEditingId(null);
    toast("Deliverable updated.");
  };

  const handleCopyChecklist = async () => {
    const text = deliverables
      .map(
        (d) =>
          `[${d.status === "completed" ? "x" : " "}] ${d.name}${
            d.description ? ` — ${d.description}` : ""
          } (Requirement: ${d.relatedRequirement})`
      )
      .join("\n");
    try {
      await navigator.clipboard.writeText(text);
      toast("Deliverables checklist copied to clipboard.");
    } catch {
      toast("Unable to access clipboard.", "warning");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-[#161614] flex items-center gap-2">
            <ListChecks className="w-5 h-5" />
            Deliverables Checklist ({completedCount}/{deliverables.length})
          </h2>
          <p className="text-xs text-[#524E47]">
            Derived from confirmed project requirements. Filter, edit, or check off items.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Filter deliverables by status"
            className="inline-flex rounded-md border border-[#CDC5B5] bg-white p-0.5 text-xs"
          >
            {(["all", "pending", "completed"] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`rounded px-2.5 py-1 capitalize font-medium transition-colors ${
                  statusFilter === status
                    ? "bg-[#161614] text-[#FDE047]"
                    : "text-[#524E47] hover:text-[#161614]"
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleCopyChecklist}
            disabled={deliverables.length === 0}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#161614] bg-[#FDE047] px-3.5 py-1.5 text-xs font-semibold text-[#161614] hover:bg-[#FEF08A] disabled:opacity-40"
          >
            <Copy className="w-3.5 h-3.5" />
            Copy Checklist
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="rounded-lg border border-[#E4DFD4] bg-white p-3.5">
        <div className="flex items-center justify-between text-xs font-mono-label mb-1.5">
          <span className="text-[#524E47]">Checklist Completion</span>
          <span className="font-semibold text-[#161614]">{pct}%</span>
        </div>
        <div className="h-2 w-full rounded-full bg-[#EFEAE0] overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.35 }}
            className="h-full bg-[#166534] rounded-full"
          />
        </div>
      </div>

      {/* Checklist items */}
      <div className="space-y-2.5">
        <AnimatePresence initial={false}>
          {filteredDeliverables.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#CDC5B5] bg-[#FAF8F4] p-5 text-sm text-[#524E47]">
              {deliverables.length === 0
                ? "No concrete deliverables confirmed yet. Add deliverables manually below."
                : `No ${statusFilter} deliverables found.`}
            </div>
          ) : (
            filteredDeliverables.map((item) => {
              const done = item.status === "completed";
              const isEditing = editingId === item.id;

              return (
                <motion.div
                  layout
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, height: 0 }}
                  key={item.id}
                  className={`rounded-lg border p-4 transition-colors ${
                    done
                      ? "border-[#86EFAC] bg-[#DCFCE7]/30"
                      : "border-[#E4DFD4] bg-white"
                  }`}
                >
                  {isEditing ? (
                    <div className="space-y-2">
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        aria-label="Edit deliverable name"
                        className="w-full rounded border border-[#161614] bg-white px-3 py-1.5 text-sm font-medium text-[#161614]"
                      />
                      <input
                        type="text"
                        value={editDesc}
                        onChange={(e) => setEditDesc(e.target.value)}
                        aria-label="Edit deliverable description"
                        className="w-full rounded border border-[#CDC5B5] bg-white px-3 py-1.5 text-xs text-[#524E47]"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleSaveEdit(item.id)}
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
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={done}
                          aria-label={`Mark ${item.name} as ${done ? "pending" : "completed"}`}
                          onClick={() => onToggleDeliverable(item.id)}
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-all ${
                            done
                              ? "border-[#166534] bg-[#166534] text-white"
                              : "border-[#161614] bg-white hover:bg-[#FEF9C3]"
                          }`}
                        >
                          {done && (
                            <motion.span
                              initial={{ scale: 0.5 }}
                              animate={{ scale: 1 }}
                              transition={{ type: "spring", stiffness: 450, damping: 20 }}
                            >
                              <Check className="w-3.5 h-3.5" />
                            </motion.span>
                          )}
                        </button>

                        <div className="space-y-1">
                          <div
                            className={`font-semibold text-sm transition-all ${
                              done ? "line-through text-[#524E47]" : "text-[#161614]"
                            }`}
                          >
                            {item.name}
                          </div>
                          <p className="text-xs text-[#524E47]">{item.description}</p>
                          <div className="flex flex-wrap items-center gap-2 pt-0.5">
                            <span
                              className={`rounded px-2 py-0.5 font-mono-label text-[10px] uppercase font-semibold ${
                                done
                                  ? "bg-[#DCFCE7] text-[#166534]"
                                  : "bg-[#EFEAE0] text-[#524E47]"
                              }`}
                            >
                              {done ? "Completed" : "Pending"}
                            </span>
                            <span className="font-mono-label text-[11px] text-[#78716C]">
                              Related: {item.relatedRequirement}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        {onEditDeliverable && (
                          <button
                            type="button"
                            aria-label={`Edit ${item.name}`}
                            onClick={() => {
                              setEditingId(item.id);
                              setEditName(item.name);
                              setEditDesc(item.description);
                            }}
                            className="p-1.5 text-[#78716C] hover:text-[#161614] transition-colors"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          aria-label={`Remove ${item.name}`}
                          onClick={() => onRemoveDeliverable(item.id)}
                          className="p-1.5 text-[#78716C] hover:text-[#991B1B] transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </motion.div>
              );
            })
          )}
        </AnimatePresence>
      </div>

      {/* Add custom deliverable */}
      <form
        onSubmit={handleAdd}
        className="rounded-xl border border-[#E4DFD4] bg-[#FAF8F4] p-4 space-y-3"
      >
        <div className="font-mono-label text-xs font-semibold uppercase tracking-wider text-[#524E47]">
          Add Custom Deliverable
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Deliverable name (e.g., Menu PDF upload)"
            className="rounded-md border border-[#CDC5B5] bg-white px-3 py-2 text-xs text-[#161614] focus:border-[#161614] focus:outline-none"
          />
          <input
            type="text"
            value={related}
            onChange={(e) => setRelated(e.target.value)}
            placeholder="Related requirement"
            className="rounded-md border border-[#CDC5B5] bg-white px-3 py-2 text-xs text-[#161614] focus:border-[#161614] focus:outline-none"
          />
        </div>
        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short description (optional)"
            className="flex-1 rounded-md border border-[#CDC5B5] bg-white px-3 py-2 text-xs text-[#161614] focus:border-[#161614] focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[#161614] bg-[#161614] px-4 py-2 text-xs font-semibold text-white hover:bg-[#292824]"
          >
            <Plus className="w-3.5 h-3.5 text-[#FDE047]" />
            Add Deliverable
          </button>
        </div>
      </form>
    </div>
  );
}

"use client";

import React from "react";
import { motion } from "framer-motion";
import {
  Sparkles,
  Trash2,
  Shield,
  AlertCircle,
  Loader2,
  FileText,
} from "lucide-react";
import { EXAMPLE_REQUESTS } from "@/lib/examples";
import { ProjectTypeOption } from "@/lib/types";

interface RequestInputPanelProps {
  requestText: string;
  onChangeText: (value: string) => void;
  projectType: ProjectTypeOption;
  onChangeProjectType: (value: ProjectTypeOption) => void;
  maskPii: boolean;
  onChangeMaskPii: (value: boolean) => void;
  onAnalyze: () => void;
  onClear: () => void;
  isAnalyzing: boolean;
  validationError: string | null;
  hasResults: boolean;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
}

const PROJECT_TYPES: Array<{ value: ProjectTypeOption; label: string }> = [
  { value: "auto", label: "Auto-detect" },
  { value: "website", label: "Website" },
  { value: "ecommerce", label: "E-Commerce" },
  { value: "mobile_app", label: "Mobile App" },
  { value: "dashboard", label: "Dashboard" },
  { value: "general", label: "General" },
];

export function RequestInputPanel({
  requestText,
  onChangeText,
  projectType,
  onChangeProjectType,
  maskPii,
  onChangeMaskPii,
  onAnalyze,
  onClear,
  isAnalyzing,
  validationError,
  hasResults,
  isCollapsed,
  onToggleCollapse,
}: RequestInputPanelProps) {
  const charCount = requestText.length;
  const maxChars = 12000;
  const isOverLimit = charCount > maxChars;

  return (
    <section
      aria-label="Client request input"
      className="rounded-xl border border-[#161614] bg-white shadow-[4px_4px_0px_#161614] overflow-hidden"
    >
      <div className="border-b border-[#E4DFD4] bg-[#FAF8F4] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <FileText className="w-4 h-4 text-[#161614]" />
          <h1 className="font-display text-base sm:text-lg font-bold text-[#161614]">
            Client Request Input
          </h1>
          <span className="hidden sm:inline-block rounded bg-[#EFEAE0] px-2 py-0.5 font-mono-label text-[11px] text-[#524E47]">
            No login · Saved locally
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono-label text-[11px] uppercase tracking-wider text-[#78716C] mr-1">
            Load example:
          </span>
          {EXAMPLE_REQUESTS.map((ex) => (
            <button
              key={ex.id}
              type="button"
              disabled={isAnalyzing}
              onClick={() => {
                onChangeText(ex.text);
                onChangeProjectType(ex.projectType);
                if (isCollapsed) onToggleCollapse();
              }}
              className="rounded-md border border-[#CDC5B5] bg-white px-2.5 py-1 text-xs font-medium text-[#161614] hover:border-[#161614] hover:bg-[#FEF9C3] transition-colors disabled:opacity-50"
            >
              {ex.label}
            </button>
          ))}
          {hasResults && (
            <button
              type="button"
              onClick={onToggleCollapse}
              className="ml-1 rounded-md border border-[#CDC5B5] bg-[#EFEAE0] px-2.5 py-1 text-xs font-mono-label text-[#161614] hover:bg-[#E4DFD4]"
            >
              {isCollapsed ? "Expand Input" : "Collapse"}
            </button>
          )}
        </div>
      </div>

      {!isCollapsed && (
        <div className="p-5 space-y-4">
          <div>
            <label htmlFor="client-request-input" className="sr-only">
              Paste your client project request
            </label>
            <textarea
              id="client-request-input"
              rows={5}
              value={requestText}
              onChange={(e) => onChangeText(e.target.value)}
              disabled={isAnalyzing}
              placeholder="Paste a raw WhatsApp message, email, Slack thread, or meeting note from your client...&#10;Example: 'Hi, we need a modern website for our bakery quickly. It should show our menu and have a contact form. Budget around 15k.'"
              className="w-full rounded-lg border border-[#CDC5B5] bg-[#FAF8F4] px-4 py-3 text-sm sm:text-base text-[#161614] placeholder:text-[#78716C] focus:border-[#161614] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FDE047] transition-all resize-y"
            />
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 text-[#524E47]">
                <Shield className="w-3.5 h-3.5 text-[#166534] shrink-0" />
                <span>
                  Only the request text is sent to our server for AI analysis. Drafts stay in your
                  browser&apos;s localStorage.
                </span>
              </div>
              <span
                className={`font-mono-label ${
                  isOverLimit ? "text-[#991B1B] font-semibold" : "text-[#78716C]"
                }`}
              >
                {charCount.toLocaleString()} / {maxChars.toLocaleString()} chars
              </span>
            </div>
          </div>

          {validationError && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              role="alert"
              className="flex items-center gap-2 rounded-md border border-[#FCA5A5] bg-[#FEE2E2] px-3.5 py-2.5 text-xs font-medium text-[#991B1B]"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{validationError}</span>
            </motion.div>
          )}

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pt-1 border-t border-[#E4DFD4]">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <label
                  htmlFor="project-type-select"
                  className="font-mono-label text-xs text-[#524E47]"
                >
                  Project type:
                </label>
                <select
                  id="project-type-select"
                  value={projectType}
                  disabled={isAnalyzing}
                  onChange={(e) => onChangeProjectType(e.target.value as ProjectTypeOption)}
                  className="rounded-md border border-[#CDC5B5] bg-white px-2.5 py-1.5 text-xs font-medium text-[#161614] focus:border-[#161614] focus:outline-none"
                >
                  {PROJECT_TYPES.map((pt) => (
                    <option key={pt.value} value={pt.value}>
                      {pt.label}
                    </option>
                  ))}
                </select>
              </div>

              <label className="inline-flex items-center gap-2 text-xs text-[#524E47] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={maskPii}
                  disabled={isAnalyzing}
                  onChange={(e) => onChangeMaskPii(e.target.checked)}
                  className="rounded border-[#CDC5B5] text-[#161614] focus:ring-[#FDE047]"
                />
                <span>Mask emails &amp; phone numbers before AI call</span>
              </label>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClear}
                disabled={isAnalyzing || (!requestText && !hasResults)}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#CDC5B5] bg-white px-3.5 py-2 text-xs font-medium text-[#524E47] hover:border-[#161614] hover:text-[#161614] disabled:opacity-40 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear Input
              </button>
              <button
                type="button"
                onClick={onAnalyze}
                disabled={isAnalyzing || isOverLimit}
                className="inline-flex items-center gap-2 rounded-md border border-[#161614] bg-[#FDE047] px-5 py-2 text-sm font-bold text-[#161614] shadow-[2px_2px_0px_#161614] hover:-translate-y-0.5 hover:shadow-[3px_3px_0px_#161614] active:translate-y-0 disabled:opacity-50 transition-all"
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Analysing...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    Analyse Request
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

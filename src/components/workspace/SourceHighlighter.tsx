"use client";

import React, { useEffect, useRef } from "react";
import { TextRange } from "@/lib/types";
import { Quote, CheckCircle2, AlertTriangle, HelpCircle } from "lucide-react";

export interface ActiveHighlight {
  id: string;
  label: string;
  quote: string;
  kind: "confirmed" | "unclear" | "vague";
  range?: TextRange;
}

interface SourceHighlighterProps {
  originalInput: string;
  activeHighlight: ActiveHighlight | null;
  confirmedCount: number;
  unclearCount: number;
  vagueCount: number;
}

export function SourceHighlighter({
  originalInput,
  activeHighlight,
  confirmedCount,
  unclearCount,
  vagueCount,
}: SourceHighlighterProps) {
  const markRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (markRef.current) {
      markRef.current.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [activeHighlight?.id]);

  // Resolve slice bounds either via stored range or fallback substring lookup
  let start = -1;
  let end = -1;
  if (activeHighlight) {
    if (
      activeHighlight.range &&
      activeHighlight.range.start >= 0 &&
      activeHighlight.range.end <= originalInput.length &&
      activeHighlight.range.end > activeHighlight.range.start
    ) {
      start = activeHighlight.range.start;
      end = activeHighlight.range.end;
    } else if (activeHighlight.quote) {
      const idx = originalInput
        .toLowerCase()
        .indexOf(activeHighlight.quote.toLowerCase());
      if (idx !== -1) {
        start = idx;
        end = idx + activeHighlight.quote.length;
      }
    }
  }

  const markColor =
    activeHighlight?.kind === "confirmed"
      ? "bg-[#DCFCE7] text-[#166534] ring-2 ring-[#166534]/40"
      : "bg-[#FDE047] text-[#161614] ring-2 ring-[#161614]/40";

  return (
    <aside
      aria-label="Original client request evidence viewer"
      className="rounded-xl border border-[#E4DFD4] bg-white overflow-hidden lg:sticky lg:top-20"
    >
      <div className="border-b border-[#E4DFD4] bg-[#FAF8F4] px-4 py-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Quote className="w-4 h-4 text-[#161614]" />
          <span className="font-mono-label text-xs font-semibold uppercase tracking-wider text-[#161614]">
            Original Client Request
          </span>
        </div>
        <span className="font-mono-label text-[11px] text-[#78716C]">
          Click any item to trace
        </span>
      </div>

      <div className="p-4 sm:p-5 space-y-4">
        <div className="rounded-lg border border-[#E4DFD4] bg-[#FAF8F4] p-4 text-sm sm:text-[15px] leading-relaxed text-[#161614] whitespace-pre-wrap max-h-[340px] overflow-y-auto">
          {start !== -1 && end > start ? (
            <>
              <span>{originalInput.slice(0, start)}</span>
              <mark
                ref={markRef}
                className={`rounded-xs px-1 py-0.5 font-medium transition-all ${markColor}`}
              >
                {originalInput.slice(start, end)}
              </mark>
              <span>{originalInput.slice(end)}</span>
            </>
          ) : (
            <span>{originalInput}</span>
          )}
        </div>

        {activeHighlight ? (
          <div className="rounded-lg border border-[#E4DFD4] bg-white p-3 text-xs space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono-label uppercase text-[10px] font-semibold text-[#524E47]">
                Tracing Evidence ({activeHighlight.kind})
              </span>
              {start === -1 && (
                <span className="text-[#991B1B] font-mono-label text-[10px]">
                  Quote not matched verbatim
                </span>
              )}
            </div>
            <div className="font-semibold text-[#161614]">{activeHighlight.label}</div>
            {activeHighlight.quote && (
              <div className="font-mono-label text-[#524E47]">
                &ldquo;{activeHighlight.quote}&rdquo;
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-lg border border-dashed border-[#CDC5B5] p-3 text-xs text-[#78716C]">
            Select any confirmed requirement, unclear wording, or vague term on the right to
            highlight the exact client quotation here.
          </div>
        )}

        <div className="pt-2 border-t border-[#E4DFD4] grid grid-cols-3 gap-2 text-center text-[11px] font-mono-label">
          <div className="rounded bg-[#DCFCE7]/60 px-2 py-1.5 text-[#166534]">
            <CheckCircle2 className="w-3.5 h-3.5 mx-auto mb-0.5" />
            {confirmedCount} Confirmed
          </div>
          <div className="rounded bg-[#FEF3C7]/80 px-2 py-1.5 text-[#92400E]">
            <HelpCircle className="w-3.5 h-3.5 mx-auto mb-0.5" />
            {unclearCount} Unclear
          </div>
          <div className="rounded bg-[#EFEAE0] px-2 py-1.5 text-[#524E47]">
            <AlertTriangle className="w-3.5 h-3.5 mx-auto mb-0.5" />
            {vagueCount} Vague
          </div>
        </div>
      </div>
    </aside>
  );
}

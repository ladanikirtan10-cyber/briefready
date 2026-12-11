"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  GitMerge,
  Languages,
  History,
  Users,
  FileDown,
  LayoutTemplate,
  Scale,
  Clock,
  X,
  ArrowUpRight,
} from "lucide-react";

interface UpcomingFeature {
  id: string;
  title: string;
  summary: string;
  details: string;
  eta: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const UPCOMING_FEATURES: UpcomingFeature[] = [
  {
    id: "client-reply-intelligence",
    title: "Client Reply Intelligence",
    summary:
      "Merge client responses into an existing brief while preserving evidence and identifying changes.",
    details:
      "Paste follow-up WhatsApp or email replies from your client to automatically resolve open questions, promote clarified items to Confirmed with new evidence quotes, and highlight every scope delta.",
    eta: "In Development",
    icon: GitMerge,
  },
  {
    id: "hinglish-multilingual",
    title: "Hinglish and Multilingual Analysis",
    summary:
      "Understand mixed Hindi-English, informal chat messages and additional languages.",
    details:
      "Designed for real-world client chats where business owners switch between English, Hinglish, and regional phrasing—normalizing intent while keeping exact original message citations.",
    eta: "Planned",
    icon: Languages,
  },
  {
    id: "version-history",
    title: "Version History",
    summary: "Track brief revisions and compare changes over time.",
    details:
      "Inspect a chronological timeline of every scope edit, requirement reclassification, and client approval snapshot with side-by-side diffs.",
    eta: "Planned",
    icon: History,
  },
  {
    id: "team-collaboration",
    title: "Team Collaboration",
    summary: "Allow multiple team members to work on project briefs.",
    details:
      "Invite designers, engineers, and project managers to review unclear requirements, leave internal scoping notes, and assign deliverables.",
    eta: "Planned",
    icon: Users,
  },
  {
    id: "advanced-export",
    title: "Advanced Export",
    summary: "Export professional project briefs in PDF and DOCX formats.",
    details:
      "Generate branded client-ready PDF proposals and editable Microsoft Word (.docx) documents alongside existing Markdown and HTML exports.",
    eta: "In Development",
    icon: FileDown,
  },
  {
    id: "project-templates",
    title: "Project Templates",
    summary:
      "Start with reusable templates for websites, mobile apps, e-commerce and dashboards.",
    details:
      "Pre-load agency-tested scoping structures, milestone schedules, and acceptance criteria tailored to each software delivery category.",
    eta: "Planned",
    icon: LayoutTemplate,
  },
  {
    id: "smart-scope-comparison",
    title: "Smart Scope Comparison",
    summary: "Compare original requirements against proposed deliverables.",
    details:
      "Run an automated gap audit verifying that every confirmed client request maps cleanly to a concrete deliverable and nothing extra crept into the build.",
    eta: "Planned",
    icon: Scale,
  },
];

export function ComingSoonSection({ compact = false }: { compact?: boolean }) {
  const [selected, setSelected] = useState<UpcomingFeature | null>(null);

  return (
    <section
      id="coming-soon"
      aria-labelledby="coming-soon-heading"
      className={compact ? "space-y-4" : "py-16 sm:py-20 border-b border-[#E4DFD4] bg-white/70"}
    >
      <div className={compact ? "" : "mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"}>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#CDC5B5] bg-[#FAF8F4] px-3 py-1 font-mono-label text-[11px] uppercase tracking-wider text-[#524E47]">
              <Clock className="w-3.5 h-3.5 text-[#92400E]" />
              Product Roadmap · Coming Soon
            </div>
            <h2
              id="coming-soon-heading"
              className="mt-3 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#161614]"
            >
              Upcoming BriefReady capabilities
            </h2>
            <p className="mt-1.5 text-sm text-[#524E47]">
              These capabilities are on our active product roadmap and are not yet enabled in the
              live workspace. Click any card to inspect the planned workflow.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {UPCOMING_FEATURES.map((feat, idx) => {
            const Icon = feat.icon;
            return (
              <motion.button
                key={feat.id}
                type="button"
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.25, delay: idx * 0.04 }}
                onClick={() => setSelected(feat)}
                className="text-left rounded-xl border border-dashed border-[#CDC5B5] bg-[#FAF8F4]/70 p-5 hover:border-[#161614] hover:bg-white transition-all group flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E4DFD4] bg-white text-[#161614]">
                      <Icon className="w-4 h-4" />
                    </span>
                    <span className="rounded-full border border-[#FCD34D] bg-[#FEF3C7] px-2.5 py-0.5 font-mono-label text-[10px] font-semibold uppercase text-[#92400E]">
                      Coming Soon
                    </span>
                  </div>
                  <h3 className="mt-3.5 font-display text-base font-bold text-[#161614]">
                    {feat.title}
                  </h3>
                  <p className="mt-1.5 text-xs sm:text-sm text-[#524E47] leading-relaxed">
                    {feat.summary}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[#E4DFD4] text-[11px] font-mono-label text-[#78716C] group-hover:text-[#161614]">
                  <span>{feat.eta}</span>
                  <span className="inline-flex items-center gap-1">
                    Preview spec <ArrowUpRight className="w-3 h-3" />
                  </span>
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>

      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelected(null)}
            className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-labelledby="upcoming-modal-title"
              className="w-full max-w-md rounded-xl border border-[#161614] bg-white p-6 shadow-[6px_6px_0px_#161614] space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <span className="inline-block rounded bg-[#FEF3C7] border border-[#FCD34D] px-2 py-0.5 font-mono-label text-[10px] font-semibold uppercase text-[#92400E]">
                    Coming Soon · {selected.eta}
                  </span>
                  <h3
                    id="upcoming-modal-title"
                    className="font-display text-xl font-bold text-[#161614]"
                  >
                    {selected.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  aria-label="Close modal"
                  className="rounded-md border border-[#E4DFD4] p-1.5 text-[#524E47] hover:border-[#161614] hover:text-[#161614]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-sm text-[#161614] font-medium">{selected.summary}</p>
              <p className="text-xs sm:text-sm text-[#524E47] leading-relaxed">
                {selected.details}
              </p>
              <div className="rounded-lg border border-[#E4DFD4] bg-[#FAF8F4] px-3.5 py-2.5 text-xs text-[#524E47]">
                This capability is marked as upcoming and is intentionally disabled until release.
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

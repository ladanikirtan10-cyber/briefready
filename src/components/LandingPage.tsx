"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  HelpCircle,
  ShieldCheck,
  Sparkles,
  FileText,
  ListChecks,
  MessageSquareQuote,
  SearchCheck,
  Clock,
  Layers,
  AlertTriangle,
  Eye,
} from "lucide-react";
import { Navbar } from "./Navbar";

const HERO_TRANSFORM_STAGES = [
  {
    id: "raw",
    label: "01 · Raw WhatsApp Message",
    badge: "VAGUE INPUT",
  },
  {
    id: "review",
    label: "02 · Safety Gate & Classification",
    badge: "QUOTES VERIFIED",
  },
  {
    id: "brief",
    label: "03 · Honest Draft Brief + Questions",
    badge: "READY TO SEND",
  },
];

interface PreviewSample {
  id: string;
  label: string;
  channel: string;
  projectType: string;
  message: string;
  points: Array<{
    id: string;
    status: "confirmed" | "unclear" | "missing";
    title: string;
    quote: string;
    detail: string;
  }>;
  topQuestions: string[];
}

const INTERACTIVE_PREVIEWS: PreviewSample[] = [
  {
    id: "bakery",
    label: "Bakery Website",
    channel: "WhatsApp",
    projectType: "Website",
    message:
      "Hi, we need a modern website for our bakery quickly. It should show our menu and have a contact form. We'll send photos. Budget around 15k.",
    points: [
      {
        id: "p1",
        status: "confirmed",
        title: "Bakery business website",
        quote: "website for our bakery",
        detail: "Verified exact quote in message.",
      },
      {
        id: "p2",
        status: "confirmed",
        title: "Menu showcase section",
        quote: "show our menu",
        detail: "Verified exact quote in message.",
      },
      {
        id: "p3",
        status: "confirmed",
        title: "Contact form",
        quote: "have a contact form",
        detail: "Verified exact quote in message.",
      },
      {
        id: "p4",
        status: "confirmed",
        title: "Client supplies photos",
        quote: "We'll send photos",
        detail: "Verified asset responsibility.",
      },
      {
        id: "p5",
        status: "unclear",
        title: "Visual style ('modern')",
        quote: "modern",
        detail: "No design reference or brand palette given.",
      },
      {
        id: "p6",
        status: "unclear",
        title: "Deadline ('quickly')",
        quote: "quickly",
        detail: "No target launch date or milestone specified.",
      },
      {
        id: "p7",
        status: "unclear",
        title: "Budget ('around 15k')",
        quote: "around 15k",
        detail: "Missing currency and whether ceiling is fixed.",
      },
      {
        id: "p8",
        status: "missing",
        title: "Sitemap, text copy owner, hosting & revisions",
        quote: "",
        detail: "Not mentioned in client request — flagged by Website checklist.",
      },
    ],
    topQuestions: [
      "What exact calendar date must the website be live?",
      "Which specific pages do you need (e.g., Home, Menu, About, Contact)?",
      "Which currency applies to 'around 15k', and is it a firm cap?",
      "Who will write the page text and menu descriptions?",
    ],
  },
  {
    id: "ecommerce",
    label: "Skincare E-Commerce",
    channel: "Email",
    projectType: "E-Commerce",
    message:
      "Looking to create an attractive e-commerce website for our handmade skincare brand. Customers should browse products by skin type, add to cart, and pay online. Launch before March 20, 2027. Around 35 SKUs with variants.",
    points: [
      {
        id: "e1",
        status: "confirmed",
        title: "Skincare e-commerce store",
        quote: "e-commerce website for our handmade skincare brand",
        detail: "Verified exact quote.",
      },
      {
        id: "e2",
        status: "confirmed",
        title: "Filter by skin type + cart + online pay",
        quote: "browse products by skin type, add to cart, and pay online",
        detail: "Verified exact quote.",
      },
      {
        id: "e3",
        status: "confirmed",
        title: "Target launch: March 20, 2027",
        quote: "March 20, 2027",
        detail: "Parsed concrete date via chrono-node.",
      },
      {
        id: "e4",
        status: "unclear",
        title: "Visual direction ('attractive')",
        quote: "attractive",
        detail: "Subjective adjective — requires brand references.",
      },
      {
        id: "e5",
        status: "unclear",
        title: "Catalog count ('Around 35 SKUs')",
        quote: "Around 35 SKUs",
        detail: "Variant matrix and CSV readiness unconfirmed.",
      },
      {
        id: "e6",
        status: "missing",
        title: "Payment gateway, shipping rates, inventory & budget",
        quote: "",
        detail: "Required by E-Commerce scoping checklist before quoting.",
      },
    ],
    topQuestions: [
      "Which payment gateways must checkout support (Stripe, Razorpay, UPI, COD)?",
      "Where will you ship and how should shipping rates and taxes be calculated?",
      "What is your approved budget range for the initial store launch?",
    ],
  },
  {
    id: "mobile",
    label: "Fitness Coaching App",
    channel: "Slack / Chat",
    projectType: "Mobile App",
    message:
      "I need an app for my fitness coaching business. Clients log workouts, track daily steps, and message me directly. Needs iOS and Android with push notifications. Clean, simple UI ASAP. Do not include video calling in v1.",
    points: [
      {
        id: "m1",
        status: "confirmed",
        title: "Workout & daily step tracking",
        quote: "log workouts, track daily steps",
        detail: "Verified exact quote.",
      },
      {
        id: "m2",
        status: "confirmed",
        title: "Direct client-coach messaging",
        quote: "message me directly",
        detail: "Verified exact quote.",
      },
      {
        id: "m3",
        status: "confirmed",
        title: "iOS & Android + push notifications",
        quote: "iOS and Android with push notifications",
        detail: "Verified cross-platform scope.",
      },
      {
        id: "m4",
        status: "confirmed",
        title: "Exclusion: No video calling in v1",
        quote: "Do not include video calling in v1",
        detail: "Negation preserved accurately as explicit exclusion.",
      },
      {
        id: "m5",
        status: "unclear",
        title: "Timeline ('ASAP') & UI ('Clean, simple')",
        quote: "ASAP",
        detail: "Urgency and aesthetic without date or design references.",
      },
      {
        id: "m6",
        status: "missing",
        title: "Login method, backend API ownership, store accounts & budget",
        quote: "",
        detail: "Required by Mobile Application checklist.",
      },
    ],
    topQuestions: [
      "How should users sign in (email, phone OTP, Google/Apple)?",
      "Do you have an existing backend API, or should it be built from scratch?",
      "What is your target launch date and approved budget range?",
    ],
  },
];

function highlightMessageQuote(message: string, quote: string) {
  if (!quote) return <span>{message}</span>;
  const idx = message.toLowerCase().indexOf(quote.toLowerCase());
  if (idx === -1) return <span>{message}</span>;
  const before = message.slice(0, idx);
  const match = message.slice(idx, idx + quote.length);
  const after = message.slice(idx + quote.length);
  return (
    <span>
      {before}
      <mark className="bg-[#FDE047] text-[#161614] px-1 py-0.5 rounded-xs font-medium underline decoration-[#161614]/40 decoration-2 underline-offset-2">
        {match}
      </mark>
      {after}
    </span>
  );
}

const PROBLEMS = [
  {
    num: "01",
    title: "Misunderstood expectations",
    desc: "Clients say 'modern' or 'simple' picturing one product while developers build another.",
  },
  {
    num: "02",
    title: "Silent scope creep",
    desc: "Unstated pages, payment gateways, and admin panels sneak into fixed-price builds mid-sprint.",
  },
  {
    num: "03",
    title: "Incorrect estimates",
    desc: "Quoting price and timeline before clarifying assets, hosting, and revisions guarantees margin loss.",
  },
  {
    num: "04",
    title: "Repeated clarification",
    desc: "Disorganized WhatsApp back-and-forth wastes days before a single line of code is written.",
  },
  {
    num: "05",
    title: "Wasted development time",
    desc: "Rebuilding unapproved screens burns unpaid hours and triggers client payment disputes.",
  },
];

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Paste the client request",
    desc: "Drop raw WhatsApp, email, or chat text into the workspace — no login or setup needed.",
    icon: MessageSquareQuote,
  },
  {
    step: "02",
    title: "Analyse & verify quotes",
    desc: "AI extracts requirements while our Safety Gate verifies every quote against the source text.",
    icon: ShieldCheck,
  },
  {
    step: "03",
    title: "Identify gaps & rank questions",
    desc: "Project-type checklists and 60+ vague-term rules surface missing decisions and 5–7 key questions.",
    icon: SearchCheck,
  },
  {
    step: "04",
    title: "Edit & export honest brief",
    desc: "Tiptap rich-text brief built strictly from confirmed points — unstated items read 'To be confirmed.'",
    icon: FileText,
  },
];

const FEATURES = [
  {
    title: "Evidence-backed extraction",
    desc: "Every confirmed point links back to an exact client quotation, checked with Fuse.js and negation detection.",
    icon: ShieldCheck,
  },
  {
    title: "Confirmed / Unclear / Missing",
    desc: "Three crystal-clear buckets separate verified scope from vague wording and unstated project decisions.",
    icon: Layers,
  },
  {
    title: "Vague-term detection",
    desc: "60+ contextual rules flag terms like 'modern', 'quickly', 'ASAP', or 'everything' without false-flagging concrete specs.",
    icon: AlertTriangle,
  },
  {
    title: "Project-specific checklists",
    desc: "Tailored checklists for websites, e-commerce, mobile apps, dashboards, and general software builds.",
    icon: ListChecks,
  },
  {
    title: "Prioritised client questions",
    desc: "Critical, Important, and Optional questions deduplicated and capped to what actually blocks scoping.",
    icon: HelpCircle,
  },
  {
    title: "Editable brief generation",
    desc: "Rich-text Tiptap editor with auto-save to localStorage, one-click copy, and Markdown/HTML/JSON export.",
    icon: FileText,
  },
];

export function LandingPage() {
  const [heroStage, setHeroStage] = useState(0);
  const [activePreviewId, setActivePreviewId] = useState("bakery");
  const [selectedPointId, setSelectedPointId] = useState("p2");

  useEffect(() => {
    const timer = setInterval(() => {
      setHeroStage((prev) => (prev + 1) % HERO_TRANSFORM_STAGES.length);
    }, 3800);
    return () => clearInterval(timer);
  }, []);

  const activePreview =
    INTERACTIVE_PREVIEWS.find((p) => p.id === activePreviewId) ?? INTERACTIVE_PREVIEWS[0];
  const selectedPoint =
    activePreview.points.find((pt) => pt.id === selectedPointId) ?? activePreview.points[0];

  const handleSelectPreview = (sample: PreviewSample) => {
    setActivePreviewId(sample.id);
    setSelectedPointId(sample.points[0]?.id ?? "");
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <main className="flex-1">
        {/* HERO SECTION */}
        <section className="relative overflow-hidden border-b border-[#E4DFD4] pt-12 pb-16 sm:pt-16 sm:pb-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              {/* Left Copy */}
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45 }}
                className="lg:col-span-6 space-y-6"
              >
                <div className="inline-flex items-center gap-2 rounded-full border border-[#CDC5B5] bg-white px-3.5 py-1.5 text-xs font-mono-label uppercase tracking-wider text-[#524E47]">
                  <span className="h-2 w-2 rounded-full bg-[#166534] animate-pulse" />
                  Team IDEONIX · No Login Required
                </div>

                <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.4rem] font-bold tracking-tight leading-[1.08] text-[#161614]">
                  Great projects start with{" "}
                  <span className="relative inline-block">
                    <span className="relative z-10">clear requirements.</span>
                    <motion.span
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: 0.55, delay: 0.25 }}
                      style={{ originX: 0 }}
                      className="absolute left-0 bottom-1 h-3.5 w-full bg-[#FDE047] -z-0"
                    />
                  </span>
                </h1>

                <p className="text-base sm:text-lg text-[#524E47] leading-relaxed max-w-xl">
                  Turn vague client messages into structured project briefs. Know what&apos;s
                  confirmed, what&apos;s missing and what you need to ask before work begins.
                </p>

                <div className="flex flex-wrap items-center gap-3.5 pt-1">
                  <Link
                    href="/workspace"
                    className="inline-flex items-center gap-2 rounded-md border border-[#161614] bg-[#FDE047] px-6 py-3 text-sm sm:text-base font-semibold text-[#161614] shadow-[3px_3px_0px_#161614] hover:-translate-y-0.5 hover:shadow-[4px_4px_0px_#161614] active:translate-y-0 transition-all"
                  >
                    Analyse a Request
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <a
                    href="#how-it-works"
                    className="inline-flex items-center gap-2 rounded-md border border-[#CDC5B5] bg-white px-5 py-3 text-sm sm:text-base font-medium text-[#161614] hover:border-[#161614] transition-colors"
                  >
                    Explore How It Works
                  </a>
                </div>

                {/* Editorial Trust Signals */}
                <div className="pt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-mono-label text-[#524E47]">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#166534]" />
                    Exact-quote verification
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#166534]" />
                    Never invents unstated scope
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#92400E]" />
                    Brief ready in seconds
                  </span>
                </div>
              </motion.div>

              {/* Right Animated Transformation Visual */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.12 }}
                className="lg:col-span-6 relative"
              >
                {/* Floating Editorial Tag */}
                <motion.div
                  animate={{ y: [0, -5, 0] }}
                  transition={{ duration: 4.2, repeat: Infinity, ease: "easeInOut" }}
                  className="hidden sm:flex absolute -top-4 -right-2 z-20 items-center gap-1.5 rounded-md border border-[#161614] bg-[#DCFCE7] px-2.5 py-1 text-[11px] font-mono-label font-semibold text-[#166534] shadow-[2px_2px_0px_#161614]"
                >
                  <CheckCircle2 className="w-3 h-3" />
                  100% QUOTE VERIFIED
                </motion.div>

                <div className="rounded-xl border border-[#161614] bg-white shadow-[6px_6px_0px_#161614] overflow-hidden">
                  {/* Card Header with interactive stage switcher */}
                  <div className="border-b border-[#E4DFD4] bg-[#FAF8F4] px-4 py-3 flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-label text-[11px] uppercase tracking-wider text-[#524E47]">
                        Live Transformation
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {HERO_TRANSFORM_STAGES.map((st, idx) => (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => setHeroStage(idx)}
                          className={`px-2.5 py-1 rounded text-[11px] font-mono-label transition-colors ${
                            heroStage === idx
                              ? "bg-[#161614] text-[#FDE047] font-semibold"
                              : "bg-[#EFEAE0] text-[#524E47] hover:bg-[#E4DFD4]"
                          }`}
                        >
                          {idx + 1}. {st.id.toUpperCase()}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="p-5 sm:p-6 min-h-[320px] flex flex-col justify-between">
                    <AnimatePresence mode="wait">
                      {heroStage === 0 && (
                        <motion.div
                          key="stage-raw"
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -8 }}
                          transition={{ duration: 0.25 }}
                          className="space-y-4"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono-label text-[11px] uppercase tracking-wider text-[#78716C]">
                              CLIENT MESSAGE · WHATSAPP
                            </span>
                            <span className="rounded bg-[#FEF3C7] border border-[#FCD34D] px-2 py-0.5 text-[11px] font-mono-label text-[#92400E]">
                              3 VAGUE PHRASES DETECTED
                            </span>
                          </div>
                          <blockquote className="rounded-lg border border-[#E4DFD4] bg-[#FAF8F4] p-4 text-base sm:text-lg leading-relaxed text-[#161614]">
                            &ldquo;Hi, we need a{" "}
                            <span className="bg-[#FDE047] px-1 rounded-xs">modern</span> website for
                            our bakery{" "}
                            <span className="bg-[#FDE047] px-1 rounded-xs">quickly</span>. It should{" "}
                            <span className="bg-[#DCFCE7] px-1 rounded-xs">show our menu</span> and{" "}
                            <span className="bg-[#DCFCE7] px-1 rounded-xs">
                              have a contact form
                            </span>
                            . We&apos;ll send photos. Budget{" "}
                            <span className="bg-[#FDE047] px-1 rounded-xs">around 15k</span>.&rdquo;
                          </blockquote>
                          <div className="flex items-center justify-between text-xs text-[#524E47] pt-2 border-t border-[#E4DFD4]">
                            <span>Raw request has hidden risks before quoting.</span>
                            <span className="font-mono-label text-[#161614] font-medium">
                              Passing to Safety Gate →
                            </span>
                          </div>
                        </motion.div>
                      )}

                      {heroStage === 1 && (
                        <motion.div
                          key="stage-review"
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -8 }}
                          transition={{ duration: 0.25 }}
                          className="space-y-2.5"
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-mono-label text-[11px] uppercase tracking-wider text-[#78716C]">
                              BRIEFREADY SAFETY GATE · QUOTE VERIFIED
                            </span>
                            <span className="rounded bg-[#DCFCE7] border border-[#86EFAC] px-2 py-0.5 text-[11px] font-mono-label text-[#166534]">
                              4 CONFIRMED · 3 UNCLEAR · 4 MISSING
                            </span>
                          </div>
                          {[
                            {
                              badge: "CONFIRMED",
                              cls: "bg-[#DCFCE7] text-[#166534] border-[#86EFAC]",
                              label: "Menu section & contact form",
                              quote: '“show our menu” · “have a contact form”',
                            },
                            {
                              badge: "CONFIRMED",
                              cls: "bg-[#DCFCE7] text-[#166534] border-[#86EFAC]",
                              label: "Client supplies photos",
                              quote: '“We’ll send photos”',
                            },
                            {
                              badge: "UNCLEAR",
                              cls: "bg-[#FEF3C7] text-[#92400E] border-[#FCD34D]",
                              label: "Visual style & deadline",
                              quote: '“modern” (no ref) · “quickly” (no date)',
                            },
                            {
                              badge: "MISSING",
                              cls: "bg-[#FEE2E2] text-[#991B1B] border-[#FCA5A5]",
                              label: "Pages, copy owner, hosting, revisions",
                              quote: "Not stated — surfaced by Website checklist",
                            },
                          ].map((row) => (
                            <div
                              key={row.label}
                              className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-md border border-[#E4DFD4] bg-[#FAF8F4] px-3 py-2 text-xs"
                            >
                              <div className="flex items-center gap-2.5">
                                <span
                                  className={`px-2 py-0.5 rounded border font-mono-label text-[10px] font-semibold ${row.cls}`}
                                >
                                  {row.badge}
                                </span>
                                <span className="font-medium text-[#161614]">{row.label}</span>
                              </div>
                              <span className="text-[#524E47] font-mono-label text-[11px] truncate max-w-[230px]">
                                {row.quote}
                              </span>
                            </div>
                          ))}
                        </motion.div>
                      )}

                      {heroStage === 2 && (
                        <motion.div
                          key="stage-brief"
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -8 }}
                          transition={{ duration: 0.25 }}
                          className="space-y-3.5"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono-label text-[11px] uppercase tracking-wider text-[#78716C]">
                              OUTPUT · EDITABLE DRAFT BRIEF
                            </span>
                            <span className="rounded bg-[#FEF3C7] border border-[#FCD34D] px-2 py-0.5 text-[11px] font-mono-label text-[#92400E]">
                              UNSTATED = TO BE CONFIRMED
                            </span>
                          </div>
                          <div className="rounded-lg border border-[#E4DFD4] bg-[#FAF8F4] p-3.5 space-y-2 text-xs">
                            <div className="font-display text-base font-bold text-[#161614]">
                              Bakery Website — Draft Brief
                            </div>
                            <p className="text-[#524E47]">
                              <strong className="text-[#161614]">Confirmed Deliverables:</strong>{" "}
                              Menu showcase section, Contact form
                            </p>
                            <p className="text-[#524E47]">
                              <strong className="text-[#161614]">Timeline &amp; Budget:</strong>{" "}
                              <span className="bg-[#FEF3C7] px-1.5 py-0.5 rounded text-[#92400E] font-medium">
                                To be confirmed.
                              </span>
                            </p>
                          </div>
                          <div className="space-y-1.5">
                            <div className="font-mono-label text-[11px] uppercase tracking-wider text-[#524E47]">
                              TOP CLIENT QUESTIONS READY TO COPY
                            </div>
                            <ol className="text-xs text-[#161614] space-y-1 list-decimal list-inside">
                              <li>What exact date must the bakery site go live?</li>
                              <li>Which pages do you want (e.g., Home, Menu, About, Contact)?</li>
                              <li>Which currency applies to &ldquo;15k&rdquo; and who writes text copy?</li>
                            </ol>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Progress bar across stages */}
                    <div className="mt-5 pt-3 border-t border-[#E4DFD4] flex items-center justify-between text-[11px] font-mono-label text-[#78716C]">
                      <span>{HERO_TRANSFORM_STAGES[heroStage].label}</span>
                      <span className="text-[#161614] font-semibold">
                        {HERO_TRANSFORM_STAGES[heroStage].badge}
                      </span>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* PROBLEM SECTION */}
        <section id="product" className="py-16 sm:py-20 border-b border-[#E4DFD4] bg-white/70">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.4 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start"
            >
              <div className="lg:col-span-5 space-y-4">
                <div className="font-mono-label text-xs uppercase tracking-widest text-[#92400E]">
                  Why Vague Requests Cost You
                </div>
                <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#161614]">
                  A vague request turns into a{" "}
                  <span className="bg-[#FEE2E2] px-1.5 py-0.5 rounded-xs text-[#991B1B]">
                    silent guess.
                  </span>
                </h2>
                <p className="text-[#524E47] leading-relaxed">
                  Freelancers and small teams receive requests like &ldquo;Make a simple dashboard
                  for managing everything&rdquo; on WhatsApp or email. Starting before separating
                  facts from assumptions causes real business damage.
                </p>

                <div className="grid grid-cols-2 gap-4 pt-3">
                  <div className="rounded-lg border border-[#E4DFD4] bg-[#F7F5F0] p-4">
                    <div className="font-display text-3xl font-bold text-[#161614]">47%</div>
                    <p className="mt-1 text-xs text-[#524E47]">
                      of unsuccessful projects miss goals due to inaccurate requirements (PMI).
                    </p>
                  </div>
                  <div className="rounded-lg border border-[#E4DFD4] bg-[#F7F5F0] p-4">
                    <div className="font-display text-3xl font-bold text-[#161614]">100%</div>
                    <p className="mt-1 text-xs text-[#524E47]">
                      of BriefReady confirmed points trace back to an exact client quote.
                    </p>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {PROBLEMS.map((item, idx) => (
                  <motion.div
                    key={item.num}
                    initial={{ opacity: 0, y: 12 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.3, delay: idx * 0.06 }}
                    className={`rounded-lg border border-[#E4DFD4] bg-[#FAF8F4] p-5 hover:border-[#161614] transition-colors ${
                      idx === PROBLEMS.length - 1 ? "sm:col-span-2" : ""
                    }`}
                  >
                    <div className="font-mono-label text-xs text-[#991B1B] font-semibold">
                      {item.num}
                    </div>
                    <h3 className="mt-1.5 font-display text-lg font-semibold text-[#161614]">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-sm text-[#524E47] leading-relaxed">{item.desc}</p>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section id="how-it-works" className="py-16 sm:py-20 border-b border-[#E4DFD4]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-12">
              <div className="font-mono-label text-xs uppercase tracking-widest text-[#166534]">
                Four-Stage Workflow + Safety Gate
              </div>
              <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#161614]">
                Nothing reaches the brief until quotes are verified.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              {HOW_IT_WORKS.map((stage, idx) => {
                const Icon = stage.icon;
                return (
                  <motion.div
                    key={stage.step}
                    initial={{ opacity: 0, y: 14 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.35, delay: idx * 0.08 }}
                    whileHover={{ y: -3 }}
                    className={`rounded-xl border p-5 flex flex-col justify-between transition-shadow ${
                      idx === 1
                        ? "border-[#161614] bg-[#FEF9C3] shadow-[4px_4px_0px_#161614]"
                        : "border-[#E4DFD4] bg-white hover:shadow-md"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-mono-label text-sm font-bold text-[#161614]">
                          {stage.step}
                        </span>
                        <Icon className="w-5 h-5 text-[#161614]" />
                      </div>
                      <h3 className="mt-4 font-display text-lg font-bold text-[#161614]">
                        {stage.title}
                      </h3>
                      <p className="mt-2 text-sm text-[#524E47] leading-relaxed">{stage.desc}</p>
                    </div>
                    {idx === 1 && (
                      <div className="mt-4 pt-3 border-t border-[#161614]/15 font-mono-label text-[11px] font-semibold text-[#92400E]">
                        SAFETY GATE: UNMATCHED QUOTES NEVER CONFIRMED
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        {/* INTERACTIVE PRODUCT PREVIEW */}
        <section className="py-16 sm:py-20 border-b border-[#E4DFD4] bg-white/70">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
              <div>
                <div className="font-mono-label text-xs uppercase tracking-widest text-[#524E47]">
                  Interactive Preview · Click Any Point To Trace Evidence
                </div>
                <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#161614]">
                  See a vague request become an honest brief.
                </h2>
              </div>
              <div className="flex flex-wrap gap-2">
                {INTERACTIVE_PREVIEWS.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => handleSelectPreview(sample)}
                    className={`px-3.5 py-2 rounded-md text-xs font-semibold border transition-all ${
                      activePreview.id === sample.id
                        ? "border-[#161614] bg-[#FDE047] text-[#161614] shadow-[2px_2px_0px_#161614]"
                        : "border-[#CDC5B5] bg-white text-[#524E47] hover:border-[#161614]"
                    }`}
                  >
                    {sample.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-[#161614] bg-white shadow-[5px_5px_0px_#161614] overflow-hidden">
              <div className="border-b border-[#E4DFD4] bg-[#FAF8F4] px-5 py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs font-mono-label text-[#524E47]">
                  <Eye className="w-4 h-4 text-[#161614]" />
                  <span>
                    {activePreview.channel} · {activePreview.projectType}
                  </span>
                </div>
                <Link
                  href={`/workspace?example=${activePreview.id}`}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#161614] hover:underline"
                >
                  Open in Full Workspace
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12">
                {/* Original Request with live highlight */}
                <div className="lg:col-span-5 p-6 border-b lg:border-b-0 lg:border-r border-[#E4DFD4] bg-[#FAF8F4]/50 flex flex-col justify-between">
                  <div>
                    <div className="font-mono-label text-[11px] uppercase tracking-wider text-[#78716C] mb-3">
                      1. Original Client Message
                    </div>
                    <p className="text-base leading-relaxed text-[#161614]">
                      {highlightMessageQuote(activePreview.message, selectedPoint?.quote ?? "")}
                    </p>
                  </div>

                  <div className="mt-6 pt-4 border-t border-[#E4DFD4]">
                    <div className="font-mono-label text-[11px] uppercase tracking-wider text-[#78716C] mb-2">
                      Top Questions Generated
                    </div>
                    <ul className="space-y-1.5 text-xs text-[#524E47]">
                      {activePreview.topQuestions.map((q, i) => (
                        <li key={q} className="flex items-start gap-2">
                          <span className="font-mono-label font-semibold text-[#161614]">
                            {i + 1}.
                          </span>
                          <span>{q}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Clickable Point List */}
                <div className="lg:col-span-7 p-6 space-y-2.5">
                  <div className="font-mono-label text-[11px] uppercase tracking-wider text-[#78716C] mb-2">
                    2. Click any requirement to highlight its source quotation
                  </div>
                  {activePreview.points.map((pt) => {
                    const isSelected = pt.id === selectedPoint?.id;
                    const badgeStyle =
                      pt.status === "confirmed"
                        ? "bg-[#DCFCE7] text-[#166534] border-[#86EFAC]"
                        : pt.status === "unclear"
                        ? "bg-[#FEF3C7] text-[#92400E] border-[#FCD34D]"
                        : "bg-[#FEE2E2] text-[#991B1B] border-[#FCA5A5]";
                    return (
                      <button
                        key={pt.id}
                        type="button"
                        onClick={() => setSelectedPointId(pt.id)}
                        className={`w-full text-left rounded-lg border px-4 py-3 transition-all ${
                          isSelected
                            ? "border-[#161614] bg-[#FEF9C3]/50 shadow-[2px_2px_0px_#161614]"
                            : "border-[#E4DFD4] bg-white hover:border-[#CDC5B5]"
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <span
                              className={`px-2 py-0.5 rounded border font-mono-label text-[10px] font-semibold uppercase ${badgeStyle}`}
                            >
                              {pt.status}
                            </span>
                            <span className="font-semibold text-sm text-[#161614]">
                              {pt.title}
                            </span>
                          </div>
                          {pt.quote && (
                            <span className="font-mono-label text-[11px] text-[#524E47]">
                              &ldquo;{pt.quote}&rdquo;
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-[#524E47]">{pt.detail}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FEATURES GRID */}
        <section id="features" className="py-16 sm:py-20 border-b border-[#E4DFD4]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-12">
              <div className="font-mono-label text-xs uppercase tracking-widest text-[#524E47]">
                Core Capabilities
              </div>
              <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#161614]">
                Built for honesty, traceability, and real scoping workflows.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {FEATURES.map((feat, idx) => {
                const Icon = feat.icon;
                return (
                  <motion.div
                    key={feat.title}
                    initial={{ opacity: 0, y: 12 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.3, delay: idx * 0.05 }}
                    className="rounded-xl border border-[#E4DFD4] bg-white p-6 hover:border-[#161614] transition-colors"
                  >
                    <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E4DFD4] bg-[#F7F5F0] text-[#161614]">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="mt-4 font-display text-lg font-bold text-[#161614]">
                      {feat.title}
                    </h3>
                    <p className="mt-2 text-sm text-[#524E47] leading-relaxed">{feat.desc}</p>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ABOUT & ROUND 3 ROADMAP */}
        <section id="about" className="py-16 sm:py-20 border-b border-[#E4DFD4] bg-white/70">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
              <div className="lg:col-span-6 space-y-4">
                <div className="font-mono-label text-xs uppercase tracking-widest text-[#524E47]">
                  Team IDEONIX · TryHackingMe Hackathon Round 2
                </div>
                <h2 className="font-display text-3xl font-bold tracking-tight text-[#161614]">
                  An AI tool that refuses to hallucinate scope.
                </h2>
                <p className="text-sm sm:text-base text-[#524E47] leading-relaxed">
                  Typical AI wrappers summarize a request and invent pages, tech stacks, or
                  timelines that the client never approved. BriefReady enforces a deterministic
                  Safety Gate: Fuse.js quote matching, negation/conditional flags, fixed checklists,
                  and human approval controls.
                </p>
                <div className="grid grid-cols-2 gap-3 pt-2 text-xs">
                  {[
                    { name: "Kirtan Ladani", role: "Team Lead & AI Engineer" },
                    { name: "Divya Akbari", role: "Backend & Rules Engineer" },
                    { name: "Kavya Kansagara", role: "Frontend Engineer" },
                    { name: "Dhwani Padaliya", role: "Product, UX & Research" },
                  ].map((member) => (
                    <div
                      key={member.name}
                      className="rounded-lg border border-[#E4DFD4] bg-[#FAF8F4] px-3.5 py-2.5"
                    >
                      <div className="font-semibold text-[#161614]">{member.name}</div>
                      <div className="text-[#524E47]">{member.role}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-6 rounded-xl border border-[#E4DFD4] bg-[#FAF8F4] p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="font-mono-label text-xs uppercase tracking-wider text-[#161614] font-semibold">
                    Planned Round 3 Improvements
                  </span>
                  <span className="rounded bg-[#EFEAE0] px-2 py-0.5 text-[11px] font-mono-label text-[#524E47]">
                    Roadmap
                  </span>
                </div>
                <div className="space-y-3">
                  {[
                    {
                      id: "I1",
                      title: "Client-reply merging",
                      desc: "Paste follow-up answers from clients and merge newly confirmed points into the existing brief with change tracking.",
                    },
                    {
                      id: "I2",
                      title: "Hinglish & informal chat input",
                      desc: "Native support for mixed Hindi-English messages and fragmented WhatsApp-style threads.",
                    },
                    {
                      id: "I3",
                      title: "Version history",
                      desc: "Compare brief revisions side-by-side showing which requirements changed and why.",
                    },
                  ].map((item) => (
                    <div
                      key={item.id}
                      className="rounded-lg border border-[#E4DFD4] bg-white p-4 flex items-start gap-3"
                    >
                      <span className="font-mono-label text-xs font-bold bg-[#FDE047] px-2 py-0.5 rounded text-[#161614]">
                        {item.id}
                      </span>
                      <div>
                        <div className="font-semibold text-sm text-[#161614]">{item.title}</div>
                        <p className="text-xs text-[#524E47] mt-0.5">{item.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FINAL CTA */}
        <section className="py-16 sm:py-24">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 text-center">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.4 }}
              className="rounded-2xl border border-[#161614] bg-[#161614] text-[#F7F5F0] px-6 py-12 sm:px-12 shadow-[6px_6px_0px_#FDE047]"
            >
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-mono-label text-[#FDE047] mb-4">
                <Sparkles className="w-3.5 h-3.5" />
                Zero Sign-Up · Private Browser Drafts
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
                Stop guessing. Start with clarity.
              </h2>
              <p className="mt-3 text-sm sm:text-base text-[#D6D3CD] max-w-xl mx-auto">
                Paste your next client request and get verified requirements, flagged ambiguity, a
                deliverables checklist, ranked questions, and an editable project brief.
              </p>
              <div className="mt-7">
                <Link
                  href="/workspace"
                  className="inline-flex items-center gap-2 rounded-md bg-[#FDE047] px-7 py-3.5 text-sm sm:text-base font-bold text-[#161614] hover:bg-[#FEF08A] transition-colors"
                >
                  Create Your First Brief
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </motion.div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E4DFD4] bg-white py-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#524E47]">
          <div className="flex items-center gap-3">
            <span className="font-display font-bold text-sm text-[#161614]">BriefReady</span>
            <span>·</span>
            <span>Team IDEONIX · TryHackingMe Hackathon Round 2</span>
          </div>
          <div className="flex items-center gap-5">
            <Link href="/workspace" className="hover:text-[#161614] font-medium">
              Workspace
            </Link>
            <a href="#how-it-works" className="hover:text-[#161614]">
              How it works
            </a>
            <a href="#features" className="hover:text-[#161614]">
              Features
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

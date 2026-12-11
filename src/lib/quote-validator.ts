import Fuse from "fuse.js";
import { AIExtractionOutput } from "./schemas";
import {
  ConfirmedRequirement,
  TextRange,
  UnclearRequirement,
  ValidationStatus,
} from "./types";

const NEGATION_PATTERN = /\b(?:no|not|don't|do\s+not|doesn't|does\s+not|never|without|skip|exclude|excluding|won't|will\s+not|cannot|can't|shouldn't)\b/i;
const REQUIREMENT_EXCLUSION_PATTERN = /\b(?:no|not|exclude|excluded|without|skip|omit|none)\b/i;
const CONDITIONAL_PATTERN = /\b(?:maybe|might|possibly|perhaps|depending\s+on|if\s+(?:possible|needed|budget|time)|phase\s*2|later|future|optional|tentative|eventually)\b/i;

export function normalizeForMatch(text: string): string {
  return text
    .replace(/[“”„‟]/g, '"')
    .replace(/[‘’‚‛]/g, "'")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

interface SegmentWindow {
  text: string;
  norm: string;
  start: number;
  end: number;
}

function buildSearchWindows(originalText: string): SegmentWindow[] {
  const windows: SegmentWindow[] = [];
  // Sentence/clause splits + sliding token windows for Fuse.js fuzzy lookup
  const tokenRegex = /\S+/g;
  const tokens: { word: string; start: number; end: number }[] = [];
  let m: RegExpExecArray | null;
  while ((m = tokenRegex.exec(originalText)) !== null) {
    tokens.push({ word: m[0], start: m.index, end: m.index + m[0].length });
  }

  for (let size = 2; size <= Math.min(14, tokens.length); size++) {
    for (let i = 0; i <= tokens.length - size; i++) {
      const start = tokens[i].start;
      const end = tokens[i + size - 1].end;
      const slice = originalText.slice(start, end);
      windows.push({
        text: slice,
        norm: normalizeForMatch(slice),
        start,
        end,
      });
    }
  }

  // Also include single tokens for short 1-word quotes
  for (const t of tokens) {
    windows.push({
      text: t.word,
      norm: normalizeForMatch(t.word),
      start: t.start,
      end: t.end,
    });
  }

  return windows;
}

/**
 * Verifies whether a quotation actually exists in the original client text.
 * Uses exact normalized index lookup first, then Fuse.js fuzzy matching.
 */
export function locateQuoteInSource(
  originalText: string,
  evidence: string
): { found: boolean; method: "exact" | "fuzzy" | "none"; range?: TextRange; matchedSlice?: string } {
  const cleanEvidence = evidence.replace(/^["'“”]+|["'“”]+$/g, "").trim();
  if (!cleanEvidence || cleanEvidence.length < 2) {
    return { found: false, method: "none" };
  }

  // 1. Direct case-insensitive substring match
  const lowerOriginal = originalText.toLowerCase();
  const lowerEvidence = cleanEvidence.toLowerCase();
  const directIdx = lowerOriginal.indexOf(lowerEvidence);
  if (directIdx !== -1) {
    return {
      found: true,
      method: "exact",
      range: { start: directIdx, end: directIdx + cleanEvidence.length },
      matchedSlice: originalText.slice(directIdx, directIdx + cleanEvidence.length),
    };
  }

  // 2. Normalized whitespace/punctuation match via regex across flexible spaces
  const escapedTokens = cleanEvidence
    .split(/\s+/)
    .filter(Boolean)
    .map((tok) => tok.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));

  if (escapedTokens.length > 0) {
    const flexPattern = new RegExp(escapedTokens.join("[\\s,;:'\"“”’.-]+"), "i");
    const flexMatch = flexPattern.exec(originalText);
    if (flexMatch) {
      return {
        found: true,
        method: "exact",
        range: { start: flexMatch.index, end: flexMatch.index + flexMatch[0].length },
        matchedSlice: flexMatch[0],
      };
    }
  }

  // 3. Fuse.js fuzzy window search (for minor inflection or spacing differences)
  const windows = buildSearchWindows(originalText);
  if (windows.length === 0) {
    return { found: false, method: "none" };
  }

  const normEvidence = normalizeForMatch(cleanEvidence);
  const fuse = new Fuse(windows, {
    keys: ["norm"],
    threshold: 0.25,
    includeScore: true,
    ignoreLocation: true,
    minMatchCharLength: Math.max(3, Math.floor(normEvidence.length * 0.6)),
  });

  const hits = fuse.search(normEvidence);
  if (hits.length > 0 && (hits[0].score ?? 1) <= 0.25) {
    const best = hits[0].item;
    // Guard against wildly mismatched lengths
    if (best.norm.length >= normEvidence.length * 0.55) {
      return {
        found: true,
        method: "fuzzy",
        range: { start: best.start, end: best.end },
        matchedSlice: best.text,
      };
    }
  }

  return { found: false, method: "none" };
}

function getSurroundingClause(text: string, range: TextRange): string {
  const before = text.slice(0, range.start);
  const after = text.slice(range.end);
  const sentenceStart = Math.max(
    before.lastIndexOf("."),
    before.lastIndexOf("!"),
    before.lastIndexOf("?"),
    before.lastIndexOf("\n")
  );
  const nextPeriod = after.search(/[.!?\n]/);
  const clauseStart = sentenceStart === -1 ? 0 : sentenceStart + 1;
  const clauseEnd = nextPeriod === -1 ? text.length : range.end + nextPeriod;
  return text.slice(clauseStart, clauseEnd).trim();
}

export interface ValidationPipelineResult {
  confirmedRequirements: ConfirmedRequirement[];
  unclearRequirements: UnclearRequirement[];
  contradictions: string[];
  validationSummary: {
    totalChecked: number;
    exactVerified: number;
    fuzzyVerified: number;
    flaggedForReview: number;
  };
}

/**
 * Runs the BriefReady Safety Gate:
 * - Every quote must exist in the original message; unverified quotes can NEVER be confirmed.
 * - Detects negations and conditionals around quotations.
 * - Detects contradictory requirements across the message.
 */
export function validateExtractedRequirements(
  originalText: string,
  extraction: AIExtractionOutput
): ValidationPipelineResult {
  const confirmedRequirements: ConfirmedRequirement[] = [];
  const unclearRequirements: UnclearRequirement[] = [];
  const contradictions: string[] = [];

  let exactVerified = 0;
  let fuzzyVerified = 0;
  let flaggedForReview = 0;

  // Validate AI-proposed confirmed items
  extraction.confirmedRequirements.forEach((item, idx) => {
    const loc = locateQuoteInSource(originalText, item.evidence);
    if (!loc.found || !loc.range) {
      flaggedForReview += 1;
      unclearRequirements.push({
        id: `unclear-unverified-${idx}-${Date.now()}`,
        requirement: item.requirement,
        evidence: item.evidence,
        reason:
          "Safety Gate: The cited quotation could not be found in the original client message. Unverified claims cannot be marked Confirmed.",
        suggestedQuestion: `Please confirm whether "${item.requirement}" is actually part of your scope.`,
        status: "unclear",
        validationStatus: "unverified_quote",
        approvalStatus: "pending_review",
        source: "ai",
      });
      return;
    }

    const clause = getSurroundingClause(originalText, loc.range);
    const hasNegation = NEGATION_PATTERN.test(clause);
    const reqMentionsExclusion = REQUIREMENT_EXCLUSION_PATTERN.test(item.requirement);
    const hasConditional = CONDITIONAL_PATTERN.test(clause);

    if (hasNegation && !reqMentionsExclusion) {
      flaggedForReview += 1;
      unclearRequirements.push({
        id: `unclear-negation-${idx}`,
        requirement: item.requirement,
        evidence: loc.matchedSlice ?? item.evidence,
        reason:
          "Negation detected in the surrounding sentence (e.g., 'no', 'don't', 'without'). Verify whether this feature is excluded rather than requested.",
        suggestedQuestion: `You mentioned "${clause}" — should "${item.requirement}" be excluded from v1?`,
        status: "unclear",
        validationStatus: "negation_flagged",
        approvalStatus: "pending_review",
        source: "ai",
        matchRange: loc.range,
      });
      return;
    }

    if (hasConditional && !reqMentionsExclusion) {
      flaggedForReview += 1;
      unclearRequirements.push({
        id: `unclear-conditional-${idx}`,
        requirement: item.requirement,
        evidence: loc.matchedSlice ?? item.evidence,
        reason:
          "Conditional or future-phase language detected (e.g., 'maybe', 'phase 2', 'if budget allows'). Cannot confirm for v1 scope.",
        suggestedQuestion: `Is "${item.requirement}" required for initial launch, or postponed to a later phase?`,
        status: "unclear",
        validationStatus: "conditional_flagged",
        approvalStatus: "pending_review",
        source: "ai",
        matchRange: loc.range,
      });
      return;
    }

    const validationStatus: ValidationStatus =
      loc.method === "exact" ? "verified_exact" : "verified_fuzzy";
    if (loc.method === "exact") exactVerified += 1;
    else fuzzyVerified += 1;

    confirmedRequirements.push({
      id: `conf-${idx}`,
      requirement: item.requirement,
      evidence: loc.matchedSlice ?? item.evidence,
      category: item.category || "Scope",
      status: "confirmed",
      validationStatus,
      approvalStatus: "pending_review",
      source: "ai",
      matchRange: loc.range,
    });
  });

  // Validate AI-proposed unclear items
  extraction.unclearRequirements.forEach((item, idx) => {
    const loc = locateQuoteInSource(originalText, item.evidence);
    let validationStatus: ValidationStatus = "unverified_quote";

    if (loc.found) {
      validationStatus = loc.method === "exact" ? "verified_exact" : "verified_fuzzy";
      if (loc.method === "exact") exactVerified += 1;
      else fuzzyVerified += 1;
    } else {
      flaggedForReview += 1;
    }

    unclearRequirements.push({
      id: `unclear-${idx}`,
      requirement: item.requirement,
      evidence: loc.matchedSlice ?? item.evidence,
      reason: item.reason,
      suggestedQuestion: item.suggestedQuestion,
      status: "unclear",
      validationStatus,
      approvalStatus: "pending_review",
      source: "ai",
      matchRange: loc.range,
    });
  });

  // Contradiction detection: check for conflicting budgets, platforms, or explicit inclusion vs exclusion
  const budgetMatches = originalText.match(/(?:\$|₹|€|£)\s?\d[\d,.]*k?|\b\d+k\b/gi) ?? [];
  const uniqueBudgets = Array.from(new Set(budgetMatches.map((b) => b.toLowerCase().replace(/\s+/g, ""))));
  if (uniqueBudgets.length >= 2) {
    contradictions.push(
      `Multiple budget figures detected (${uniqueBudgets.join(" vs ")}) — confirm the approved amount.`
    );
  }

  const hasIosOnly = /\bios\s+only\b/i.test(originalText);
  const hasAndroidMention = /\bandroid\b/i.test(originalText);
  if (hasIosOnly && hasAndroidMention) {
    contradictions.push(
      'Contradictory platform statements detected ("iOS only" alongside Android mention).'
    );
  }

  const hasNoLogin = /\b(?:no|don't\s+need|without)\s+(?:user\s+)?(?:login|accounts?|auth)\b/i.test(originalText);
  const hasLoginRequired = /\b(?:must\s+log\s*in|user\s+login\s+required|sign\s+in\s+with)\b/i.test(originalText);
  if (hasNoLogin && hasLoginRequired) {
    contradictions.push(
      "Contradictory authentication statements detected (both excluding and requiring login)."
    );
  }

  if (contradictions.length > 0) {
    contradictions.forEach((msg, i) => {
      flaggedForReview += 1;
      unclearRequirements.push({
        id: `unclear-contradiction-${i}`,
        requirement: "Potential contradiction in client request",
        evidence: originalText.slice(0, Math.min(120, originalText.length)),
        reason: msg,
        suggestedQuestion: `We noticed conflicting details (${msg}). Which option should we follow?`,
        status: "unclear",
        validationStatus: "conditional_flagged",
        approvalStatus: "pending_review",
        source: "rule",
      });
    });
  }

  return {
    confirmedRequirements,
    unclearRequirements,
    contradictions,
    validationSummary: {
      totalChecked: extraction.confirmedRequirements.length + extraction.unclearRequirements.length,
      exactVerified,
      fuzzyVerified,
      flaggedForReview,
    },
  };
}

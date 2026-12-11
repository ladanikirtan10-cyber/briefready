import {
  ClientQuestion,
  MissingDecision,
  QuestionPriority,
  UnclearRequirement,
  VagueTermFlag,
} from "./types";

const PRIORITY_WEIGHT: Record<QuestionPriority, number> = {
  critical: 3,
  important: 2,
  optional: 1,
};

function normalizeTopicKey(text: string): string {
  const lower = text.toLowerCase();
  if (/deadline|date|launch|quickly|asap|timeline|when/.test(lower)) return "timeline";
  if (/budget|price|cost|currency|15k|payment\s+ceiling/.test(lower)) return "budget";
  if (/page|sitemap|section|screen/.test(lower)) return "pages";
  if (/style|modern|attractive|reference|design|brand|logo|clean/.test(lower)) return "visual_style";
  if (/copy|text|content|photo|image|asset/.test(lower)) return "content_ownership";
  if (/payment|stripe|razorpay|checkout|gateway/.test(lower)) return "payments";
  if (/ship|delivery|fulfil|zone/.test(lower)) return "shipping";
  if (/platform|ios|android/.test(lower)) return "platforms";
  if (/auth|login|account|role/.test(lower)) return "auth";
  if (/host|domain|deploy/.test(lower)) return "hosting";
  if (/revision|done|sign[- ]?off|acceptance/.test(lower)) return "definition_of_done";
  return lower.replace(/[^a-z0-9]+/g, "_").slice(0, 32);
}

/**
 * Produces 5 to 7 non-repetitive, client-ready questions ordered by how strongly each blocks scoping.
 */
export function buildPrioritisedQuestions(params: {
  missingInformation: MissingDecision[];
  unclearRequirements: UnclearRequirement[];
  vagueTerms: VagueTermFlag[];
  aiQuestions: Array<{
    question: string;
    reason: string;
    priority: QuestionPriority;
    relatedField: string;
  }>;
}): ClientQuestion[] {
  const candidates: Array<ClientQuestion & { topicKey: string; score: number }> = [];

  const pushCandidate = (
    item: Omit<ClientQuestion, "id" | "answered">,
    bonus: number
  ) => {
    const topicKey = normalizeTopicKey(`${item.relatedField} ${item.question}`);
    const score = PRIORITY_WEIGHT[item.priority] * 10 + bonus;
    candidates.push({
      ...item,
      id: `q-${topicKey}-${candidates.length}`,
      answered: false,
      topicKey,
      score,
    });
  };

  for (const m of params.missingInformation) {
    pushCandidate(
      {
        question: m.suggestedQuestion,
        reason: m.reason,
        priority: m.priority,
        relatedField: m.field,
      },
      4
    );
  }

  for (const u of params.unclearRequirements) {
    pushCandidate(
      {
        question: u.suggestedQuestion,
        reason: u.reason,
        priority: /deadline|budget|scope|contradiction|negation/i.test(`${u.requirement} ${u.reason}`)
          ? "critical"
          : "important",
        relatedField: u.requirement,
      },
      3
    );
  }

  for (const aq of params.aiQuestions) {
    pushCandidate(
      {
        question: aq.question,
        reason: aq.reason,
        priority: aq.priority,
        relatedField: aq.relatedField,
      },
      2
    );
  }

  for (const v of params.vagueTerms) {
    pushCandidate(
      {
        question: v.suggestedQuestion,
        reason: v.explanation,
        priority: /Timeline|Budget|Scope/i.test(v.category) ? "critical" : "important",
        relatedField: `Clarify "${v.term}"`,
      },
      1
    );
  }

  // Deduplicate by topicKey keeping highest-scored candidate
  const byTopic = new Map<string, (typeof candidates)[number]>();
  for (const c of candidates) {
    const existing = byTopic.get(c.topicKey);
    if (!existing || c.score > existing.score) {
      byTopic.set(c.topicKey, c);
    }
  }

  const sorted = Array.from(byTopic.values()).sort((a, b) => b.score - a.score);
  const capped = sorted.slice(0, 7);

  return capped.map((item, idx) => ({
    id: `question-${idx + 1}`,
    question: item.question,
    reason: item.reason,
    priority: item.priority,
    relatedField: item.relatedField,
    answered: item.answered,
    answerNote: item.answerNote,
  }));
}

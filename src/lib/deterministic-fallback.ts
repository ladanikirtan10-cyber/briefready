import { inferProjectType } from "./checklists";
import { extractDatesFromText } from "./date-extractor";
import { AIExtractionOutput } from "./schemas";
import { ProjectTypeOption } from "./types";

interface SignalPattern {
  regex: RegExp;
  label: (match: RegExpMatchArray) => string;
  category: string;
  deliverable?: string;
}

const FEATURE_PATTERNS: SignalPattern[] = [
  {
    regex: /\b(\d+[-\s]?page\s+(?:web)?site|five-page\s+website)\b/i,
    label: (m) => `Multi-page website (${m[1]})`,
    category: "Scope",
    deliverable: "Multi-page website layout",
  },
  {
    regex: /\b(website\s+for\s+(?:our|my|a)\s+[a-z0-9\s-]{2,25}|bakery\s+website)\b/i,
    label: (m) => `Website build (${m[1].trim()})`,
    category: "Scope",
    deliverable: "Primary responsive website",
  },
  {
    regex: /\b(e-?commerce\s+(?:website|store|platform)|online\s+store\s+for\s+[a-z0-9\s-]{2,25})\b/i,
    label: (m) => `E-commerce storefront (${m[1].trim()})`,
    category: "Scope",
    deliverable: "E-commerce storefront",
  },
  {
    regex: /\b(mobile\s+app(?:lication)?|app\s+for\s+(?:my|our)\s+[a-z0-9\s-]{2,25})\b/i,
    label: (m) => `Mobile application (${m[1].trim()})`,
    category: "Scope",
    deliverable: "Mobile application build",
  },
  {
    regex: /\b(show\s+our\s+menu|menu\s+(?:section|page)|digital\s+menu)\b/i,
    label: () => "Menu display section",
    category: "Functional",
    deliverable: "Menu showcase section",
  },
  {
    regex: /\b(contact\s+form|inquiry\s+form|lead\s+form)\b/i,
    label: () => "Contact form",
    category: "Functional",
    deliverable: "Contact form module",
  },
  {
    regex: /\b(browse\s+products\s+by\s+[a-z\s]{2,25}|product\s+(?:catalog|filtering|categories))\b/i,
    label: (m) => `Product browsing (${m[1].trim()})`,
    category: "Functional",
    deliverable: "Product catalog & category filtering",
  },
  {
    regex: /\b(add\s+to\s+cart|shopping\s+cart)\b/i,
    label: () => "Shopping cart",
    category: "Functional",
    deliverable: "Shopping cart workflow",
  },
  {
    regex: /\b(pay\s+online|online\s+payments?|checkout\s+flow)\b/i,
    label: () => "Online payment & checkout",
    category: "Functional",
    deliverable: "Online checkout integration",
  },
  {
    regex: /\b(\d+\s+skus?(?:\s+with\s+[a-z\s]+variants?)?|\d+\s+products?)\b/i,
    label: (m) => `Catalog volume: ${m[1]}`,
    category: "Scope",
    deliverable: "Product catalog setup",
  },
  {
    regex: /\b(log\s+workouts?|workout\s+logging|track\s+daily\s+steps)\b/i,
    label: (m) => `Activity tracking (${m[1].trim()})`,
    category: "Functional",
    deliverable: "Workout & activity tracker",
  },
  {
    regex: /\b(message\s+me\s+directly|direct\s+messaging|in-app\s+chat)\b/i,
    label: () => "Direct client-coach messaging",
    category: "Functional",
    deliverable: "In-app messaging module",
  },
  {
    regex: /\b(push\s+notifications?(?:\s+for\s+[a-z\s]{2,25})?)\b/i,
    label: (m) => `Push notifications (${m[1].trim()})`,
    category: "Functional",
    deliverable: "Push notification service",
  },
  {
    regex: /\b(ios\s+and\s+android|both\s+ios\s+and\s+android|iphone\s+and\s+android)\b/i,
    label: () => "Cross-platform support (iOS & Android)",
    category: "Technical",
    deliverable: "iOS & Android release builds",
  },
  {
    regex: /\b((?:we(?:'ll| will)?\s+(?:send|provide|supply)|client\s+provides)\s+(?:our\s+|the\s+)?[a-z0-9,\s&]{3,40})\b/i,
    label: (m) => `Client-supplied assets (${m[1].trim()})`,
    category: "Responsibilities",
  },
  {
    regex: /\b(dashboard\s+for\s+[a-z0-9\s]{3,30}|admin\s+panel)\b/i,
    label: (m) => `Dashboard interface (${m[1].trim()})`,
    category: "Scope",
    deliverable: "Admin/analytics dashboard",
  },
];

function splitClauses(text: string): string[] {
  return text
    .split(/(?<=[.!?\n])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Deterministic rule-based extraction fallback when Gemini and OpenAI are unavailable.
 * Produces strictly evidence-cited items without fabricating details.
 */
export function runDeterministicExtraction(
  text: string,
  projectTypeHint: ProjectTypeOption = "auto"
): AIExtractionOutput {
  const detectedType = inferProjectType(text, projectTypeHint);
  const clauses = splitClauses(text);

  const confirmedRequirements: AIExtractionOutput["confirmedRequirements"] = [];
  const unclearRequirements: AIExtractionOutput["unclearRequirements"] = [];
  const deliverables = new Set<string>();
  const seenLabels = new Set<string>();

  for (const clause of clauses) {
    const isNegatedClause = /\b(?:don't|do\s+not|no|never|without|exclude)\b/i.test(clause);
    const isConditionalClause = /\b(?:maybe|might|phase\s*2|if\s+budget\s+allows|later|not\s+sure)\b/i.test(clause);

    for (const pattern of FEATURE_PATTERNS) {
      const match = clause.match(pattern.regex);
      if (!match) continue;

      const label = pattern.label(match);
      if (seenLabels.has(label.toLowerCase())) continue;
      seenLabels.add(label.toLowerCase());

      if (isNegatedClause) {
        confirmedRequirements.push({
          requirement: `Explicitly excluded from v1: ${label}`,
          evidence: match[0],
          category: "Scope Exclusion",
          status: "confirmed",
        });
      } else if (isConditionalClause) {
        unclearRequirements.push({
          requirement: `Conditional / optional item: ${label}`,
          evidence: match[0],
          reason: "Mentioned conditionally (e.g., 'maybe', 'phase 2', or 'if budget allows').",
          suggestedQuestion: `Should "${label}" be excluded from v1 or scoped as a paid phase 2 add-on?`,
          status: "unclear",
        });
      } else {
        confirmedRequirements.push({
          requirement: label,
          evidence: match[0],
          category: pattern.category,
          status: "confirmed",
        });
        if (pattern.deliverable) {
          deliverables.add(pattern.deliverable);
        }
      }
    }
  }

  // Detect budget mentions (distinguish ambiguous "around 15k" vs explicit currency)
  const budgetMatch = text.match(/(?:budget\s+(?:around|approx|is)?\s*)?(?:(?:\$|₹|€|£)\s*\d[\d,.]*k?|\b\d+k\b)/i);
  if (budgetMatch) {
    const snippet = budgetMatch[0].trim();
    const isAmbiguousBudget = /\b(?:around|approx|about|roughly)\b/i.test(snippet) || !/[\$₹€£]|usd|inr|eur|gbp/i.test(snippet);
    if (isAmbiguousBudget) {
      unclearRequirements.push({
        requirement: "Budget ceiling & currency",
        evidence: snippet,
        reason: "Currency, tax handling, and whether the budget is fixed or flexible are unstated.",
        suggestedQuestion: `Regarding "${snippet}", which currency applies and is this a firm ceiling?`,
        status: "unclear",
      });
    } else {
      confirmedRequirements.push({
        requirement: `Stated budget: ${snippet}`,
        evidence: snippet,
        category: "Budget",
        status: "confirmed",
      });
    }
  }

  // Check concrete dates extracted via chrono-node
  const dates = extractDatesFromText(text);
  for (const d of dates) {
    if (!d.isAmbiguous && d.parsedDateISO) {
      confirmedRequirements.push({
        requirement: `Target date mentioned (${d.rawText} -> ${d.parsedDateISO})`,
        evidence: d.rawText,
        category: "Timeline",
        status: "confirmed",
      });
    } else if (d.isAmbiguous) {
      unclearRequirements.push({
        requirement: "Delivery timeline",
        evidence: d.rawText,
        reason: `"${d.rawText}" does not establish an exact calendar deadline.`,
        suggestedQuestion: "What exact calendar date must the project be live?",
        status: "unclear",
      });
    }
  }

  // Fallback if extremely short generic request ("Build a modern website quickly")
  if (confirmedRequirements.length === 0 && /\b(website|app|store|dashboard|platform|portal)\b/i.test(text)) {
    const baseMatch = text.match(/\b(?:[a-z-]+\s+)?(?:website|mobile\s+app|app|e-?commerce\s+store|dashboard|platform)\b/i);
    if (baseMatch) {
      confirmedRequirements.push({
        requirement: `Requested deliverable type: ${baseMatch[0].trim()}`,
        evidence: baseMatch[0].trim(),
        category: "Scope",
        status: "confirmed",
      });
    }
  }

  if (deliverables.size === 0 && confirmedRequirements.length > 0) {
    deliverables.add(`Scoped ${detectedType.replace("_", " ")} deliverable`);
  }

  const summary =
    confirmedRequirements.length > 0
      ? `Deterministic review identified ${confirmedRequirements.length} evidence-backed statement(s) for a ${detectedType.replace("_", " ")} project, while flagging ${unclearRequirements.length} ambiguous statement(s).`
      : `Client request is brief or high-level; most concrete scope, timeline, and budget decisions remain to be confirmed.`;

  return {
    projectType: detectedType,
    summary,
    confirmedRequirements,
    unclearRequirements,
    missingInformation: [],
    vagueTerms: [],
    deliverables: Array.from(deliverables),
    clientQuestions: [],
    improvementSuggestions: [],
  };
}

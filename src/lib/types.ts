export type ProjectType =
  | "website"
  | "ecommerce"
  | "mobile_app"
  | "dashboard"
  | "general";

export type ProjectTypeOption = "auto" | ProjectType;

export type ValidationStatus =
  | "verified_exact"
  | "verified_fuzzy"
  | "unverified_quote"
  | "negation_flagged"
  | "conditional_flagged"
  | "human_edited";

export type ApprovalStatus = "pending_review" | "approved" | "edited";

export type QuestionPriority = "critical" | "important" | "optional";

export interface TextRange {
  start: number;
  end: number;
}

export interface ConfirmedRequirement {
  id: string;
  requirement: string;
  evidence: string;
  category: string;
  status: "confirmed";
  validationStatus: ValidationStatus;
  approvalStatus: ApprovalStatus;
  source: "ai" | "rule" | "human";
  matchRange?: TextRange;
  notes?: string;
}

export interface UnclearRequirement {
  id: string;
  requirement: string;
  evidence: string;
  reason: string;
  suggestedQuestion: string;
  status: "unclear";
  validationStatus: ValidationStatus;
  approvalStatus: ApprovalStatus;
  source: "ai" | "rule" | "human";
  matchRange?: TextRange;
}

export interface MissingDecision {
  id: string;
  field: string;
  reason: string;
  priority: QuestionPriority;
  suggestedQuestion: string;
  category: string;
  source: "checklist" | "ai";
}

export interface VagueTermFlag {
  id: string;
  term: string;
  evidence: string;
  explanation: string;
  suggestedQuestion: string;
  category: string;
  matchRange?: TextRange;
}

export interface DeliverableItem {
  id: string;
  name: string;
  description: string;
  status: "pending" | "completed";
  relatedRequirement: string;
  isCustom?: boolean;
}

export interface ClientQuestion {
  id: string;
  question: string;
  reason: string;
  priority: QuestionPriority;
  relatedField: string;
  answered: boolean;
  answerNote?: string;
}

export interface ExtractedDateInfo {
  rawText: string;
  parsedDateISO: string | null;
  isAmbiguous: boolean;
  context: string;
  matchRange?: TextRange;
}

export interface AnalysisProviderMeta {
  provider: "gemini" | "openai" | "deterministic_fallback";
  model: string;
  isFallback: boolean;
  fallbackReason?: string;
  warnings: string[];
  durationMs: number;
  piiMasked: boolean;
  validationSummary: {
    totalChecked: number;
    exactVerified: number;
    fuzzyVerified: number;
    flaggedForReview: number;
  };
}

export interface AnalysisResult {
  id: string;
  createdAt: string;
  originalInput: string;
  analyzedInput: string;
  projectTypeHint: ProjectTypeOption;
  detectedProjectType: ProjectType;
  summary: string;
  completenessScore: number;
  confirmedRequirements: ConfirmedRequirement[];
  unclearRequirements: UnclearRequirement[];
  missingInformation: MissingDecision[];
  vagueTerms: VagueTermFlag[];
  deliverables: DeliverableItem[];
  clientQuestions: ClientQuestion[];
  datesDetected: ExtractedDateInfo[];
  briefHtml: string;
  briefMarkdown: string;
  improvementSuggestions: string[];
  meta: AnalysisProviderMeta;
}

export interface ExampleRequest {
  id: string;
  label: string;
  projectType: ProjectTypeOption;
  channel: string;
  title: string;
  text: string;
}

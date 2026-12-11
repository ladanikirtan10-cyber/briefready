import {
  ClientQuestion,
  ConfirmedRequirement,
  DeliverableItem,
  ExtractedDateInfo,
  MissingDecision,
  ProjectType,
  UnclearRequirement,
  VagueTermFlag,
} from "./types";

export type UserRole = "client" | "freelancer" | "admin";

export interface SafeUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  isActive: boolean;
  isDemo: boolean;
  createdAt: string;
  lastLoginAt: string | null;
}

export type ProjectStatus =
  | "pending_review"
  | "clarification_needed"
  | "brief_ready"
  | "approved"
  | "in_progress"
  | "completed";

export interface ProjectBriefData {
  id: string;
  summary: string;
  detectedProjectType: ProjectType;
  completenessScore: number;
  originalInput: string;
  confirmedRequirements: ConfirmedRequirement[];
  unclearRequirements: UnclearRequirement[];
  missingInformation: MissingDecision[];
  vagueTerms: VagueTermFlag[];
  datesDetected: ExtractedDateInfo[];
  briefHtml: string;
  briefMarkdown: string;
  provider: "gemini" | "openai" | "deterministic_fallback";
  model: string;
  isFallback: boolean;
  fallbackReason?: string;
  clientApproved: boolean;
  approvedAt: string | null;
  correctionRequestNote: string | null;
  improvementSuggestions: string[];
  updatedAt: string;
}

export interface ProjectMessage {
  id: string;
  projectId: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  body: string;
  createdAt: string;
}

export interface ProjectRecord {
  id: string;
  title: string;
  category: ProjectType;
  description: string;
  desiredDeadline: string | null;
  budgetRange: string | null;
  attachmentName: string | null;
  status: ProjectStatus;
  progress: number;
  clientId: string;
  clientName: string;
  freelancerId: string | null;
  freelancerName: string | null;
  isDemo: boolean;
  createdAt: string;
  updatedAt: string;
  brief: ProjectBriefData | null;
  deliverables: DeliverableItem[];
  questions: Array<
    ClientQuestion & {
      answerText?: string | null;
      answeredAt?: string | null;
      answeredByName?: string | null;
    }
  >;
  messages: ProjectMessage[];
}

export interface AIUsageLogRecord {
  id: string;
  userId: string;
  userRole: UserRole;
  isDemo: boolean;
  provider: "gemini" | "openai" | "deterministic_fallback";
  model: string;
  success: boolean;
  isFallback: boolean;
  durationMs: number;
  errorMessage: string | null;
  createdAt: string;
}

export interface ActivityRecord {
  id: string;
  projectId: string | null;
  projectTitle: string | null;
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  detail: string;
  isDemo: boolean;
  createdAt: string;
}

export interface SystemErrorRecord {
  id: string;
  source: string;
  message: string;
  createdAt: string;
}

export interface RealSystemHealth {
  checkedAt: string;
  backend: {
    status: "operational";
    runtime: string;
  };
  database: {
    configured: boolean;
    mode: "postgresql" | "local_file_fallback" | "serverless_memory_fallback";
    status: "connected" | "degraded" | "error";
    detail: string;
  };
  auth: {
    productionSecretConfigured: boolean;
    status: "configured" | "demo_fallback_secret";
    detail: string;
  };
  aiProviders: {
    geminiConfigured: boolean;
    geminiModel: string;
    openaiConfigured: boolean;
    openaiModel: string;
    status: "configured" | "fallback_only";
    detail: string;
  };
  recentErrors: SystemErrorRecord[];
}

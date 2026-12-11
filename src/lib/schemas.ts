import { z } from "zod";

export const ProjectTypeSchema = z.enum([
  "website",
  "ecommerce",
  "mobile_app",
  "dashboard",
  "general",
]);

export const ProjectTypeOptionSchema = z.enum([
  "auto",
  "website",
  "ecommerce",
  "mobile_app",
  "dashboard",
  "general",
]);

export const AnalyzeRequestSchema = z.object({
  requestText: z
    .string()
    .transform((v) => v.trim())
    .pipe(
      z
        .string()
        .min(3, "Please paste a client request (at least 3 characters).")
        .max(12000, "Request is too long. Please keep it under 12,000 characters.")
    ),
  projectType: ProjectTypeOptionSchema.optional().default("auto"),
  maskPii: z.boolean().optional().default(false),
});

export const PrioritySchema = z
  .enum(["critical", "important", "optional"])
  .catch("important");

export const AIConfirmedItemSchema = z.object({
  requirement: z.string().min(1),
  evidence: z.string().min(1),
  category: z.string().min(1).default("Scope"),
  status: z.literal("confirmed").catch("confirmed"),
});

export const AIUnclearItemSchema = z.object({
  requirement: z.string().min(1),
  evidence: z.string().min(1),
  reason: z.string().min(1),
  suggestedQuestion: z.string().min(1),
  status: z.literal("unclear").catch("unclear"),
});

export const AIMissingItemSchema = z.object({
  field: z.string().min(1),
  reason: z.string().min(1),
  priority: PrioritySchema,
});

export const AIVagueTermSchema = z.object({
  term: z.string().min(1),
  evidence: z.string().min(1),
  explanation: z.string().min(1),
});

export const AIClientQuestionSchema = z.object({
  question: z.string().min(1),
  reason: z.string().min(1),
  priority: PrioritySchema,
  relatedField: z.string().default("General"),
});

export const AIExtractionSchema = z.object({
  projectType: z.string().min(1).default("general"),
  summary: z.string().min(1),
  confirmedRequirements: z.array(AIConfirmedItemSchema).default([]),
  unclearRequirements: z.array(AIUnclearItemSchema).default([]),
  missingInformation: z.array(AIMissingItemSchema).default([]),
  vagueTerms: z.array(AIVagueTermSchema).default([]),
  deliverables: z.array(z.string().min(1)).default([]),
  clientQuestions: z.array(AIClientQuestionSchema).default([]),
  improvementSuggestions: z.array(z.string().min(1)).default([]),
});

export type AIExtractionOutput = z.infer<typeof AIExtractionSchema>;
export type AnalyzeRequestInput = z.infer<typeof AnalyzeRequestSchema>;

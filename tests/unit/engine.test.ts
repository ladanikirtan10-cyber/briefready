import { describe, expect, it } from "vitest";
import { analyzeProjectRequest } from "@/lib/ai-engine";
import { maskSensitivePii } from "@/lib/pii-masker";
import { locateQuoteInSource, validateExtractedRequirements } from "@/lib/quote-validator";
import { AIExtractionSchema, AnalyzeRequestSchema } from "@/lib/schemas";
import { detectVagueTerms } from "@/lib/vague-terms";

describe("BriefReady Core Engine & Safety Gate", () => {
  it("1. Vague website request: flags vague wording, missing decisions, and marks brief fields 'To be confirmed.'", async () => {
    const res = await analyzeProjectRequest({
      requestText: "Build a modern website quickly.",
    });

    expect(res.detectedProjectType).toBe("website");
    expect(res.vagueTerms.some((v) => v.term.toLowerCase() === "modern")).toBe(true);
    expect(res.vagueTerms.some((v) => v.term.toLowerCase() === "quickly")).toBe(true);
    expect(res.missingInformation.length).toBeGreaterThanOrEqual(4);
    expect(res.clientQuestions.length).toBeGreaterThanOrEqual(4);
    expect(res.clientQuestions.length).toBeLessThanOrEqual(7);
    expect(res.briefMarkdown).toContain("To be confirmed.");
  });

  it("2. Clearly defined website request: extracts confirmed facts with exact verified quotes", async () => {
    const input =
      "We need a 5-page website with Home, About, Services, Pricing, and Contact pages, plus a contact form. We will send all copy and photos by March 25, 2027. Fixed budget of $4,500. Hosted on Vercel with 2 revisions included.";
    const res = await analyzeProjectRequest({
      requestText: input,
      projectType: "website",
    });

    expect(res.detectedProjectType).toBe("website");
    expect(res.confirmedRequirements.length).toBeGreaterThanOrEqual(2);
    for (const conf of res.confirmedRequirements) {
      expect(input.toLowerCase()).toContain(conf.evidence.toLowerCase());
      expect(["verified_exact", "verified_fuzzy"]).toContain(conf.validationStatus);
    }
    expect(res.datesDetected.some((d) => d.parsedDateISO === "2027-03-25")).toBe(true);
  });

  it("3. E-commerce request: detects e-commerce type and surfaces missing payment/shipping/inventory decisions", async () => {
    const res = await analyzeProjectRequest({
      requestText:
        "Create an attractive e-commerce website for our skincare brand. Customers should browse products, add to cart, and pay online.",
    });

    expect(res.detectedProjectType).toBe("ecommerce");
    const missingFields = res.missingInformation.map((m) => m.field.toLowerCase());
    expect(missingFields.some((f) => f.includes("payment"))).toBe(true);
    expect(missingFields.some((f) => f.includes("shipping"))).toBe(true);
    expect(missingFields.some((f) => f.includes("inventory"))).toBe(true);
  });

  it("4. Mobile application request: detects mobile_app and checks platforms/auth/backend/store", async () => {
    const res = await analyzeProjectRequest({
      requestText:
        "I need an app for my fitness coaching business. Clients log workouts and message me directly on iOS and Android with push notifications.",
    });

    expect(res.detectedProjectType).toBe("mobile_app");
    expect(res.confirmedRequirements.some((c) => /ios/i.test(c.requirement))).toBe(true);
    expect(
      res.missingInformation.some((m) => /authentication|backend|store/i.test(m.field))
    ).toBe(true);
  });

  it("5. Request with no deadline: flags Target Launch Date as critical missing information", async () => {
    const res = await analyzeProjectRequest({
      requestText:
        "We need a 5-page website with a contact form and menu showcase. Fixed budget of $3,000.",
    });

    expect(
      res.missingInformation.some(
        (m) => m.priority === "critical" && /launch date|deadline/i.test(m.field)
      )
    ).toBe(true);
  });

  it("6. Request containing contradictory statements: flags contradiction in unclear & warnings", async () => {
    const res = await analyzeProjectRequest({
      requestText:
        "Build an iOS only fitness app, and make sure it launches on Android too. Budget is $5k, actually budget is $18k.",
    });

    expect(
      res.unclearRequirements.some((u) => /contradiction/i.test(u.requirement))
    ).toBe(true);
    expect(res.meta.warnings.some((w) => /contradictory|multiple budget/i.test(w))).toBe(
      true
    );
  });

  it("7. Request with negation: Safety Gate blocks negated features from being confirmed as positive scope", async () => {
    const original =
      "We need a bakery website with a contact form. We don't need a blog or user login right now.";

    const aiSpoof = AIExtractionSchema.parse({
      projectType: "website",
      summary: "Bakery website",
      confirmedRequirements: [
        {
          requirement: "Contact form",
          evidence: "contact form",
          category: "Functional",
          status: "confirmed",
        },
        {
          requirement: "User login system",
          evidence: "user login",
          category: "Functional",
          status: "confirmed",
        },
      ],
      unclearRequirements: [],
      missingInformation: [],
      vagueTerms: [],
      deliverables: ["Contact form"],
      clientQuestions: [],
    });

    const validated = validateExtractedRequirements(original, aiSpoof);
    expect(validated.confirmedRequirements).toHaveLength(1);
    expect(validated.confirmedRequirements[0].requirement).toBe("Contact form");

    const flaggedLogin = validated.unclearRequirements.find((u) =>
      u.requirement.includes("User login")
    );
    expect(flaggedLogin).toBeDefined();
    expect(flaggedLogin?.validationStatus).toBe("negation_flagged");
  });

  it("8. Empty request: rejected cleanly by Zod request validator", () => {
    const parsed = AnalyzeRequestSchema.safeParse({ requestText: "   " });
    expect(parsed.success).toBe(false);
  });

  it("9. Very long request: >12,000 chars rejected; 4,500-char valid request processed cleanly", async () => {
    const tooLong = "a".repeat(12005);
    const rejected = AnalyzeRequestSchema.safeParse({ requestText: tooLong });
    expect(rejected.success).toBe(false);

    const validLong = `Build a business website with a contact form. ${"We need clear product documentation. ".repeat(100)}`;
    const accepted = AnalyzeRequestSchema.safeParse({ requestText: validLong });
    expect(accepted.success).toBe(true);

    const res = await analyzeProjectRequest({ requestText: validLong });
    expect(res.detectedProjectType).toBe("website");
  });

  it("10. Malformed AI output: rejected by Zod and safely falls back without crashing", async () => {
    const res = await analyzeProjectRequest({
      requestText: "Build a website with a contact form.",
      providers: {
        gemini: async () => {
          // Simulate malformed object that fails AIExtractionSchema
          return {
            model: "mock-gemini",
            output: AIExtractionSchema.parse({ invalid: true }),
          };
        },
        openai: async () => {
          throw new Error("OpenAI malformed JSON");
        },
      },
    });

    expect(res.meta.isFallback).toBe(true);
    expect(res.meta.provider).toBe("deterministic_fallback");
    expect(res.confirmedRequirements.length).toBeGreaterThanOrEqual(1);
  });

  it("11. AI provider timeout: Gemini timeout automatically falls back to OpenAI backup", async () => {
    const res = await analyzeProjectRequest({
      requestText: "Need a bakery website with menu section and contact form.",
      providers: {
        gemini: async () => {
          throw new Error("The operation was aborted due to timeout");
        },
        openai: async () => ({
          model: "gpt-4o-mini-mock",
          output: AIExtractionSchema.parse({
            projectType: "website",
            summary: "Bakery website with menu and contact form.",
            confirmedRequirements: [
              {
                requirement: "Menu section",
                evidence: "menu section",
                category: "Functional",
                status: "confirmed",
              },
            ],
            unclearRequirements: [],
            missingInformation: [],
            vagueTerms: [],
            deliverables: ["Menu section"],
            clientQuestions: [],
          }),
        }),
      },
    });

    expect(res.meta.isFallback).toBe(false);
    expect(res.meta.provider).toBe("openai");
    expect(res.meta.warnings[0]).toContain("OpenAI fallback");
    expect(res.confirmedRequirements[0].validationStatus).toBe("verified_exact");
  });

  it("12. Both providers unavailable: deterministic fallback activates and explicitly identifies itself", async () => {
    const res = await analyzeProjectRequest({
      requestText: "Make a simple dashboard for managing everything quickly.",
      providers: {
        gemini: async () => {
          throw new Error("503 Service Unavailable");
        },
        openai: async () => {
          throw new Error("429 Quota Exceeded");
        },
      },
    });

    expect(res.meta.isFallback).toBe(true);
    expect(res.meta.provider).toBe("deterministic_fallback");
    expect(res.meta.fallbackReason).toContain("AI providers unavailable");
    expect(res.vagueTerms.some((v) => v.term.toLowerCase() === "simple")).toBe(true);
    expect(res.vagueTerms.some((v) => v.term.toLowerCase() === "everything")).toBe(true);
  });

  it("13. Safety Gate rejects fabricated AI quotations that do not exist in the source text", () => {
    const original = "Hi, we need a bakery website with a contact form.";
    const fabricated = AIExtractionSchema.parse({
      projectType: "website",
      summary: "Bakery site",
      confirmedRequirements: [
        {
          requirement: "Online payment integration with Stripe",
          evidence: "Stripe checkout integration",
          category: "Functional",
          status: "confirmed",
        },
      ],
      unclearRequirements: [],
      missingInformation: [],
      vagueTerms: [],
      deliverables: [],
      clientQuestions: [],
    });

    const validated = validateExtractedRequirements(original, fabricated);
    expect(validated.confirmedRequirements).toHaveLength(0);
    expect(validated.unclearRequirements[0].validationStatus).toBe("unverified_quote");
  });

  it("14. Contextual vague-term detection & PII masking work accurately", () => {
    const contextual = detectVagueTerms(
      "We want a modern style like Linear.app and a simple 3-field contact form."
    );
    expect(contextual.some((v) => v.term.toLowerCase() === "modern")).toBe(false);
    expect(contextual.some((v) => v.term.toLowerCase() === "simple")).toBe(false);

    const masked = maskSensitivePii(
      "Reach me at founder@bakery.in or +91 98765 43210. Budget around 15k."
    );
    expect(masked.maskedCount).toBe(2);
    expect(masked.maskedText).toContain("[EMAIL_REDACTED]");
    expect(masked.maskedText).toContain("[PHONE_REDACTED]");
    expect(masked.maskedText).toContain("15k");

    const fuzzy = locateQuoteInSource(
      "It should show our menu and have a contact form.",
      "show our menu"
    );
    expect(fuzzy.found).toBe(true);
    expect(fuzzy.method).toBe("exact");
  });
});

import { hashPassword } from "@/lib/auth";
import { buildProjectBrief } from "@/lib/brief-builder";
import {
  ActivityRecord,
  AIUsageLogRecord,
  ProjectRecord,
  SystemErrorRecord,
  UserRole,
} from "@/lib/saas-types";

export interface StoredUserRecord {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  role: UserRole;
  isActive: boolean;
  isDemo: boolean;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface PersistedDatabaseState {
  users: StoredUserRecord[];
  projects: ProjectRecord[];
  aiUsageLogs: AIUsageLogRecord[];
  activityLogs: ActivityRecord[];
  systemErrors: SystemErrorRecord[];
}

export const DEMO_ACCOUNTS = {
  client: {
    id: "usr-demo-client-1",
    email: "client@demo.briefready.io",
    name: "Maya Patel",
    role: "client" as UserRole,
  },
  freelancer: {
    id: "usr-demo-freelancer-1",
    email: "freelancer@demo.briefready.io",
    name: "Arjun Mehta",
    role: "freelancer" as UserRole,
  },
  admin: {
    id: "usr-demo-admin-1",
    email: "admin@demo.briefready.io",
    name: "Elena Vance",
    role: "admin" as UserRole,
  },
};

export function createInitialSeedState(): PersistedDatabaseState {
  const now = Date.now();
  const iso = (offsetMinutes: number) =>
    new Date(now - offsetMinutes * 60_000).toISOString();

  // Default password for demo accounts (only used in demo environment)
  const demoPasswordHash = hashPassword("BriefReadyDemo#2026");

  const users: StoredUserRecord[] = [
    {
      ...DEMO_ACCOUNTS.client,
      passwordHash: demoPasswordHash,
      isActive: true,
      isDemo: true,
      createdAt: iso(1440 * 12),
      lastLoginAt: iso(35),
    },
    {
      ...DEMO_ACCOUNTS.freelancer,
      passwordHash: demoPasswordHash,
      isActive: true,
      isDemo: true,
      createdAt: iso(1440 * 18),
      lastLoginAt: iso(18),
    },
    {
      ...DEMO_ACCOUNTS.admin,
      passwordHash: demoPasswordHash,
      isActive: true,
      isDemo: true,
      createdAt: iso(1440 * 30),
      lastLoginAt: iso(10),
    },
    {
      id: "usr-demo-client-2",
      email: "operations@velvetcrumb.co",
      name: "Rohan Desai",
      passwordHash: demoPasswordHash,
      role: "client",
      isActive: true,
      isDemo: true,
      createdAt: iso(1440 * 8),
      lastLoginAt: iso(240),
    },
    {
      id: "usr-demo-freelancer-2",
      email: "nina.chen@studioforma.dev",
      name: "Nina Chen",
      passwordHash: demoPasswordHash,
      role: "freelancer",
      isActive: false,
      isDemo: true,
      createdAt: iso(1440 * 6),
      lastLoginAt: iso(1440 * 3),
    },
  ];

  const bakeryConfirmed = [
    {
      id: "conf-bakery-1",
      requirement: "Bakery showcase website",
      evidence: "website for our bakery",
      category: "Scope",
      status: "confirmed" as const,
      validationStatus: "verified_exact" as const,
      approvalStatus: "approved" as const,
      source: "rule" as const,
    },
    {
      id: "conf-bakery-2",
      requirement: "Menu showcase section",
      evidence: "show our menu",
      category: "Functional",
      status: "confirmed" as const,
      validationStatus: "verified_exact" as const,
      approvalStatus: "approved" as const,
      source: "rule" as const,
    },
    {
      id: "conf-bakery-3",
      requirement: "Contact inquiry form",
      evidence: "have a contact form",
      category: "Functional",
      status: "confirmed" as const,
      validationStatus: "verified_exact" as const,
      approvalStatus: "approved" as const,
      source: "rule" as const,
    },
    {
      id: "conf-bakery-4",
      requirement: "Client supplies photos and brand logo",
      evidence: "We'll send photos and our logo",
      category: "Responsibilities",
      status: "confirmed" as const,
      validationStatus: "verified_exact" as const,
      approvalStatus: "approved" as const,
      source: "rule" as const,
    },
  ];

  const bakeryUnclear = [
    {
      id: "unc-bakery-1",
      requirement: "Visual style direction",
      evidence: "modern website",
      reason: "No design reference websites, typography preferences, or colour palette specified.",
      suggestedQuestion: "Can you share 2–3 reference websites whose visual style fits your bakery?",
      status: "unclear" as const,
      validationStatus: "verified_exact" as const,
      approvalStatus: "pending_review" as const,
      source: "rule" as const,
    },
    {
      id: "unc-bakery-2",
      requirement: "Delivery schedule",
      evidence: "quickly",
      reason: '"Quickly" does not establish an explicit calendar target date.',
      suggestedQuestion: "What exact calendar date do you need the bakery website live?",
      status: "unclear" as const,
      validationStatus: "verified_exact" as const,
      approvalStatus: "pending_review" as const,
      source: "rule" as const,
    },
  ];

  const bakeryMissing = [
    {
      id: "mis-bakery-1",
      field: "Exact Page List / Sitemap",
      reason: "Confirm whether you need Home, Menu, About, Catering, and Contact pages.",
      priority: "critical" as const,
      suggestedQuestion: "Which exact pages do you want included in the navigation?",
      category: "Scope",
      source: "checklist" as const,
    },
    {
      id: "mis-bakery-2",
      field: "Written Copy Ownership",
      reason: "Photos and logo are confirmed, but text copywriting responsibility is unstated.",
      priority: "important" as const,
      suggestedQuestion: "Will your team write the menu descriptions and About copy?",
      category: "Responsibilities",
      source: "checklist" as const,
    },
  ];

  const bakeryDeliverables = [
    {
      id: "del-bakery-1",
      name: "Responsive Bakery Website Layout",
      description: 'Derived from confirmed scope: "website for our bakery"',
      status: "completed" as const,
      relatedRequirement: "Bakery showcase website",
    },
    {
      id: "del-bakery-2",
      name: "Interactive Menu Section",
      description: 'Derived from confirmed scope: "show our menu"',
      status: "pending" as const,
      relatedRequirement: "Menu showcase section",
    },
    {
      id: "del-bakery-3",
      name: "Contact Inquiry Form & Routing",
      description: 'Derived from confirmed scope: "have a contact form"',
      status: "pending" as const,
      relatedRequirement: "Contact inquiry form",
    },
  ];

  const bakeryBuilt = buildProjectBrief({
    projectType: "website",
    summary:
      "Bakery showcase website featuring a digital menu, contact form, and client-supplied photography and logo.",
    confirmedRequirements: bakeryConfirmed,
    unclearRequirements: bakeryUnclear,
    missingInformation: bakeryMissing,
    deliverables: bakeryDeliverables,
    datesDetected: [],
  });

  const skincareConfirmed = [
    {
      id: "conf-skin-1",
      requirement: "E-commerce storefront for handmade skincare",
      evidence: "e-commerce website for our handmade skincare brand",
      category: "Scope",
      status: "confirmed" as const,
      validationStatus: "verified_exact" as const,
      approvalStatus: "approved" as const,
      source: "rule" as const,
    },
    {
      id: "conf-skin-2",
      requirement: "Skin-type product filtering, cart, and online payment",
      evidence: "browse products by skin type, add to cart, and pay online",
      category: "Functional",
      status: "confirmed" as const,
      validationStatus: "verified_exact" as const,
      approvalStatus: "approved" as const,
      source: "rule" as const,
    },
    {
      id: "conf-skin-3",
      requirement: "Initial catalog of ~35 SKUs with size variants",
      evidence: "35 SKUs with size variants",
      category: "Scope",
      status: "confirmed" as const,
      validationStatus: "verified_exact" as const,
      approvalStatus: "approved" as const,
      source: "rule" as const,
    },
  ];

  const skincareDeliverables = [
    {
      id: "del-skin-1",
      name: "Skincare Storefront & Skin-Type Filters",
      description: "Catalog browsing grouped by skin type and size variants",
      status: "completed" as const,
      relatedRequirement: "Skin-type product filtering, cart, and online payment",
    },
    {
      id: "del-skin-2",
      name: "Cart & Online Checkout Flow",
      description: "Shopping bag drawer and online payment integration",
      status: "completed" as const,
      relatedRequirement: "Skin-type product filtering, cart, and online payment",
    },
  ];

  const skincareBuilt = buildProjectBrief({
    projectType: "ecommerce",
    summary:
      "Direct-to-consumer handmade skincare store with 35 SKUs, size variants, skin-type filtering, cart, and online payments.",
    confirmedRequirements: skincareConfirmed,
    unclearRequirements: [],
    missingInformation: [],
    deliverables: skincareDeliverables,
    datesDetected: [],
  });

  const projects: ProjectRecord[] = [
    {
      id: "prj-demo-bakery",
      title: "Velvet Crumb Bakery Website",
      category: "website",
      description:
        "Hi, we need a modern website for our bakery quickly. It should show our menu and have a contact form. We'll send photos and our logo by Friday. Budget around 15k. We don't need a blog or user login right now.",
      desiredDeadline: "Next month (exact date TBD)",
      budgetRange: "Around 15k (currency TBD)",
      attachmentName: "bakery-brand-notes.pdf",
      status: "clarification_needed",
      progress: 45,
      clientId: DEMO_ACCOUNTS.client.id,
      clientName: DEMO_ACCOUNTS.client.name,
      freelancerId: DEMO_ACCOUNTS.freelancer.id,
      freelancerName: DEMO_ACCOUNTS.freelancer.name,
      isDemo: true,
      createdAt: iso(1440 * 3),
      updatedAt: iso(42),
      brief: {
        id: "brief-demo-bakery",
        summary:
          "Bakery showcase website featuring a digital menu, contact form, and client-supplied photography and logo.",
        detectedProjectType: "website",
        completenessScore: 52,
        originalInput:
          "Hi, we need a modern website for our bakery quickly. It should show our menu and have a contact form. We'll send photos and our logo by Friday. Budget around 15k. We don't need a blog or user login right now.",
        confirmedRequirements: bakeryConfirmed,
        unclearRequirements: bakeryUnclear,
        missingInformation: bakeryMissing,
        vagueTerms: [
          {
            id: "vague-modern",
            term: "modern",
            evidence: "modern website",
            explanation: '"Modern" lacks concrete design references or typography preferences.',
            suggestedQuestion: "Can you share 2–3 bakery or hospitality websites you like?",
            category: "Visual Direction",
          },
          {
            id: "vague-quickly",
            term: "quickly",
            evidence: "bakery quickly",
            explanation: '"Quickly" does not establish an agreed launch date.',
            suggestedQuestion: "What exact calendar date must the website launch?",
            category: "Timeline",
          },
        ],
        datesDetected: [],
        briefHtml: bakeryBuilt.briefHtml,
        briefMarkdown: bakeryBuilt.briefMarkdown,
        provider: "deterministic_fallback",
        model: "briefready-seed-v1",
        isFallback: false,
        clientApproved: false,
        approvedAt: null,
        correctionRequestNote: null,
        improvementSuggestions: [
          "Lock the exact page list (Home, Menu, Catering, Contact) before visual wireframing.",
          "Clarify whether '15k' is in INR or USD and whether hosting/domain renewal is separate.",
          "Confirm who writes menu item descriptions and allergen notes.",
        ],
        updatedAt: iso(42),
      },
      deliverables: bakeryDeliverables,
      questions: [
        {
          id: "q-demo-1",
          question: "What exact calendar date do you need the bakery website live?",
          reason: '"Quickly" cannot be scheduled into design and QA milestones.',
          priority: "critical",
          relatedField: "Target Launch Date",
          answered: false,
          answerText: null,
          answeredAt: null,
          answeredByName: null,
        },
        {
          id: "q-demo-2",
          question: "Which exact pages do you want included (e.g., Home, Menu, About, Contact)?",
          reason: "Page count determines template design and copy layout effort.",
          priority: "critical",
          relatedField: "Exact Page List / Sitemap",
          answered: false,
          answerText: null,
          answeredAt: null,
          answeredByName: null,
        },
        {
          id: "q-demo-3",
          question: "Which currency applies to 'around 15k', and is it a fixed cap?",
          reason: "Prevents mismatch in scope and payment terms.",
          priority: "important",
          relatedField: "Approved Budget",
          answered: true,
          answerText: "INR 15,000 fixed for v1 static site; domain already purchased.",
          answeredAt: iso(120),
          answeredByName: DEMO_ACCOUNTS.client.name,
        },
      ],
      messages: [
        {
          id: "msg-demo-1",
          projectId: "prj-demo-bakery",
          senderId: DEMO_ACCOUNTS.client.id,
          senderName: DEMO_ACCOUNTS.client.name,
          senderRole: "client",
          body: "Hi Arjun! Excited to get our bakery site started. Let me know what details you need first.",
          createdAt: iso(180),
        },
        {
          id: "msg-demo-2",
          projectId: "prj-demo-bakery",
          senderId: DEMO_ACCOUNTS.freelancer.id,
          senderName: DEMO_ACCOUNTS.freelancer.name,
          senderRole: "freelancer",
          body: "Hi Maya! I ran your request through BriefReady and posted 2 critical questions on launch date and page list under Clarifications.",
          createdAt: iso(90),
        },
      ],
    },
    {
      id: "prj-demo-skincare",
      title: "Botanica Skincare Storefront",
      category: "ecommerce",
      description:
        "Looking to create an attractive e-commerce website for our handmade skincare brand. Customers should browse products by skin type, add to cart, and pay online. Launch before March 20, 2027. Around 35 SKUs with size variants.",
      desiredDeadline: "2027-03-20",
      budgetRange: "$3,500 – $4,500",
      attachmentName: "sku-catalog-sample.csv",
      status: "approved",
      progress: 82,
      clientId: DEMO_ACCOUNTS.client.id,
      clientName: DEMO_ACCOUNTS.client.name,
      freelancerId: DEMO_ACCOUNTS.freelancer.id,
      freelancerName: DEMO_ACCOUNTS.freelancer.name,
      isDemo: true,
      createdAt: iso(1440 * 7),
      updatedAt: iso(15),
      brief: {
        id: "brief-demo-skincare",
        summary:
          "Direct-to-consumer handmade skincare store with 35 SKUs, size variants, skin-type filtering, cart, and online payments.",
        detectedProjectType: "ecommerce",
        completenessScore: 88,
        originalInput:
          "Looking to create an attractive e-commerce website for our handmade skincare brand. Customers should browse products by skin type, add to cart, and pay online. Launch before March 20, 2027. Around 35 SKUs with size variants.",
        confirmedRequirements: skincareConfirmed,
        unclearRequirements: [],
        missingInformation: [],
        vagueTerms: [],
        datesDetected: [
          {
            rawText: "March 20, 2027",
            parsedDateISO: "2027-03-20",
            isAmbiguous: false,
            context: "Concrete date reference parsed",
          },
        ],
        briefHtml: skincareBuilt.briefHtml,
        briefMarkdown: skincareBuilt.briefMarkdown,
        provider: "gemini",
        model: "gemini-2.5-flash",
        isFallback: false,
        clientApproved: true,
        approvedAt: iso(240),
        correctionRequestNote: null,
        improvementSuggestions: [
          "Confirm automated shipping tax rules per state before checkout QA.",
        ],
        updatedAt: iso(15),
      },
      deliverables: skincareDeliverables,
      questions: [
        {
          id: "q-skin-1",
          question: "Which payment gateway should checkout integrate (Stripe or Razorpay)?",
          reason: "Gateway selection determines webhook and payout setup.",
          priority: "critical",
          relatedField: "Payment Gateway",
          answered: true,
          answerText: "Stripe for international cards and Apple Pay.",
          answeredAt: iso(400),
          answeredByName: DEMO_ACCOUNTS.client.name,
        },
      ],
      messages: [
        {
          id: "msg-skin-1",
          projectId: "prj-demo-skincare",
          senderId: DEMO_ACCOUNTS.client.id,
          senderName: DEMO_ACCOUNTS.client.name,
          senderRole: "client",
          body: "Brief looks solid — approved from our side!",
          createdAt: iso(240),
        },
      ],
    },
    {
      id: "prj-demo-fitness",
      title: "PulseCoach Mobile App",
      category: "mobile_app",
      description:
        "I need an app for my fitness coaching business. Clients log workouts, track daily steps, and message me directly on iOS and Android with push notifications. Do not include video calling in v1.",
      desiredDeadline: null,
      budgetRange: "$6,000",
      attachmentName: null,
      status: "brief_ready",
      progress: 30,
      clientId: "usr-demo-client-2",
      clientName: "Rohan Desai",
      freelancerId: DEMO_ACCOUNTS.freelancer.id,
      freelancerName: DEMO_ACCOUNTS.freelancer.name,
      isDemo: true,
      createdAt: iso(1440 * 2),
      updatedAt: iso(65),
      brief: null,
      deliverables: [
        {
          id: "del-fit-1",
          name: "Workout & Step Tracker",
          description: "Daily workout logging and step counter screen",
          status: "pending",
          relatedRequirement: "Workout & daily step tracking",
        },
      ],
      questions: [
        {
          id: "q-fit-1",
          question: "How should clients sign in (email/password, phone OTP, or Apple/Google)?",
          reason: "Authentication flow impacts backend schema and App Store review.",
          priority: "critical",
          relatedField: "Authentication & User Roles",
          answered: false,
          answerText: null,
          answeredAt: null,
          answeredByName: null,
        },
      ],
      messages: [],
    },
  ];

  const aiUsageLogs: AIUsageLogRecord[] = [
    {
      id: "ai-log-1",
      userId: DEMO_ACCOUNTS.freelancer.id,
      userRole: "freelancer",
      isDemo: true,
      provider: "gemini",
      model: "gemini-2.5-flash",
      success: true,
      isFallback: false,
      durationMs: 1120,
      errorMessage: null,
      createdAt: iso(300),
    },
    {
      id: "ai-log-2",
      userId: DEMO_ACCOUNTS.client.id,
      userRole: "client",
      isDemo: true,
      provider: "gemini",
      model: "gemini-2.5-flash",
      success: true,
      isFallback: false,
      durationMs: 980,
      errorMessage: null,
      createdAt: iso(180),
    },
    {
      id: "ai-log-3",
      userId: DEMO_ACCOUNTS.freelancer.id,
      userRole: "freelancer",
      isDemo: true,
      provider: "deterministic_fallback",
      model: "briefready-deterministic-rules-v1",
      success: false,
      isFallback: true,
      durationMs: 18,
      errorMessage: "Gemini provider timed out during upstream spike; recovered via deterministic rules.",
      createdAt: iso(95),
    },
  ];

  const activityLogs: ActivityRecord[] = [
    {
      id: "act-1",
      projectId: "prj-demo-skincare",
      projectTitle: "Botanica Skincare Storefront",
      actorId: DEMO_ACCOUNTS.client.id,
      actorName: DEMO_ACCOUNTS.client.name,
      actorRole: "client",
      action: "Approved project brief",
      detail: "Explicitly approved v1 scope with 35 SKUs and March 20, 2027 target launch.",
      isDemo: true,
      createdAt: iso(240),
    },
    {
      id: "act-2",
      projectId: "prj-demo-bakery",
      projectTitle: "Velvet Crumb Bakery Website",
      actorId: DEMO_ACCOUNTS.client.id,
      actorName: DEMO_ACCOUNTS.client.name,
      actorRole: "client",
      action: "Answered clarification question",
      detail: "Confirmed INR 15,000 fixed budget for v1 static site.",
      isDemo: true,
      createdAt: iso(120),
    },
    {
      id: "act-3",
      projectId: "prj-demo-bakery",
      projectTitle: "Velvet Crumb Bakery Website",
      actorId: DEMO_ACCOUNTS.freelancer.id,
      actorName: DEMO_ACCOUNTS.freelancer.name,
      actorRole: "freelancer",
      action: "Generated structured brief",
      detail: "Extracted 4 confirmed requirements and flagged 2 unclear terms for client review.",
      isDemo: true,
      createdAt: iso(90),
    },
  ];

  const systemErrors: SystemErrorRecord[] = [
    {
      id: "err-1",
      source: "ai-engine/gemini",
      message: "Sample transient timeout logged during earlier fallback verification.",
      createdAt: iso(95),
    },
  ];

  return {
    users,
    projects,
    aiUsageLogs,
    activityLogs,
    systemErrors,
  };
}

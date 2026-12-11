import { MissingDecision, ProjectType, ProjectTypeOption } from "./types";

export interface ChecklistRule {
  id: string;
  field: string;
  category: string;
  reason: string;
  priority: "critical" | "important" | "optional";
  suggestedQuestion: string;
  /** Regex matching text/confirmed requirements indicating this decision was already addressed concretely. */
  satisfiedBy: RegExp;
}

const SHARED_CORE_RULES: ChecklistRule[] = [
  {
    id: "deadline",
    field: "Target Launch Date & Milestones",
    category: "Timeline",
    reason: "Without an explicit calendar date, delivery expectations ('quickly', 'ASAP') cannot be scheduled.",
    priority: "critical",
    suggestedQuestion: "What exact target date do you need this live, and are there key review milestones along the way?",
    satisfiedBy: /\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{1,2}|\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b|\bby\s+(?:monday|tuesday|wednesday|thursday|friday|next\s+week|end\s+of\s+(?:month|week))|\bwithin\s+\d+\s+(?:days|weeks|months)\b/i,
  },
  {
    id: "budget",
    field: "Approved Budget & Currency",
    category: "Budget",
    reason: "An exact budget range and currency determine architecture, third-party tools, and scope depth.",
    priority: "critical",
    suggestedQuestion: "What is your confirmed budget range (including currency) for this initial release?",
    satisfiedBy: /(?:\$|₹|€|£|usd|inr|eur|gbp)\s*\d[\d,.]*k?|\b\d[\d,.]*\s*(?:usd|inr|eur|gbp|dollars|rupees)\b|\bfixed\s+budget\s+of\b/i,
  },
  {
    id: "content_ownership",
    field: "Copywriting & Media Asset Ownership",
    category: "Responsibilities",
    reason: "Unclear responsibility for text copy, photography, and branding is a top cause of project delays.",
    priority: "important",
    suggestedQuestion: "Who will provide the written copy, logo, and final photos/media — your team or ours?",
    satisfiedBy: /\b(?:we(?:'ll| will)?\s+(?:send|provide|supply|share)|client\s+(?:sends|provides))\s+(?:all\s+)?(?:copy|text|content|photos|images|logo|descriptions|assets)\b.*\b(?:copy|text|descriptions)\b/i,
  },
  {
    id: "definition_of_done",
    field: "Revision Rounds & Definition of Done",
    category: "Acceptance",
    reason: "Undefined revision limits and sign-off criteria lead to endless post-delivery tweaks.",
    priority: "optional",
    suggestedQuestion: "How many revision rounds should be included, and what criteria confirm final sign-off?",
    satisfiedBy: /\b(?:\d+\s+revisions?|revision\s+rounds?|acceptance\s+criteria|definition\s+of\s+done|sign[- ]?off)\b/i,
  },
];

const PROJECT_CHECKLISTS: Record<ProjectType, ChecklistRule[]> = {
  website: [
    {
      id: "pages_sitemap",
      field: "Exact Page List / Sitemap",
      category: "Scope",
      reason: "Knowing every required page (e.g., Home, About, Menu, Services, Contact) bounds design and build effort.",
      priority: "critical",
      suggestedQuestion: "Which exact pages or sections do you need on the website?",
      satisfiedBy: /\b\d+\s+pages?\b|\bpages?:\s*[a-z, ]+|\b(?:home|landing|about|services|pricing|menu|contact|faq)\b.*\b(?:home|about|services|pricing|contact)\b/i,
    },
    {
      id: "visual_reference",
      field: "Visual Style & Brand Guidelines",
      category: "Design",
      reason: "Subjective words like 'modern' need concrete visual references, colour palettes, or brand kits.",
      priority: "important",
      suggestedQuestion: "Can you share 2–3 reference websites you like and confirm whether you have brand colours/fonts?",
      satisfiedBy: /\b(?:brand\s+guidelines|figma\s+(?:file|design)|style\s+guide|reference\s+sites?|inspired\s+by\s+https?:)\b/i,
    },
    {
      id: "hosting_domain",
      field: "Domain, Hosting & Form Routing",
      category: "Technical",
      reason: "Deployment targets, DNS access, and where contact form submissions go must be established early.",
      priority: "important",
      suggestedQuestion: "Do you already own a domain and hosting account, and which email/CRM should receive form submissions?",
      satisfiedBy: /\b(?:domain\s+owned|host(?:ed|ing)\s+on\s+(?:vercel|netlify|aws|cloudflare|godaddy)|send\s+forms?\s+to)\b/i,
    },
    ...SHARED_CORE_RULES,
  ],
  ecommerce: [
    {
      id: "catalog_size",
      field: "Product Count, Categories & Variants",
      category: "Catalog",
      reason: "Product volume, SKU variants (size/colour), and data import format directly impact store setup time.",
      priority: "critical",
      suggestedQuestion: "How many products and variants will launch initially, and will you provide them in a spreadsheet/CSV?",
      satisfiedBy: /\b\d+\s+(?:products|skus|items)\b.*\bvariants?\b/i,
    },
    {
      id: "payment_gateways",
      field: "Payment Methods & Currency",
      category: "Checkout",
      reason: "Payment providers (Stripe, Razorpay, UPI, COD, PayPal) dictate integration work and compliance.",
      priority: "critical",
      suggestedQuestion: "Which payment methods and currencies must checkout support (e.g., Stripe, Razorpay, UPI, Cash on Delivery)?",
      satisfiedBy: /\b(?:stripe|razorpay|paypal|upi|apple\s+pay|shopify\s+payments|cash\s+on\s+delivery|cod)\b/i,
    },
    {
      id: "shipping_rules",
      field: "Shipping Zones, Rates & Fulfilment",
      category: "Logistics",
      reason: "Flat-rate vs live carrier shipping, local pickup, and tax rules affect checkout logic.",
      priority: "critical",
      suggestedQuestion: "Where will you ship, how should shipping rates be calculated (flat rate, free threshold, or carrier API), and do taxes apply?",
      satisfiedBy: /\b(?:flat[- ]rate\s+shipping|free\s+shipping\s+over|shiprocket|fedex|ups|dhl|shipping\s+zones\s+are)\b/i,
    },
    {
      id: "inventory_accounts",
      field: "Inventory Management & Customer Accounts",
      category: "Operations",
      reason: "Deciding between guest checkout vs user accounts and real-time stock tracking avoids late rework.",
      priority: "important",
      suggestedQuestion: "Do customers need accounts for order history, or is guest checkout enough? How will you manage stock?",
      satisfiedBy: /\b(?:guest\s+checkout|customer\s+accounts|shopify\s+admin|inventory\s+sync)\b/i,
    },
    ...SHARED_CORE_RULES,
  ],
  mobile_app: [
    {
      id: "target_platforms",
      field: "Target Platforms (iOS / Android)",
      category: "Platform",
      reason: "Supporting iOS, Android, or both determines framework choice, testing matrix, and store submissions.",
      priority: "critical",
      suggestedQuestion: "Does v1 need to launch on both iOS and Android, or start with a single platform?",
      satisfiedBy: /\b(?:ios\s+and\s+android|both\s+ios\s+and\s+android|iphone\s+and\s+android|react\s+native|flutter|ios\s+only|android\s+only)\b/i,
    },
    {
      id: "auth_roles",
      field: "Authentication & User Roles",
      category: "Security & Access",
      reason: "Login methods (email, OTP, Google/Apple Sign-In) and role permissions (admin vs client) shape backend design.",
      priority: "critical",
      suggestedQuestion: "How should users sign in (email/password, phone OTP, Google/Apple), and what distinct user roles exist?",
      satisfiedBy: /\b(?:otp|oauth|google\s+sign[- ]?in|apple\s+sign[- ]?in|email\s+and\s+password|role-based)\b/i,
    },
    {
      id: "backend_ownership",
      field: "Backend API & Database Ownership",
      category: "Architecture",
      reason: "Building a new backend vs connecting to an existing API dramatically changes scope and cost.",
      priority: "critical",
      suggestedQuestion: "Do you already have a backend API/database, or does the backend need to be built from scratch?",
      satisfiedBy: /\b(?:existing\s+api|rest\s+api\s+provided|firebase|supabase|backend\s+from\s+scratch)\b/i,
    },
    {
      id: "store_accounts",
      field: "App Store / Play Store Publishing",
      category: "Release",
      reason: "Apple Developer (\$99/yr) and Google Play developer accounts must be registered under the client's entity.",
      priority: "important",
      suggestedQuestion: "Do you already have Apple Developer and Google Play Console accounts ready for store submission?",
      satisfiedBy: /\b(?:app\s+store\s+account|play\s+store\s+account|apple\s+developer\s+account|testflight)\b/i,
    },
    ...SHARED_CORE_RULES,
  ],
  dashboard: [
    {
      id: "data_sources",
      field: "Data Sources & API Integrations",
      category: "Data",
      reason: "Dashboards depend on where live data lives (SQL DB, spreadsheets, third-party SaaS APIs).",
      priority: "critical",
      suggestedQuestion: "Where does the underlying data live today (database, CSVs, Stripe/CRM APIs), and are APIs ready?",
      satisfiedBy: /\b(?:postgres|mysql|mongodb|csv\s+upload|rest\s+api|graphql|webhook)\b/i,
    },
    {
      id: "roles_permissions",
      field: "User Roles & Access Permissions",
      category: "Security",
      reason: "Multi-role dashboards require row-level permissions and auditability.",
      priority: "critical",
      suggestedQuestion: "Who will log into the dashboard, and do different roles see different data or actions?",
      satisfiedBy: /\b(?:admin\s+only|role-based|rbac|viewer\s+and\s+editor)\b/i,
    },
    {
      id: "core_views",
      field: "Core Views, Metrics & Exports",
      category: "Scope",
      reason: "Listing exact KPIs, tables, filters, and export formats (CSV/PDF) bounds frontend work.",
      priority: "important",
      suggestedQuestion: "Which exact KPIs, charts, tables, and export formats (CSV/PDF) are needed in v1?",
      satisfiedBy: /\b(?:csv\s+export|pdf\s+export|kpis?:\s*)\b/i,
    },
    ...SHARED_CORE_RULES,
  ],
  general: [
    {
      id: "core_deliverables",
      field: "Specific Deliverables & Scope Boundaries",
      category: "Scope",
      reason: "Clear deliverables and explicit exclusions prevent scope misunderstandings.",
      priority: "critical",
      suggestedQuestion: "What exact screens, workflows, or deliverables must be completed for this project?",
      satisfiedBy: /\bdeliverables?:\s*\w+/i,
    },
    {
      id: "target_users",
      field: "Target Users & Roles",
      category: "Users",
      reason: "Understanding who uses the system determines permissions, UX, and onboarding.",
      priority: "important",
      suggestedQuestion: "Who are the primary users and will there be an admin/staff role?",
      satisfiedBy: /\b(?:admin\s+and\s+customer|b2b\s+buyers|internal\s+staff)\b/i,
    },
    ...SHARED_CORE_RULES,
  ],
};

export function inferProjectType(text: string, hint: ProjectTypeOption = "auto"): ProjectType {
  if (hint !== "auto") return hint;
  const lower = text.toLowerCase();

  if (
    /\b(e-?commerce|online\s+store|web\s*store|shopping\s+cart|add\s+to\s+cart|checkout|skus?|inventory\s+management|payment\s+gateway)\b/.test(
      lower
    )
  ) {
    return "ecommerce";
  }
  if (
    /\b(mobile\s+app|ios|android|app\s+store|play\s+store|push\s+notification|react\s+native|flutter|\bapp\b)\b/.test(
      lower
    ) &&
    !/\bweb\s*app\b|\bwebsite\b/.test(lower)
  ) {
    return "mobile_app";
  }
  if (
    /\b(dashboard|admin\s+panel|analytics|kpi|reporting\s+tool|crm|erp|internal\s+tool)\b/.test(
      lower
    )
  ) {
    return "dashboard";
  }
  if (/\b(website|web\s+site|landing\s+page|portfolio|menu|pages?|brochure\s+site)\b/.test(lower)) {
    return "website";
  }
  return "general";
}

/**
 * Evaluates a fixed checklist per project type so every Missing decision is explainable.
 */
export function evaluateMissingChecklist(
  projectType: ProjectType,
  rawText: string,
  confirmedTextCorpus: string
): MissingDecision[] {
  const rules = PROJECT_CHECKLISTS[projectType] ?? PROJECT_CHECKLISTS.general;
  const combined = `${rawText}\n${confirmedTextCorpus}`;
  const missing: MissingDecision[] = [];

  for (const rule of rules) {
    // Check if the request actually satisfied the rule cleanly
    const isAddressed = rule.satisfiedBy.test(combined);
    if (!isAddressed) {
      missing.push({
        id: `missing-${projectType}-${rule.id}`,
        field: rule.field,
        reason: rule.reason,
        priority: rule.priority,
        suggestedQuestion: rule.suggestedQuestion,
        category: rule.category,
        source: "checklist",
      });
    }
  }

  return missing;
}

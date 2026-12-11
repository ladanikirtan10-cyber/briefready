import { VagueTermFlag } from "./types";

interface VagueTermRule {
  term: string;
  category: string;
  explanation: string;
  suggestedQuestion: string;
  /** If this regex matches the surrounding 45-char window, the term is contextually qualified and not flagged. */
  contextualBypass?: RegExp;
}

const VAGUE_TERM_RULES: VagueTermRule[] = [
  // Visual & Design (15)
  {
    term: "modern",
    category: "Visual Direction",
    explanation: '"Modern" can mean minimalist editorial, bold brutalist, or sleek corporate — it gives no concrete aesthetic direction.',
    suggestedQuestion: "Can you share 2–3 reference websites or apps whose visual style you like?",
    contextualBypass: /(?:like|such as|similar to|inspired by)\s+[A-Z0-9a-z.-]+/i,
  },
  {
    term: "attractive",
    category: "Visual Direction",
    explanation: '"Attractive" is subjective and does not specify colours, typography, imagery, or layout tone.',
    suggestedQuestion: "What brand mood, colour palette, or reference examples feel attractive to your target audience?",
  },
  {
    term: "sleek",
    category: "Visual Direction",
    explanation: '"Sleek" lacks measurable layout, animation, or visual hierarchy criteria.',
    suggestedQuestion: "Are there existing products or brand guidelines we should match for this sleek look?",
  },
  {
    term: "minimal",
    category: "Visual Direction",
    explanation: '"Minimal" could mean low text density, monochrome palette, or stripped-down features.',
    suggestedQuestion: "Do you want minimal visual styling, minimal features for v1, or both?",
  },
  {
    term: "minimalist",
    category: "Visual Direction",
    explanation: '"Minimalist" needs concrete visual references and content density expectations.',
    suggestedQuestion: "Can you share a minimalist site reference you want us to align with?",
  },
  {
    term: "clean",
    category: "Visual Direction",
    explanation: '"Clean" is open to interpretation without layout density or brand guidelines.',
    suggestedQuestion: "Do you have brand colours, fonts, or layout references that illustrate the clean look you expect?",
    contextualBypass: /clean\s+(?:url|slug|code|data|export)/i,
  },
  {
    term: "professional",
    category: "Visual Direction",
    explanation: '"Professional" varies widely between industries (e.g., legal vs creative studio).',
    suggestedQuestion: "Which competitor or industry websites feel appropriately professional for your customers?",
  },
  {
    term: "premium",
    category: "Visual Direction",
    explanation: '"Premium" often implies custom photography, bespoke motion, or editorial polish that affects budget.',
    suggestedQuestion: "What makes the experience feel premium to you — custom visuals, animations, or concierge features?",
  },
  {
    term: "nice",
    category: "Visual Direction",
    explanation: '"Nice" gives no actionable design or functional acceptance criteria.',
    suggestedQuestion: "Could you describe or link to an example of what you consider a great outcome?",
  },
  {
    term: "good",
    category: "Quality",
    explanation: '"Good" does not define measurable quality, design, or performance standards.',
    suggestedQuestion: "What specific criteria will tell you the final deliverable is ready for launch?",
    contextualBypass: /good\s+(?:morning|afternoon|evening|day)/i,
  },
  {
    term: "catchy",
    category: "Visual Direction",
    explanation: '"Catchy" does not clarify tone of voice, copywriting style, or visual hooks.',
    suggestedQuestion: "Will you provide the marketing copy, or do you need copywriting with specific brand tone?",
  },
  {
    term: "trendy",
    category: "Visual Direction",
    explanation: '"Trendy" shifts rapidly and may clash with accessibility or conversion goals.',
    suggestedQuestion: "Are there current visual trends (e.g., bold typography, editorial cards) you prefer or want to avoid?",
  },
  {
    term: "fresh",
    category: "Visual Direction",
    explanation: '"Fresh" does not state whether you are rebranding or updating existing assets.',
    suggestedQuestion: "Do you have an existing logo and brand kit, or should visual identity be created from scratch?",
  },
  {
    term: "stand out",
    category: "Visual Direction",
    explanation: '"Stand out" implies custom differentiation without specifying against which competitors.',
    suggestedQuestion: "Who are your top 2 competitors and what should feel noticeably different from them?",
  },
  {
    term: "pop",
    category: "Visual Direction",
    explanation: '"Pop" is subjective (high-contrast accents, motion, or large imagery).',
    suggestedQuestion: "Which elements on the page should draw the primary attention of visitors?",
  },

  // Timeline & Urgency (11)
  {
    term: "quickly",
    category: "Timeline",
    explanation: '"Quickly" gives no target launch date, milestone schedule, or review turnaround window.',
    suggestedQuestion: "What exact date do you need this live, and is there a hard event or launch tied to it?",
  },
  {
    term: "asap",
    category: "Timeline",
    explanation: '"ASAP" creates unspoken rush expectations without an agreed calendar deadline.',
    suggestedQuestion: "What is your ideal launch date and your absolute latest acceptable date?",
  },
  {
    term: "as soon as possible",
    category: "Timeline",
    explanation: '"As soon as possible" does not establish sprint priorities or client feedback turnaround.',
    suggestedQuestion: "What specific target date are you aiming for, and how quickly can you review drafts?",
  },
  {
    term: "urgent",
    category: "Timeline",
    explanation: '"Urgent" may require scope reduction (MVP) or rush pricing without an explicit target date.',
    suggestedQuestion: "If the timeline is tight, which features are mandatory for day one vs phase 2?",
  },
  {
    term: "soon",
    category: "Timeline",
    explanation: '"Soon" can mean next week to a client and next quarter to a developer.',
    suggestedQuestion: "Which calendar week or month are you targeting for the initial release?",
  },
  {
    term: "shortly",
    category: "Timeline",
    explanation: '"Shortly" leaves delivery milestones and launch readiness unscheduled.',
    suggestedQuestion: "When do you expect final content and assets to be ready, and when is launch?",
  },
  {
    term: "immediately",
    category: "Timeline",
    explanation: '"Immediately" does not clarify kickoff readiness, content availability, or approval turnaround.',
    suggestedQuestion: "Are all brand assets and requirements ready today for an immediate start, and what is the target finish date?",
  },
  {
    term: "fast",
    category: "Performance / Timeline",
    explanation: '"Fast" is ambiguous — it could refer to project delivery speed or runtime page-load performance.',
    suggestedQuestion: "By 'fast', do you mean a quick delivery schedule, fast page-load / checkout performance, or both?",
    contextualBypass: /fast\s+(?:api|cdn|response\s+time\s+under|under\s+\d+\s*ms)/i,
  },
  {
    term: "few weeks",
    category: "Timeline",
    explanation: '"A few weeks" leaves the exact duration and review checkpoints undefined.',
    suggestedQuestion: "Would a 2-week, 4-week, or 6-week delivery schedule align with your launch plans?",
  },
  {
    term: "few days",
    category: "Timeline",
    explanation: '"A few days" is tight for design, development, and QA without narrow scope agreement.',
    suggestedQuestion: "Which exact date do you need delivery by, and what minimal scope is required?",
  },
  {
    term: "couple of weeks",
    category: "Timeline",
    explanation: '"Couple of weeks" needs confirmation on kickoff date and content handoff.',
    suggestedQuestion: "If we start on a specific date, what is the target launch date two weeks out?",
  },

  // Scope & Ambiguous Boundaries (17)
  {
    term: "everything",
    category: "Scope",
    explanation: '"Everything" is open-ended and creates high risk of scope creep and disputed deliverables.',
    suggestedQuestion: "Could you list the top 5 workflows or tasks users must be able to complete in v1?",
  },
  {
    term: "all features",
    category: "Scope",
    explanation: '"All features" does not bound what is included in the initial release versus future phases.',
    suggestedQuestion: "Which exact features are essential for launch, and which can wait for a later phase?",
  },
  {
    term: "etc",
    category: "Scope",
    explanation: '"Etc." leaves unstated requirements hidden behind an ellipsis.',
    suggestedQuestion: "Beyond the items listed, are there any other specific pages or capabilities you expect included?",
  },
  {
    term: "and more",
    category: "Scope",
    explanation: '"And more" leaves additional deliverables undefined and impossible to estimate accurately.',
    suggestedQuestion: "Can you specify every additional item covered under 'and more' so nothing is missed?",
  },
  {
    term: "something like",
    category: "Scope",
    explanation: '"Something like [product]" leaves unclear which subset of that product’s features you actually need.',
    suggestedQuestion: "Which 3–4 core features from that reference product are must-haves for your version?",
  },
  {
    term: "like amazon",
    category: "Scope",
    explanation: 'Referencing a massive platform without feature limits implies enterprise-scale scope.',
    suggestedQuestion: "Which specific Amazon-style features (e.g., search filters, reviews, order tracking) do you actually need for v1?",
  },
  {
    term: "like uber",
    category: "Scope",
    explanation: 'Referencing Uber implies real-time GPS, two-sided apps, dispatch, and payments unless scoped down.',
    suggestedQuestion: "Do you need separate driver/customer apps and live GPS tracking, or a simpler booking flow?",
  },
  {
    term: "simple",
    category: "Complexity / Scope",
    explanation: '"Simple" often masks hidden complexity (authentication, admin panels, data workflows) unless defined.',
    suggestedQuestion: "What does 'simple' mean in terms of number of screens, user roles, and backend logic?",
    contextualBypass: /simple\s+(?:3-field|2-step|static|one-page|single-page)/i,
  },
  {
    term: "basic",
    category: "Complexity / Scope",
    explanation: '"Basic" varies between a static page and a full CRUD workflow.',
    suggestedQuestion: "Which exact capabilities must be included in this basic version?",
  },
  {
    term: "standard",
    category: "Complexity / Scope",
    explanation: '"Standard" assumes shared conventions that differ across agencies and clients.',
    suggestedQuestion: "Could you spell out the specific features you consider standard for this project?",
  },
  {
    term: "advanced",
    category: "Complexity / Scope",
    explanation: '"Advanced" indicates higher complexity without naming algorithms, integrations, or permissions.',
    suggestedQuestion: "Which specific advanced capabilities (e.g., role-based access, analytics exports, automations) are required?",
  },
  {
    term: "full-featured",
    category: "Scope",
    explanation: '"Full-featured" implies unlimited scope unless bounded by a concrete feature list.',
    suggestedQuestion: "Can we lock a prioritized feature checklist for v1 so estimates stay accurate?",
  },
  {
    term: "end-to-end",
    category: "Scope",
    explanation: '"End-to-end" can include discovery, branding, copy, backend, deployment, and maintenance.',
    suggestedQuestion: "Does end-to-end include copywriting, branding, hosting setup, and post-launch support?",
  },
  {
    term: "few pages",
    category: "Scope",
    explanation: '"A few pages" does not specify the sitemap or whether pages need custom layouts or CMS.',
    suggestedQuestion: "Which exact pages do you need (e.g., Home, About, Services, Pricing, Contact)?",
  },
  {
    term: "some features",
    category: "Scope",
    explanation: '"Some features" leaves functional scope completely unspecified.',
    suggestedQuestion: "Can you list the exact interactive features users need on the site or app?",
  },
  {
    term: "flexible",
    category: "Architecture / Scope",
    explanation: '"Flexible" may require a CMS, configurable schemas, or plugin architecture instead of static templates.',
    suggestedQuestion: "What parts of the product do you need to edit or configure yourself after launch?",
  },
  {
    term: "all-in-one",
    category: "Scope",
    explanation: '"All-in-one" bundles multiple subsystems without defining boundaries.',
    suggestedQuestion: "Which specific modules must be built into v1 vs integrated via existing tools?",
  },

  // UX & Behaviour (11)
  {
    term: "user-friendly",
    category: "UX / Usability",
    explanation: '"User-friendly" does not specify target user personas, accessibility standards, or core flows.',
    suggestedQuestion: "Who are the primary users, and which workflow should take the fewest steps?",
  },
  {
    term: "intuitive",
    category: "UX / Usability",
    explanation: '"Intuitive" depends on user familiarity and does not define onboarding or navigation structure.',
    suggestedQuestion: "What user roles will use this daily, and do they need guided onboarding?",
  },
  {
    term: "easy to use",
    category: "UX / Usability",
    explanation: '"Easy to use" lacks measurable UX tasks or admin workflow requirements.',
    suggestedQuestion: "Which daily tasks should non-technical staff or customers be able to complete without training?",
  },
  {
    term: "smooth",
    category: "UX / Motion",
    explanation: '"Smooth" could mean micro-animations, zero-reload navigation, or fewer checkout steps.',
    suggestedQuestion: "Are you looking for animated transitions, a single-page checkout flow, or performance targets?",
  },
  {
    term: "seamless",
    category: "Integration / UX",
    explanation: '"Seamless" often implies third-party sync (CRM, ERP, auth) without naming the systems.',
    suggestedQuestion: "Which existing tools or accounts need to connect seamlessly with this build?",
  },
  {
    term: "interactive",
    category: "UX / Functionality",
    explanation: '"Interactive" can range from hover states to custom calculators, maps, or real-time charts.',
    suggestedQuestion: "What specific interactive widgets or user actions should be built?",
  },
  {
    term: "dynamic",
    category: "Functionality",
    explanation: '"Dynamic" usually requires a database, CMS, or live filtering rather than static pages.',
    suggestedQuestion: "Which content or data needs to update dynamically, and who will manage it?",
  },
  {
    term: "responsive",
    category: "Compatibility",
    explanation: '"Responsive" is baseline for web, but does not confirm tablet/mobile breakpoints or native app needs.',
    suggestedQuestion: "Should mobile users get the exact same workflows as desktop, or a streamlined mobile view?",
  },
  {
    term: "engaging",
    category: "UX / Content",
    explanation: '"Engaging" leaves open whether you need gamification, video, interactive storytelling, or notifications.',
    suggestedQuestion: "What specific engagement features (notifications, streaks, comments, rich media) are in scope?",
  },
  {
    term: "smart",
    category: "Functionality",
    explanation: '"Smart" may imply automated rules, personalization, or AI recommendations.',
    suggestedQuestion: "What automated or personalized behaviour do you expect from 'smart' features?",
  },
  {
    term: "ai-powered",
    category: "Functionality",
    explanation: '"AI-powered" does not specify model capabilities, latency, cost ownership, or human review.',
    suggestedQuestion: "What exact problem should AI solve here, and who owns the ongoing API usage costs?",
  },

  // Technical & Scale (7)
  {
    term: "scalable",
    category: "Architecture",
    explanation: '"Scalable" means very different architectures for 500 users vs 500,000 concurrent users.',
    suggestedQuestion: "What expected user volume or transaction load should we plan for in year one?",
  },
  {
    term: "robust",
    category: "Reliability",
    explanation: '"Robust" does not specify uptime SLAs, offline tolerance, error recovery, or automated testing.',
    suggestedQuestion: "Are there specific reliability, backup, or compliance requirements we must meet?",
  },
  {
    term: "secure",
    category: "Security",
    explanation: '"Secure" could mean standard HTTPS/auth or compliance like GDPR, HIPAA, or PCI-DSS.',
    suggestedQuestion: "Beyond standard authentication and HTTPS, are there compliance or audit requirements?",
    contextualBypass: /(?:SOC2|HIPAA|PCI-DSS|GDPR|OAuth2|2FA)/i,
  },
  {
    term: "high-converting",
    category: "Business Goal",
    explanation: '"High-converting" requires analytics tracking, A/B testing, or persuasive copywriting ownership.',
    suggestedQuestion: "What conversion action matters most, and will you provide conversion copy and analytics setup?",
  },
  {
    term: "next-gen",
    category: "Visual / Tech",
    explanation: '"Next-gen" is marketing language that hides concrete tech stack or feature expectations.',
    suggestedQuestion: "Which specific capabilities or design innovations define 'next-gen' for your project?",
  },
  {
    term: "world-class",
    category: "Quality",
    explanation: '"World-class" implies bespoke design, QA, and performance tuning without measurable targets.',
    suggestedQuestion: "Which benchmark products represent your quality bar, and what budget supports that scope?",
  },
  {
    term: "viral",
    category: "Growth",
    explanation: '"Viral" implies referral mechanics or social sharing flows that must be explicitly designed.',
    suggestedQuestion: "Do you want referral links, social share cards, or invite loops built into v1?",
  },

  // Budget & Pricing (6)
  {
    term: "around",
    category: "Budget / Estimate",
    explanation: '"Around [amount]" leaves currency, taxes, and whether it is a hard cap or flexible range unclear.',
    suggestedQuestion: "Is that budget figure a firm ceiling, and which currency and tax rules apply?",
    contextualBypass: /around\s+(?:the\s+clock|the\s+world|here|midnight|noon)/i,
  },
  {
    term: "approx",
    category: "Budget / Estimate",
    explanation: '"Approx" leaves acceptable variance on budget, counts, or timeline unconfirmed.',
    suggestedQuestion: "What is the exact upper limit or confirmed count so we can scope accurately?",
  },
  {
    term: "approximately",
    category: "Budget / Estimate",
    explanation: '"Approximately" creates ambiguity around hard scope limits or maximum budget.',
    suggestedQuestion: "Could you confirm the exact number or maximum range for planning purposes?",
  },
  {
    term: "affordable",
    category: "Budget",
    explanation: '"Affordable" gives no numeric budget range to calibrate design/engineering depth.',
    suggestedQuestion: "What numeric budget range are you comfortable investing for this first version?",
  },
  {
    term: "cheap",
    category: "Budget",
    explanation: '"Cheap" conflicts with custom engineering unless scope is strictly constrained to templates.',
    suggestedQuestion: "What is your target budget range, and would a template-based MVP meet your goals?",
  },
  {
    term: "reasonable",
    category: "Budget",
    explanation: '"Reasonable" varies dramatically by market and does not establish an approved budget range.',
    suggestedQuestion: "Could you share a rough numeric budget range so we propose the right approach?",
  },
];

/**
 * Scans the input text for vague terms using contextual bypass rules so concrete usages aren't falsely flagged.
 */
export function detectVagueTerms(text: string): VagueTermFlag[] {
  const flags: VagueTermFlag[] = [];
  const seenTerms = new Set<string>();

  for (const rule of VAGUE_TERM_RULES) {
    const escaped = rule.term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(`\\b${escaped}\\b`, "gi");
    let match: RegExpExecArray | null;

    while ((match = regex.exec(text)) !== null) {
      const start = match.index;
      const end = start + match[0].length;
      const windowStart = Math.max(0, start - 20);
      const windowEnd = Math.min(text.length, end + 40);
      const contextWindow = text.slice(windowStart, windowEnd);

      if (rule.contextualBypass && rule.contextualBypass.test(contextWindow)) {
        continue;
      }

      const normalizedKey = rule.term.toLowerCase();
      if (seenTerms.has(normalizedKey)) {
        break;
      }
      seenTerms.add(normalizedKey);

      // Extract surrounding phrase for clearer evidence
      const phraseStart = Math.max(0, text.lastIndexOf(" ", Math.max(0, start - 12)) + 1);
      const nextSpace = text.indexOf(" ", Math.min(text.length, end + 14));
      const phraseEnd = nextSpace === -1 ? text.length : nextSpace;
      const phraseEvidence = text.slice(phraseStart, phraseEnd).replace(/^[,.;:!?]+|[,.;:!?]+$/g, "");

      flags.push({
        id: `vague-${normalizedKey.replace(/\s+/g, "-")}`,
        term: match[0],
        evidence: phraseEvidence || match[0],
        explanation: rule.explanation,
        suggestedQuestion: rule.suggestedQuestion,
        category: rule.category,
        matchRange: { start, end },
      });
      break;
    }
  }

  return flags;
}

export const VAGUE_TERM_COUNT = VAGUE_TERM_RULES.length;

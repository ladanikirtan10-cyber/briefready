import {
  ConfirmedRequirement,
  DeliverableItem,
  ExtractedDateInfo,
  MissingDecision,
  ProjectType,
  UnclearRequirement,
} from "./types";

const PROJECT_TYPE_LABELS: Record<ProjectType, string> = {
  website: "Website",
  ecommerce: "E-Commerce Platform",
  mobile_app: "Mobile Application",
  dashboard: "Dashboard / Internal Tool",
  general: "Digital Product",
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function splitConfirmedByCategory(confirmed: ConfirmedRequirement[]) {
  const scope: ConfirmedRequirement[] = [];
  const functional: ConfirmedRequirement[] = [];
  const technical: ConfirmedRequirement[] = [];
  const timeline: ConfirmedRequirement[] = [];
  const responsibilities: ConfirmedRequirement[] = [];
  const acceptance: ConfirmedRequirement[] = [];

  for (const item of confirmed) {
    const cat = `${item.category} ${item.requirement}`.toLowerCase();
    if (/timeline|deadline|launch|date|delivery/.test(cat)) {
      timeline.push(item);
    } else if (/responsib|client|content|photo|logo|copy|asset/.test(cat)) {
      responsibilities.push(item);
    } else if (/tech|platform|ios|android|hosting|api|security|browser|performance/.test(cat)) {
      technical.push(item);
    } else if (/done|acceptance|revision|sign[- ]?off/.test(cat)) {
      acceptance.push(item);
    } else if (/feature|form|menu|cart|checkout|auth|notification|search|filter|workout|message|functional/.test(cat)) {
      functional.push(item);
    } else {
      scope.push(item);
    }
  }

  return { scope, functional, technical, timeline, responsibilities, acceptance };
}

export interface BuiltBriefDocuments {
  briefHtml: string;
  briefMarkdown: string;
}

/**
 * Deterministic Brief Builder: builds the 11-section draft brief strictly from Confirmed requirements
 * and marks any unestablished field explicitly as "To be confirmed."
 */
export function buildProjectBrief(params: {
  projectType: ProjectType;
  summary: string;
  confirmedRequirements: ConfirmedRequirement[];
  unclearRequirements: UnclearRequirement[];
  missingInformation: MissingDecision[];
  deliverables: DeliverableItem[];
  datesDetected: ExtractedDateInfo[];
}): BuiltBriefDocuments {
  const typeLabel = PROJECT_TYPE_LABELS[params.projectType];
  const buckets = splitConfirmedByCategory(params.confirmedRequirements);
  const concreteDates = params.datesDetected.filter((d) => !d.isAmbiguous && d.parsedDateISO);

  const overviewText =
    params.summary ||
    `${typeLabel} scoping brief compiled strictly from verified client statements.`;

  const confirmedScopeLines =
    buckets.scope.length > 0
      ? buckets.scope.map((c) => `${c.requirement} (Evidence: "${c.evidence}")`)
      : ["To be confirmed."];

  const functionalLines =
    buckets.functional.length > 0
      ? buckets.functional.map((c) => `${c.requirement} (Evidence: "${c.evidence}")`)
      : ["To be confirmed."];

  const deliverableLines =
    params.deliverables.length > 0
      ? params.deliverables.map((d) => `${d.name}${d.description ? ` — ${d.description}` : ""}`)
      : ["To be confirmed."];

  const technicalLines =
    buckets.technical.length > 0
      ? buckets.technical.map((c) => `${c.requirement} (Evidence: "${c.evidence}")`)
      : ["To be confirmed."];

  const timelineLines =
    buckets.timeline.length > 0 || concreteDates.length > 0
      ? [
          ...buckets.timeline.map((c) => `${c.requirement} (Evidence: "${c.evidence}")`),
          ...concreteDates.map((d) => `Target date reference: "${d.rawText}" (${d.parsedDateISO})`),
        ]
      : ["To be confirmed."];

  const responsibilityLines =
    buckets.responsibilities.length > 0
      ? buckets.responsibilities.map((c) => `${c.requirement} (Evidence: "${c.evidence}")`)
      : ["To be confirmed."];

  const unresolvedLines =
    params.missingInformation.length > 0
      ? params.missingInformation.map(
          (m) => `[${m.priority.toUpperCase()}] ${m.field}: To be confirmed.`
        )
      : ["No unresolved critical checklist decisions detected."];

  const assumptionLines =
    params.unclearRequirements.length > 0
      ? params.unclearRequirements.map(
          (u) => `${u.requirement} ("${u.evidence}") — ${u.reason} (Requires client confirmation)`
        )
      : ["No unverified assumptions requiring approval."];

  const doneLines =
    buckets.acceptance.length > 0
      ? buckets.acceptance.map((c) => `${c.requirement} (Evidence: "${c.evidence}")`)
      : ["To be confirmed."];

  const sections = [
    { title: "1. Project Overview", items: [overviewText] },
    {
      title: "2. Project Objectives",
      items:
        params.confirmedRequirements.length > 0
          ? [
              `Deliver a ${typeLabel.toLowerCase()} aligned strictly with the client's confirmed requirements while resolving open scope questions before build starts.`,
            ]
          : ["To be confirmed."],
    },
    { title: "3. Confirmed Scope", items: confirmedScopeLines },
    { title: "4. Functional Requirements", items: functionalLines },
    { title: "5. Deliverables", items: deliverableLines },
    { title: "6. Technical Constraints", items: technicalLines },
    { title: "7. Timeline & Deadlines", items: timelineLines },
    { title: "8. Client Responsibilities", items: responsibilityLines },
    { title: "9. Unresolved Decisions", items: unresolvedLines },
    { title: "10. Assumptions Requiring Approval", items: assumptionLines },
    { title: "11. Definition of Done", items: doneLines },
  ];

  const briefMarkdown = [
    `# Draft Project Brief — ${typeLabel}`,
    `_Status: Draft for review · Built strictly from verified quotations_`,
    "",
    ...sections.flatMap((s) => [
      `## ${s.title}`,
      ...s.items.map((item) => (s.items.length === 1 && !item.startsWith("[") && s.title.startsWith("1.") ? item : `- ${item}`)),
      "",
    ]),
  ].join("\n");

  const briefHtml = [
    `<h1>Draft Project Brief — ${escapeHtml(typeLabel)}</h1>`,
    `<p><em>Status: Draft for review. Unstated or ambiguous items remain marked "To be confirmed."</em></p>`,
    ...sections.map((s) => {
      const listHtml =
        s.items.length === 1 && (s.title.startsWith("1.") || s.title.startsWith("2."))
          ? `<p>${escapeHtml(s.items[0])}</p>`
          : `<ul>${s.items.map((i) => `<li>${escapeHtml(i)}</li>`).join("")}</ul>`;
      return `<h2>${escapeHtml(s.title)}</h2>${listHtml}`;
    }),
  ].join("");

  return { briefHtml, briefMarkdown };
}

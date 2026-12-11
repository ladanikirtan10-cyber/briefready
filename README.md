# BriefReady

**From vague requests to crystal-clear project briefs.**

Built by **Team IDEONIX** (Kirtan Ladani, Divya Akbari, Kavya Kansagara, Dhwani Padaliya) for **TryHackingMe Hackathon — Round 2**.

BriefReady helps freelancers, small agencies, and student developers turn incomplete WhatsApp, email, and chat requests into honest, structured project briefs—separating **Confirmed** facts, **Unclear** wording, and **Missing** scoping decisions without inventing unstated requirements.

---

## Core Architecture & Safety Gate

1. **Rule Pre-Scan**: Context-aware detection across 65+ vague terms (`modern`, `quickly`, `ASAP`, `simple`, `everything`, `around 15k`, etc.), `chrono-node` date parsing, and optional client-side PII masking (`maskSensitivePii`).
2. **Server-Side AI Extraction**: Primary **Google Gemini** (`GEMINI_API_KEY`) with automatic **OpenAI** fallback (`OPENAI_API_KEY`) and strict **Zod** schema validation (`AIExtractionSchema`) with retry-once on malformed JSON.
3. **Deterministic Fallback**: If both AI providers fail, time out, or are unconfigured, BriefReady activates `runDeterministicExtraction`, clearly marks the output as a fallback review, and keeps the entire workspace functional.
4. **Safety Gate (Quote Validator)**:
   - Every confirmed requirement's quotation is verified against the original request via normalized matching and **Fuse.js** fuzzy search (`locateQuoteInSource`).
   - Unverified quotes can **never** receive `confirmed` status—they are quarantined to `unclear` (`unverified_quote`) for human review.
   - Detects negations (`don't need`, `no`, `without`), conditionals (`maybe`, `phase 2`, `if budget allows`), and contradictory claims.
5. **Deterministic Brief Builder**: Generates an 11-section brief strictly from confirmed points; unestablished fields explicitly read **"To be confirmed."**

---

## Completed Round 2 Features

- **Editorial Landing Page (`/`)**: Animated vague-to-brief transformation hero, problem breakdown, 4-stage workflow + Safety Gate, interactive quote-tracing preview across 3 project types, and responsive mobile navigation (`prefers-reduced-motion` supported).
- **Direct-Access Workspace (`/workspace`)**: No login required. Paste raw client text or load 3 realistic examples (Business Website, E-Commerce Platform, Mobile Application) with input validation and optional email/phone masking.
- **Side-by-Side Click-to-Trace Review**: Selecting any Confirmed, Unclear, or Vague item highlights the exact client quotation in the sticky Original Client Request panel.
- **Human Approval & Editing Controls**: Approve, edit inline, or reclassify requirements between Confirmed and Unclear with explicit verification/approval badges.
- **Tiptap Rich-Text Brief Editor**: Edit all 11 sections in place with formatting toolbar, `"Sync from Review"`, auto-save to `localStorage`, one-click copy (Text & Markdown), and `.md` / `.html` / `.json` exports.
- **Deliverables Checklist**: Project-specific deliverables with completion progress bar, custom item creation, removal, copy, and `localStorage` persistence.
- **Prioritised Client Questions**: Deduplicated and grouped into **Critical**, **Important**, and **Optional**, with inline editing, answered toggle, single-question copy, and client-ready message copy.

---

## Tech Stack

- **Framework**: Next.js 16 (App Router), React 19, TypeScript
- **Styling & Motion**: Tailwind CSS v4, Framer Motion, Lucide React
- **AI & Validation**: Server-side Gemini REST & OpenAI REST adapters, Zod
- **Rules & Search**: Fuse.js, `chrono-node`, custom 65+ contextual vague-term dictionary
- **Rich-Text Editor**: Tiptap (`@tiptap/react`, `@tiptap/starter-kit`, `@tiptap/extension-placeholder`)
- **Persistence**: Browser `localStorage` (no server database or user accounts)
- **Testing**: Vitest (unit & integration) + Playwright (desktop & mobile E2E)

---

## Installation & Local Setup

```bash
git clone <your-github-repo-url>
cd briefready
npm install
cp .env.example .env.local
```

Add your server-side API keys in `.env.local` (leave blank to test deterministic fallback mode):

```env
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash
OPENAI_API_KEY=your_openai_api_key_here
OPENAI_MODEL=gpt-4o-mini
```

Run the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Build, Lint & Test

```bash
# Typecheck & production build
npx tsc --noEmit
npm run build

# ESLint
npm run lint

# Unit & integration tests (14 cases covering vague, clear, e-commerce, mobile, negation, contradiction, empty, long, malformed AI, timeout, fallback)
npm test

# End-to-end tests across Desktop Chrome & Pixel 5 Mobile
npm run test:e2e
```

---

## Changes from Round 1 Plan

- Added **Dashboard / Internal Tool** alongside Website, E-Commerce, Mobile App, and General project types, plus **Auto-detect** inference.
- Added **optional client-side email & phone masking** directly in the workspace input bar before external API calls.
- Expanded the **Tiptap Brief Editor** export pipeline to support formatted `.html` documents and full `.json` audit packages in addition to plain text and `.md` Markdown.
- Added interactive **human approval states** (`Awaiting human approval`, `Human approved`, `Human edited`) and **contradiction detection** inside the Safety Gate.

---

## Planned Round 3 Improvements

- **I1 · Client-reply merging**: Paste client follow-up messages and merge newly confirmed answers into the existing brief with change tracking.
- **I2 · Hinglish & informal chat input**: Native support for mixed Hindi-English phrases and fragmented WhatsApp chat threads.
- **I3 · Version history**: Store and compare brief revisions side-by-side showing which requirements changed and why.

---

## Deployment on Vercel

1. Push this repository to GitHub (`.env.local` is gitignored; `.env.example` provides placeholders).
2. Import the repository in the Vercel Dashboard or deploy via CLI:
   ```bash
   npx vercel --prod
   ```
3. Configure `GEMINI_API_KEY` and `OPENAI_API_KEY` in **Vercel Project Settings -> Environment Variables** (no `NEXT_PUBLIC_` prefix).
4. Verify `/`, `/workspace`, and `/api/health` in an incognito window with zero authentication required.

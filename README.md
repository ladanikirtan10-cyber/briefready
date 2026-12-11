# BriefReady

**Turn conversations into crystal-clear project briefs.**

BriefReady helps freelancers, clients, and teams transform unclear project requests into structured requirements, actionable deliverables, and professional project briefs—with verified evidence quotations, role-based portals, and client sign-off workflows.

---

## Platform Overview

- **Client Portal (`/client`)**: Submit new project requests (including vague or informal messages), track project progress, answer clarification questions linked directly to each requirement, request brief corrections, explicitly approve briefs, and message freelancers.
- **Freelancer Workspace (`/freelancer`)**: Analyse client conversations with Gemini AI + the BriefReady Safety Gate, inspect exact source quotations side by side, edit rich-text project briefs in Tiptap, manage filterable deliverables checklists, track client answers, and save briefs to projects.
- **Admin Portal (`/admin`)**: Monitor registered users, search and filter by role, activate/deactivate accounts, oversee projects, inspect AI request/fallback usage metrics, and view live non-hardcoded system health.
- **Instant Quick Analyser (`/workspace`)**: Direct access to BriefReady's standalone requirement analyser and rich-text brief editor.
- **Split-Screen Authentication (`/login`)**: Password-hashed login and account creation (`scrypt` + HMAC-SHA256 HTTP-only cookies) plus instant, isolated **Demo Access** buttons for Client, Freelancer, and Admin roles.

---

## Architecture & Security

1. **Authentication & RBAC (`src/lib/auth.ts`, `src/lib/api-auth.ts`)**:
   - Passwords hashed with Node `crypto.scryptSync` + per-user 16-byte random salt and verified with `crypto.timingSafeEqual`.
   - Signed HTTP-only `briefready_session` cookies enforced server-side in route layouts (`/client/layout.tsx`, `/freelancer/layout.tsx`, `/admin/layout.tsx`) and across every `/api/*` endpoint.
   - Demo accounts (`isDemo: true`) are strictly isolated from production registered accounts (`isDemo: false`).
   - Clients can access only their own projects; freelancers access assigned or unassigned requests in scope; admin endpoints strictly require the `admin` role.
2. **PostgreSQL & Resilient Fallback Storage (`src/db/schema.ts`, `src/lib/data/store.ts`)**:
   - Drizzle ORM schema + `pg` adapter for PostgreSQL (`DATABASE_URL`), automatically provisioning tables (`br_users`, `br_projects`, `br_ai_usage_logs`, `br_activity_logs`, `br_system_errors`) on startup.
   - When `DATABASE_URL` is not configured, falls back to isolated local/demo persistence and honestly reports `degraded` database status in `/api/health` and the Admin System Health dashboard.
3. **AI Engine & Safety Gate (`src/lib/ai-engine.ts`, `src/lib/quote-validator.ts`)**:
   - Server-side **Google Gemini** (`GEMINI_API_KEY`, configurable `GEMINI_MODEL`) with optional **OpenAI** fallback (`OPENAI_API_KEY`) and deterministic rule-based fallback (`runDeterministicExtraction`).
   - Zod schema validation (`AIExtractionSchema`), Fuse.js quotation verification, negation/conditional/contradiction detection, 65+ contextual vague-term rules, and `chrono-node` date extraction.
   - API keys are never exposed to frontend bundles, browser requests, or Admin UI screens.

---

## Environment Variables

Copy `.env.example` to `.env.local`:

```env
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash

# Optional secondary AI fallback
OPENAI_API_KEY=your_openai_api_key_here
OPENAI_MODEL=gpt-4o-mini

# Optional PostgreSQL connection string for persistent multi-user storage
DATABASE_URL=postgresql://user:password@host:5432/briefready?sslmode=require

# Session signing secret (32+ random characters for production)
SESSION_SECRET=replace_with_a_long_random_secret_at_least_32_chars
```

---

## Local Development & Verification

```bash
npm install
npm run dev
```

Run checks and tests:

```bash
# Lint & TypeScript
npm run lint
npx tsc --noEmit

# Unit, RBAC & Safety Gate tests (Vitest)
npm test

# Production build
npm run build

# End-to-end browser tests across Desktop Chrome & Mobile Pixel 5 (Playwright)
npm run test:e2e
```

---

## Vercel Deployment

1. Add `GEMINI_API_KEY`, `GEMINI_MODEL`, `SESSION_SECRET`, and (for persistent multi-user storage) `DATABASE_URL` in **Vercel Project Settings -> Environment Variables**.
2. Deploy from GitHub (`main`) or run `npx vercel --prod`.
3. Verify `/`, `/login`, `/client`, `/freelancer`, `/admin`, `/workspace`, and `/api/health` in an incognito browser window.

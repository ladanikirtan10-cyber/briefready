import fs from "node:fs";
import path from "node:path";
import { Pool } from "pg";
import {
  createInitialSeedState,
  PersistedDatabaseState,
  StoredUserRecord,
} from "@/db/seed-data";
import {
  ActivityRecord,
  AIUsageLogRecord,
  ProjectRecord,
  RealSystemHealth,
  SystemErrorRecord,
  UserRole,
} from "@/lib/saas-types";

const LOCAL_STORE_PATH = path.join(process.cwd(), ".briefready-data.json");

const globalForStore = globalThis as unknown as {
  __briefreadyMemoryStore?: PersistedDatabaseState;
  __briefreadyPgPool?: Pool;
  __briefreadyPgInitPromise?: Promise<void>;
};

function isVercelServerless(): boolean {
  return Boolean(process.env.VERCEL);
}

export function isPostgresConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0);
}

async function getPgPool(): Promise<Pool> {
  if (!globalForStore.__briefreadyPgPool) {
    globalForStore.__briefreadyPgPool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 5,
      ssl:
        process.env.DATABASE_URL?.includes("localhost") ||
        process.env.DATABASE_URL?.includes("127.0.0.1")
          ? undefined
          : { rejectUnauthorized: false },
    });
  }
  const pool = globalForStore.__briefreadyPgPool;

  if (!globalForStore.__briefreadyPgInitPromise) {
    globalForStore.__briefreadyPgInitPromise = (async () => {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS br_users (
          id TEXT PRIMARY KEY,
          email TEXT NOT NULL UNIQUE,
          name TEXT NOT NULL,
          password_hash TEXT NOT NULL,
          role TEXT NOT NULL,
          is_active BOOLEAN NOT NULL DEFAULT true,
          is_demo BOOLEAN NOT NULL DEFAULT false,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          last_login_at TIMESTAMPTZ
        );
        CREATE TABLE IF NOT EXISTS br_projects (
          id TEXT PRIMARY KEY,
          title TEXT NOT NULL,
          category TEXT NOT NULL,
          description TEXT NOT NULL,
          desired_deadline TEXT,
          budget_range TEXT,
          attachment_name TEXT,
          status TEXT NOT NULL DEFAULT 'pending_review',
          progress INTEGER NOT NULL DEFAULT 15,
          client_id TEXT NOT NULL,
          client_name TEXT NOT NULL,
          freelancer_id TEXT,
          freelancer_name TEXT,
          is_demo BOOLEAN NOT NULL DEFAULT false,
          brief_json JSONB,
          deliverables_json JSONB NOT NULL DEFAULT '[]'::jsonb,
          questions_json JSONB NOT NULL DEFAULT '[]'::jsonb,
          messages_json JSONB NOT NULL DEFAULT '[]'::jsonb,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
        CREATE TABLE IF NOT EXISTS br_ai_usage_logs (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          user_role TEXT NOT NULL,
          is_demo BOOLEAN NOT NULL DEFAULT false,
          provider TEXT NOT NULL,
          model TEXT NOT NULL,
          success BOOLEAN NOT NULL,
          is_fallback BOOLEAN NOT NULL DEFAULT false,
          duration_ms INTEGER NOT NULL DEFAULT 0,
          error_message TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
        CREATE TABLE IF NOT EXISTS br_activity_logs (
          id TEXT PRIMARY KEY,
          project_id TEXT,
          project_title TEXT,
          actor_id TEXT NOT NULL,
          actor_name TEXT NOT NULL,
          actor_role TEXT NOT NULL,
          action TEXT NOT NULL,
          detail TEXT NOT NULL,
          is_demo BOOLEAN NOT NULL DEFAULT false,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
        CREATE TABLE IF NOT EXISTS br_system_errors (
          id TEXT PRIMARY KEY,
          source TEXT NOT NULL,
          message TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);

      const { rows } = await pool.query<{ count: string }>(
        "SELECT COUNT(*)::text AS count FROM br_users"
      );
      if (Number(rows[0]?.count ?? "0") === 0) {
        const seed = createInitialSeedState();
        for (const u of seed.users) {
          await pool.query(
            `INSERT INTO br_users (id, email, name, password_hash, role, is_active, is_demo, created_at, last_login_at)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT (id) DO NOTHING`,
            [
              u.id,
              u.email,
              u.name,
              u.passwordHash,
              u.role,
              u.isActive,
              u.isDemo,
              u.createdAt,
              u.lastLoginAt,
            ]
          );
        }
        for (const p of seed.projects) {
          await pool.query(
            `INSERT INTO br_projects (id, title, category, description, desired_deadline, budget_range, attachment_name, status, progress, client_id, client_name, freelancer_id, freelancer_name, is_demo, brief_json, deliverables_json, questions_json, messages_json, created_at, updated_at)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20) ON CONFLICT (id) DO NOTHING`,
            [
              p.id,
              p.title,
              p.category,
              p.description,
              p.desiredDeadline,
              p.budgetRange,
              p.attachmentName,
              p.status,
              p.progress,
              p.clientId,
              p.clientName,
              p.freelancerId,
              p.freelancerName,
              p.isDemo,
              p.brief ? JSON.stringify(p.brief) : null,
              JSON.stringify(p.deliverables),
              JSON.stringify(p.questions),
              JSON.stringify(p.messages),
              p.createdAt,
              p.updatedAt,
            ]
          );
        }
        for (const l of seed.aiUsageLogs) {
          await pool.query(
            `INSERT INTO br_ai_usage_logs (id, user_id, user_role, is_demo, provider, model, success, is_fallback, duration_ms, error_message, created_at)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) ON CONFLICT (id) DO NOTHING`,
            [
              l.id,
              l.userId,
              l.userRole,
              l.isDemo,
              l.provider,
              l.model,
              l.success,
              l.isFallback,
              l.durationMs,
              l.errorMessage,
              l.createdAt,
            ]
          );
        }
        for (const a of seed.activityLogs) {
          await pool.query(
            `INSERT INTO br_activity_logs (id, project_id, project_title, actor_id, actor_name, actor_role, action, detail, is_demo, created_at)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) ON CONFLICT (id) DO NOTHING`,
            [
              a.id,
              a.projectId,
              a.projectTitle,
              a.actorId,
              a.actorName,
              a.actorRole,
              a.action,
              a.detail,
              a.isDemo,
              a.createdAt,
            ]
          );
        }
      }
    })();
  }

  await globalForStore.__briefreadyPgInitPromise;
  return pool;
}

function readLocalState(): PersistedDatabaseState {
  if (globalForStore.__briefreadyMemoryStore) {
    return globalForStore.__briefreadyMemoryStore;
  }

  if (!isVercelServerless()) {
    try {
      if (fs.existsSync(LOCAL_STORE_PATH)) {
        const raw = fs.readFileSync(LOCAL_STORE_PATH, "utf8");
        const parsed = JSON.parse(raw) as PersistedDatabaseState;
        globalForStore.__briefreadyMemoryStore = parsed;
        return parsed;
      }
    } catch {
      // Fall back to fresh seed
    }
  }

  const seeded = createInitialSeedState();
  globalForStore.__briefreadyMemoryStore = seeded;
  writeLocalState(seeded);
  return seeded;
}

function writeLocalState(state: PersistedDatabaseState): void {
  globalForStore.__briefreadyMemoryStore = state;
  if (!isVercelServerless()) {
    try {
      fs.writeFileSync(LOCAL_STORE_PATH, JSON.stringify(state, null, 2), "utf8");
    } catch {
      // Ignore read-only filesystem errors
    }
  }
}

// ============================================================================
// REPOSITORY OPERATIONS (PostgreSQL when DATABASE_URL set, otherwise local/memory)
// ============================================================================

export async function findUserByEmail(email: string): Promise<StoredUserRecord | null> {
  const normalized = email.trim().toLowerCase();
  if (isPostgresConfigured()) {
    const pool = await getPgPool();
    const { rows } = await pool.query(
      "SELECT id, email, name, password_hash, role, is_active, is_demo, created_at, last_login_at FROM br_users WHERE LOWER(email) = $1 LIMIT 1",
      [normalized]
    );
    if (!rows[0]) return null;
    const r = rows[0];
    return {
      id: r.id,
      email: r.email,
      name: r.name,
      passwordHash: r.password_hash,
      role: r.role as UserRole,
      isActive: Boolean(r.is_active),
      isDemo: Boolean(r.is_demo),
      createdAt: new Date(r.created_at).toISOString(),
      lastLoginAt: r.last_login_at ? new Date(r.last_login_at).toISOString() : null,
    };
  }
  const state = readLocalState();
  return state.users.find((u) => u.email.toLowerCase() === normalized) ?? null;
}

export async function findUserById(id: string): Promise<StoredUserRecord | null> {
  if (isPostgresConfigured()) {
    const pool = await getPgPool();
    const { rows } = await pool.query(
      "SELECT id, email, name, password_hash, role, is_active, is_demo, created_at, last_login_at FROM br_users WHERE id = $1 LIMIT 1",
      [id]
    );
    if (!rows[0]) return null;
    const r = rows[0];
    return {
      id: r.id,
      email: r.email,
      name: r.name,
      passwordHash: r.password_hash,
      role: r.role as UserRole,
      isActive: Boolean(r.is_active),
      isDemo: Boolean(r.is_demo),
      createdAt: new Date(r.created_at).toISOString(),
      lastLoginAt: r.last_login_at ? new Date(r.last_login_at).toISOString() : null,
    };
  }
  const state = readLocalState();
  return state.users.find((u) => u.id === id) ?? null;
}

export async function createUser(user: StoredUserRecord): Promise<StoredUserRecord> {
  if (isPostgresConfigured()) {
    const pool = await getPgPool();
    await pool.query(
      `INSERT INTO br_users (id, email, name, password_hash, role, is_active, is_demo, created_at, last_login_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [
        user.id,
        user.email.toLowerCase(),
        user.name,
        user.passwordHash,
        user.role,
        user.isActive,
        user.isDemo,
        user.createdAt,
        user.lastLoginAt,
      ]
    );
    return user;
  }
  const state = readLocalState();
  state.users.push({ ...user, email: user.email.toLowerCase() });
  writeLocalState(state);
  return user;
}

export async function updateUserLastLogin(userId: string): Promise<void> {
  const now = new Date().toISOString();
  if (isPostgresConfigured()) {
    const pool = await getPgPool();
    await pool.query("UPDATE br_users SET last_login_at = $1 WHERE id = $2", [now, userId]);
    return;
  }
  const state = readLocalState();
  const u = state.users.find((item) => item.id === userId);
  if (u) {
    u.lastLoginAt = now;
    writeLocalState(state);
  }
}

export async function listUsersScoped(isDemoScope: boolean): Promise<StoredUserRecord[]> {
  if (isPostgresConfigured()) {
    const pool = await getPgPool();
    const { rows } = await pool.query(
      "SELECT id, email, name, password_hash, role, is_active, is_demo, created_at, last_login_at FROM br_users WHERE is_demo = $1 ORDER BY created_at DESC",
      [isDemoScope]
    );
    return rows.map((r) => ({
      id: r.id,
      email: r.email,
      name: r.name,
      passwordHash: r.password_hash,
      role: r.role as UserRole,
      isActive: Boolean(r.is_active),
      isDemo: Boolean(r.is_demo),
      createdAt: new Date(r.created_at).toISOString(),
      lastLoginAt: r.last_login_at ? new Date(r.last_login_at).toISOString() : null,
    }));
  }
  const state = readLocalState();
  return state.users.filter((u) => u.isDemo === isDemoScope);
}

export async function setUserActiveStatus(
  userId: string,
  isActive: boolean,
  isDemoScope: boolean
): Promise<StoredUserRecord | null> {
  if (isPostgresConfigured()) {
    const pool = await getPgPool();
    const { rows } = await pool.query(
      `UPDATE br_users SET is_active = $1 WHERE id = $2 AND is_demo = $3
       RETURNING id, email, name, password_hash, role, is_active, is_demo, created_at, last_login_at`,
      [isActive, userId, isDemoScope]
    );
    if (!rows[0]) return null;
    const r = rows[0];
    return {
      id: r.id,
      email: r.email,
      name: r.name,
      passwordHash: r.password_hash,
      role: r.role as UserRole,
      isActive: Boolean(r.is_active),
      isDemo: Boolean(r.is_demo),
      createdAt: new Date(r.created_at).toISOString(),
      lastLoginAt: r.last_login_at ? new Date(r.last_login_at).toISOString() : null,
    };
  }
  const state = readLocalState();
  const u = state.users.find((item) => item.id === userId && item.isDemo === isDemoScope);
  if (!u) return null;
  u.isActive = isActive;
  writeLocalState(state);
  return u;
}

function mapPgProject(r: Record<string, unknown>): ProjectRecord {
  return {
    id: String(r.id),
    title: String(r.title),
    category: r.category as ProjectRecord["category"],
    description: String(r.description),
    desiredDeadline: r.desired_deadline ? String(r.desired_deadline) : null,
    budgetRange: r.budget_range ? String(r.budget_range) : null,
    attachmentName: r.attachment_name ? String(r.attachment_name) : null,
    status: r.status as ProjectRecord["status"],
    progress: Number(r.progress ?? 0),
    clientId: String(r.client_id),
    clientName: String(r.client_name),
    freelancerId: r.freelancer_id ? String(r.freelancer_id) : null,
    freelancerName: r.freelancer_name ? String(r.freelancer_name) : null,
    isDemo: Boolean(r.is_demo),
    brief: (r.brief_json as ProjectRecord["brief"]) ?? null,
    deliverables: (r.deliverables_json as ProjectRecord["deliverables"]) ?? [],
    questions: (r.questions_json as ProjectRecord["questions"]) ?? [],
    messages: (r.messages_json as ProjectRecord["messages"]) ?? [],
    createdAt: new Date(String(r.created_at)).toISOString(),
    updatedAt: new Date(String(r.updated_at)).toISOString(),
  };
}

export async function listProjectsForUser(user: {
  id: string;
  role: UserRole;
  isDemo: boolean;
}): Promise<ProjectRecord[]> {
  if (isPostgresConfigured()) {
    const pool = await getPgPool();
    let query = "SELECT * FROM br_projects WHERE is_demo = $1 ORDER BY updated_at DESC";
    let params: unknown[] = [user.isDemo];
    if (user.role === "client") {
      query =
        "SELECT * FROM br_projects WHERE is_demo = $1 AND client_id = $2 ORDER BY updated_at DESC";
      params = [user.isDemo, user.id];
    } else if (user.role === "freelancer") {
      query =
        "SELECT * FROM br_projects WHERE is_demo = $1 AND (freelancer_id = $2 OR freelancer_id IS NULL) ORDER BY updated_at DESC";
      params = [user.isDemo, user.id];
    }
    const { rows } = await pool.query(query, params);
    return rows.map(mapPgProject);
  }

  const state = readLocalState();
  const scoped = state.projects.filter((p) => p.isDemo === user.isDemo);
  if (user.role === "client") {
    return scoped
      .filter((p) => p.clientId === user.id)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }
  if (user.role === "freelancer") {
    return scoped
      .filter((p) => p.freelancerId === user.id || p.freelancerId === null)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }
  return scoped.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function getProjectByIdForUser(
  projectId: string,
  user: { id: string; role: UserRole; isDemo: boolean }
): Promise<ProjectRecord | null> {
  const list = await listProjectsForUser(user);
  return list.find((p) => p.id === projectId) ?? null;
}

export async function createProjectRecord(project: ProjectRecord): Promise<ProjectRecord> {
  if (isPostgresConfigured()) {
    const pool = await getPgPool();
    await pool.query(
      `INSERT INTO br_projects (id, title, category, description, desired_deadline, budget_range, attachment_name, status, progress, client_id, client_name, freelancer_id, freelancer_name, is_demo, brief_json, deliverables_json, questions_json, messages_json, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20)`,
      [
        project.id,
        project.title,
        project.category,
        project.description,
        project.desiredDeadline,
        project.budgetRange,
        project.attachmentName,
        project.status,
        project.progress,
        project.clientId,
        project.clientName,
        project.freelancerId,
        project.freelancerName,
        project.isDemo,
        project.brief ? JSON.stringify(project.brief) : null,
        JSON.stringify(project.deliverables),
        JSON.stringify(project.questions),
        JSON.stringify(project.messages),
        project.createdAt,
        project.updatedAt,
      ]
    );
    return project;
  }
  const state = readLocalState();
  state.projects.unshift(project);
  writeLocalState(state);
  return project;
}

export async function saveProjectRecord(project: ProjectRecord): Promise<ProjectRecord> {
  const updated: ProjectRecord = {
    ...project,
    updatedAt: new Date().toISOString(),
  };

  if (isPostgresConfigured()) {
    const pool = await getPgPool();
    await pool.query(
      `UPDATE br_projects
       SET title=$1, category=$2, description=$3, desired_deadline=$4, budget_range=$5,
           status=$6, progress=$7, freelancer_id=$8, freelancer_name=$9,
           brief_json=$10, deliverables_json=$11, questions_json=$12, messages_json=$13, updated_at=$14
       WHERE id=$15`,
      [
        updated.title,
        updated.category,
        updated.description,
        updated.desiredDeadline,
        updated.budgetRange,
        updated.status,
        updated.progress,
        updated.freelancerId,
        updated.freelancerName,
        updated.brief ? JSON.stringify(updated.brief) : null,
        JSON.stringify(updated.deliverables),
        JSON.stringify(updated.questions),
        JSON.stringify(updated.messages),
        updated.updatedAt,
        updated.id,
      ]
    );
    return updated;
  }

  const state = readLocalState();
  const idx = state.projects.findIndex((p) => p.id === updated.id);
  if (idx !== -1) {
    state.projects[idx] = updated;
    writeLocalState(state);
  }
  return updated;
}

export async function appendAIUsageLog(log: AIUsageLogRecord): Promise<void> {
  if (isPostgresConfigured()) {
    const pool = await getPgPool();
    await pool.query(
      `INSERT INTO br_ai_usage_logs (id, user_id, user_role, is_demo, provider, model, success, is_fallback, duration_ms, error_message, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
      [
        log.id,
        log.userId,
        log.userRole,
        log.isDemo,
        log.provider,
        log.model,
        log.success,
        log.isFallback,
        log.durationMs,
        log.errorMessage,
        log.createdAt,
      ]
    );
    return;
  }
  const state = readLocalState();
  state.aiUsageLogs.unshift(log);
  state.aiUsageLogs = state.aiUsageLogs.slice(0, 200);
  writeLocalState(state);
}

export async function listAIUsageLogs(isDemoScope: boolean): Promise<AIUsageLogRecord[]> {
  if (isPostgresConfigured()) {
    const pool = await getPgPool();
    const { rows } = await pool.query(
      "SELECT * FROM br_ai_usage_logs WHERE is_demo = $1 ORDER BY created_at DESC LIMIT 100",
      [isDemoScope]
    );
    return rows.map((r) => ({
      id: r.id,
      userId: r.user_id,
      userRole: r.user_role as UserRole,
      isDemo: Boolean(r.is_demo),
      provider: r.provider,
      model: r.model,
      success: Boolean(r.success),
      isFallback: Boolean(r.is_fallback),
      durationMs: Number(r.duration_ms ?? 0),
      errorMessage: r.error_message,
      createdAt: new Date(r.created_at).toISOString(),
    }));
  }
  const state = readLocalState();
  return state.aiUsageLogs.filter((l) => l.isDemo === isDemoScope);
}

export async function appendActivityLog(entry: ActivityRecord): Promise<void> {
  if (isPostgresConfigured()) {
    const pool = await getPgPool();
    await pool.query(
      `INSERT INTO br_activity_logs (id, project_id, project_title, actor_id, actor_name, actor_role, action, detail, is_demo, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [
        entry.id,
        entry.projectId,
        entry.projectTitle,
        entry.actorId,
        entry.actorName,
        entry.actorRole,
        entry.action,
        entry.detail,
        entry.isDemo,
        entry.createdAt,
      ]
    );
    return;
  }
  const state = readLocalState();
  state.activityLogs.unshift(entry);
  state.activityLogs = state.activityLogs.slice(0, 150);
  writeLocalState(state);
}

export async function listActivityLogs(isDemoScope: boolean): Promise<ActivityRecord[]> {
  if (isPostgresConfigured()) {
    const pool = await getPgPool();
    const { rows } = await pool.query(
      "SELECT * FROM br_activity_logs WHERE is_demo = $1 ORDER BY created_at DESC LIMIT 50",
      [isDemoScope]
    );
    return rows.map((r) => ({
      id: r.id,
      projectId: r.project_id,
      projectTitle: r.project_title,
      actorId: r.actor_id,
      actorName: r.actor_name,
      actorRole: r.actor_role as UserRole,
      action: r.action,
      detail: r.detail,
      isDemo: Boolean(r.is_demo),
      createdAt: new Date(r.created_at).toISOString(),
    }));
  }
  const state = readLocalState();
  return state.activityLogs.filter((a) => a.isDemo === isDemoScope);
}

export async function recordSystemError(source: string, message: string): Promise<void> {
  const err: SystemErrorRecord = {
    id: `err-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    source,
    message: message.slice(0, 300),
    createdAt: new Date().toISOString(),
  };

  if (isPostgresConfigured()) {
    try {
      const pool = await getPgPool();
      await pool.query(
        "INSERT INTO br_system_errors (id, source, message, created_at) VALUES ($1,$2,$3,$4)",
        [err.id, err.source, err.message, err.createdAt]
      );
      return;
    } catch {
      // ignore recursive DB logging failures
    }
  }
  const state = readLocalState();
  state.systemErrors.unshift(err);
  state.systemErrors = state.systemErrors.slice(0, 40);
  writeLocalState(state);
}

export async function getRealSystemHealth(): Promise<RealSystemHealth> {
  const geminiConfigured = Boolean(process.env.GEMINI_API_KEY);
  const openaiConfigured = Boolean(process.env.OPENAI_API_KEY);
  const prodSecret = Boolean(
    process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
  );

  let dbStatus: RealSystemHealth["database"]["status"] = "degraded";
  let dbMode: RealSystemHealth["database"]["mode"] = isVercelServerless()
    ? "serverless_memory_fallback"
    : "local_file_fallback";
  let dbDetail =
    "DATABASE_URL is not configured. Running isolated local/demo persistence; configure PostgreSQL for multi-instance production sync.";
  let recentErrors: SystemErrorRecord[] = [];

  if (isPostgresConfigured()) {
    dbMode = "postgresql";
    try {
      const pool = await getPgPool();
      await pool.query("SELECT 1");
      dbStatus = "connected";
      dbDetail = "PostgreSQL connection verified via live SELECT 1 health check.";
      const { rows } = await pool.query(
        "SELECT id, source, message, created_at FROM br_system_errors ORDER BY created_at DESC LIMIT 10"
      );
      recentErrors = rows.map((r) => ({
        id: r.id,
        source: r.source,
        message: r.message,
        createdAt: new Date(r.created_at).toISOString(),
      }));
    } catch (err) {
      dbStatus = "error";
      dbDetail = `PostgreSQL connection failed: ${
        err instanceof Error ? err.message : "Unknown error"
      }`;
    }
  } else {
    const state = readLocalState();
    recentErrors = state.systemErrors.slice(0, 10);
  }

  return {
    checkedAt: new Date().toISOString(),
    backend: {
      status: "operational",
      runtime: `Node.js ${process.version}`,
    },
    database: {
      configured: isPostgresConfigured(),
      mode: dbMode,
      status: dbStatus,
      detail: dbDetail,
    },
    auth: {
      productionSecretConfigured: prodSecret,
      status: prodSecret ? "configured" : "demo_fallback_secret",
      detail: prodSecret
        ? "HMAC-SHA256 session signing using configured SESSION_SECRET."
        : "SESSION_SECRET is not set; using local fallback signing key (configure SESSION_SECRET in production).",
    },
    aiProviders: {
      geminiConfigured,
      geminiModel: process.env.GEMINI_MODEL || "gemini-2.5-flash",
      openaiConfigured,
      openaiModel: process.env.OPENAI_MODEL || "gpt-4o-mini",
      status: geminiConfigured || openaiConfigured ? "configured" : "fallback_only",
      detail: geminiConfigured
        ? "Google Gemini API key configured server-side."
        : openaiConfigured
        ? "Gemini key missing; OpenAI fallback key configured."
        : "Neither GEMINI_API_KEY nor OPENAI_API_KEY is configured. Analysis runs in deterministic rule fallback mode.",
    },
    recentErrors,
  };
}

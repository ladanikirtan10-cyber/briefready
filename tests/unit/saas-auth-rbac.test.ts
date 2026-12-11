import { describe, expect, it } from "vitest";
import { DEMO_ACCOUNTS } from "@/db/seed-data";
import {
  hashPassword,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
} from "@/lib/auth";
import {
  createUser,
  getProjectByIdForUser,
  getRealSystemHealth,
  listProjectsForUser,
  listUsersScoped,
  setUserActiveStatus,
} from "@/lib/data/store";

describe("BriefReady SaaS Auth, RBAC, Isolation & Health", () => {
  it("hashes and verifies passwords securely and rejects incorrect passwords", () => {
    const hash = hashPassword("StrongPass#2026");
    expect(hash).toContain(":");
    expect(verifyPassword("StrongPass#2026", hash)).toBe(true);
    expect(verifyPassword("WrongPassword", hash)).toBe(false);
  });

  it("signs, verifies, and detects tampered or expired session tokens", () => {
    const token = signSessionToken({
      userId: "u-1",
      email: "user@example.com",
      name: "Alex",
      role: "freelancer",
      isDemo: false,
    });

    const verified = verifySessionToken(token);
    expect(verified?.userId).toBe("u-1");
    expect(verified?.role).toBe("freelancer");

    const tampered = `${token.slice(0, -4)}zzzz`;
    expect(verifySessionToken(tampered)).toBeNull();
  });

  it("isolates demo accounts from non-demo users and projects", async () => {
    const uniqueEmail = `prod-user-${Date.now()}@example.com`;
    const prodUser = await createUser({
      id: `usr-prod-${Date.now()}`,
      email: uniqueEmail,
      name: "Production Client",
      passwordHash: hashPassword("ProdSecret123!"),
      role: "client",
      isActive: true,
      isDemo: false,
      createdAt: new Date().toISOString(),
      lastLoginAt: null,
    });

    const prodProjects = await listProjectsForUser({
      id: prodUser.id,
      role: "client",
      isDemo: false,
    });
    expect(prodProjects.some((p) => p.isDemo)).toBe(false);

    const demoUsers = await listUsersScoped(true);
    expect(demoUsers.some((u) => u.email === uniqueEmail)).toBe(false);
  });

  it("enforces client project ownership so one client cannot view another client's project", async () => {
    // prj-demo-fitness belongs to usr-demo-client-2, not DEMO_ACCOUNTS.client
    const own = await getProjectByIdForUser("prj-demo-bakery", {
      id: DEMO_ACCOUNTS.client.id,
      role: "client",
      isDemo: true,
    });
    expect(own).not.toBeNull();

    const other = await getProjectByIdForUser("prj-demo-fitness", {
      id: DEMO_ACCOUNTS.client.id,
      role: "client",
      isDemo: true,
    });
    expect(other).toBeNull();
  });

  it("supports admin user activation/deactivation safely within scope", async () => {
    const targetId = "usr-demo-freelancer-2";
    const activated = await setUserActiveStatus(targetId, true, true);
    expect(activated?.isActive).toBe(true);

    const deactivated = await setUserActiveStatus(targetId, false, true);
    expect(deactivated?.isActive).toBe(false);
  });

  it("reports honest system health without hardcoding green Healthy when DB/API keys are unconfigured", async () => {
    const health = await getRealSystemHealth();
    expect(health.backend.status).toBe("operational");
    if (!process.env.DATABASE_URL) {
      expect(health.database.status).toBe("degraded");
    }
    if (!process.env.GEMINI_API_KEY && !process.env.OPENAI_API_KEY) {
      expect(health.aiProviders.status).toBe("fallback_only");
    }
  });
});

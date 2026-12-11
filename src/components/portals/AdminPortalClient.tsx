"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  LayoutDashboard,
  Users,
  UserCheck,
  FolderKanban,
  Cpu,
  Activity,
  Settings,
  Search,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  ShieldAlert,
} from "lucide-react";
import { ComingSoonSection } from "@/components/ComingSoonSection";
import { useToast } from "@/components/ToastProvider";
import {
  ActivityRecord,
  AIUsageLogRecord,
  ProjectRecord,
  RealSystemHealth,
  SafeUser,
} from "@/lib/saas-types";
import { PortalNavItem, PortalShell } from "./PortalShell";

interface AdminPortalClientProps {
  user: SafeUser;
  initialUsers: SafeUser[];
  initialProjects: ProjectRecord[];
  initialAiLogs: AIUsageLogRecord[];
  initialActivities: ActivityRecord[];
  initialHealth: RealSystemHealth;
}

export function AdminPortalClient({
  user,
  initialUsers,
  initialProjects,
  initialAiLogs,
  initialActivities,
  initialHealth,
}: AdminPortalClientProps) {
  const { toast } = useToast();
  const [activeNav, setActiveNav] = useState("dashboard");
  const [users, setUsers] = useState<SafeUser[]>(initialUsers);
  const [projects, setProjects] = useState<ProjectRecord[]>(initialProjects);
  const [aiLogs, setAiLogs] = useState<AIUsageLogRecord[]>(initialAiLogs);
  const [activities, setActivities] = useState<ActivityRecord[]>(initialActivities);
  const [health, setHealth] = useState<RealSystemHealth>(initialHealth);

  const [userSearch, setUserSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | "client" | "freelancer" | "admin">("all");
  const [togglingUserId, setTogglingUserId] = useState<string | null>(null);
  const [refreshingHealth, setRefreshingHealth] = useState(false);

  const totalClients = users.filter((u) => u.role === "client").length;
  const totalBriefs = projects.filter((p) => Boolean(p.brief)).length;
  const totalAiRequests = aiLogs.length;
  const failedAiRequests = aiLogs.filter((l) => !l.success || l.isFallback).length;
  const successfulAiRequests = totalAiRequests - failedAiRequests;
  const errorRate =
    totalAiRequests > 0 ? Math.round((failedAiRequests / totalAiRequests) * 100) : 0;

  const providerCounts = {
    gemini: aiLogs.filter((l) => l.provider === "gemini").length,
    openai: aiLogs.filter((l) => l.provider === "openai").length,
    fallback: aiLogs.filter((l) => l.provider === "deterministic_fallback").length,
  };

  const navItems: PortalNavItem[] = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "users", label: "Users", icon: Users, badge: users.length },
    { id: "clients", label: "Clients", icon: UserCheck, badge: totalClients },
    { id: "projects", label: "Projects", icon: FolderKanban, badge: projects.length },
    { id: "ai-usage", label: "AI Usage", icon: Cpu, badge: totalAiRequests },
    { id: "health", label: "System Health", icon: Activity },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  const handleToggleUserStatus = async (targetUser: SafeUser) => {
    setTogglingUserId(targetUser.id);
    try {
      const res = await fetch(`/api/admin/users/${targetUser.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !targetUser.isActive }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        toast(data.error || "Could not update user status.", "warning");
        return;
      }
      setUsers((prev) =>
        prev.map((u) => (u.id === targetUser.id ? data.user : u))
      );
      toast(
        `${data.user.name} is now ${data.user.isActive ? "Active" : "Deactivated"}.`
      );
    } finally {
      setTogglingUserId(null);
    }
  };

  const handleRefreshOverviewAndHealth = async () => {
    setRefreshingHealth(true);
    try {
      const [ovRes, hRes] = await Promise.all([
        fetch("/api/admin/overview"),
        fetch("/api/admin/health"),
      ]);
      if (ovRes.ok) {
        const ov = await ovRes.json();
        if (ov.ok) {
          setUsers(ov.users);
          setProjects(ov.projects);
          setAiLogs(ov.aiLogs);
          setActivities(ov.activities);
        }
      }
      if (hRes.ok) {
        const h = await hRes.json();
        if (h.ok) setHealth(h.health);
      }
      toast("Refreshed live metrics and system health.");
    } finally {
      setRefreshingHealth(false);
    }
  };

  const filteredUsers = users.filter((u) => {
    const matchesRole =
      activeNav === "clients"
        ? u.role === "client"
        : roleFilter === "all" || u.role === roleFilter;
    const matchesSearch =
      !userSearch.trim() ||
      u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.email.toLowerCase().includes(userSearch.toLowerCase());
    return matchesRole && matchesSearch;
  });

  const maxProviderCount = Math.max(
    1,
    providerCounts.gemini,
    providerCounts.openai,
    providerCounts.fallback
  );

  const statusBreakdown = [
    {
      label: "Clarification Needed",
      count: projects.filter((p) => p.status === "clarification_needed").length,
      color: "bg-[#FDE047]",
    },
    {
      label: "Brief Ready",
      count: projects.filter((p) => p.status === "brief_ready").length,
      color: "bg-[#93C5FD]",
    },
    {
      label: "Approved / Active",
      count: projects.filter(
        (p) => p.status === "approved" || p.status === "in_progress"
      ).length,
      color: "bg-[#86EFAC]",
    },
    {
      label: "Completed",
      count: projects.filter((p) => p.status === "completed").length,
      color: "bg-[#161614]",
    },
  ];
  const maxStatusCount = Math.max(1, ...statusBreakdown.map((s) => s.count));

  return (
    <PortalShell
      user={user}
      portalTitle="Admin Portal"
      portalAccentClass="border-[#161614] bg-[#161614] text-[#FDE047]"
      navItems={navItems}
      activeNav={activeNav}
      onSelectNav={setActiveNav}
      headerAction={
        <button
          type="button"
          onClick={handleRefreshOverviewAndHealth}
          disabled={refreshingHealth}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#CDC5B5] bg-white px-3 py-1.5 text-xs font-semibold text-[#161614] hover:border-[#161614]"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshingHealth ? "animate-spin" : ""}`} />
          <span className="hidden sm:inline">Refresh Metrics</span>
        </button>
      }
    >
      {/* ADMIN OVERVIEW */}
      {activeNav === "dashboard" && (
        <div className="space-y-6">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#161614]">
              Platform Operations Overview
            </h1>
            <p className="text-sm text-[#524E47]">
              Scoped to {user.isDemo ? "isolated Demo environment" : "Production workspace"}.
              Never displays secrets, passwords, or API keys.
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
            {[
              { label: "Total Users", value: users.length },
              { label: "Total Clients", value: totalClients },
              { label: "Total Projects", value: projects.length },
              { label: "Briefs Generated", value: totalBriefs },
              { label: "AI Requests", value: totalAiRequests },
              { label: "Fallback / Failed", value: failedAiRequests, warn: failedAiRequests > 0 },
            ].map((card, idx) => (
              <motion.div
                key={card.label}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.04 }}
                className={`rounded-xl border p-4 ${
                  card.warn
                    ? "border-[#FCA5A5] bg-[#FEE2E2]/50"
                    : "border-[#E4DFD4] bg-white"
                }`}
              >
                <div className="font-mono-label text-[10px] uppercase text-[#524E47]">
                  {card.label}
                </div>
                <div className="mt-1 font-display text-2xl font-bold text-[#161614]">
                  {card.value}
                </div>
              </motion.div>
            ))}
          </div>

          {/* Interactive Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="rounded-xl border border-[#E4DFD4] bg-white p-5 space-y-4">
              <h2 className="font-display text-lg font-bold text-[#161614]">
                AI Provider Distribution
              </h2>
              <div className="space-y-3">
                {[
                  {
                    label: "Google Gemini",
                    count: providerCounts.gemini,
                    barCls: "bg-[#166534]",
                  },
                  {
                    label: "OpenAI Backup",
                    count: providerCounts.openai,
                    barCls: "bg-[#1E40AF]",
                  },
                  {
                    label: "Deterministic Fallback",
                    count: providerCounts.fallback,
                    barCls: "bg-[#D97706]",
                  },
                ].map((row) => (
                  <div key={row.label} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-medium">
                      <span className="text-[#161614]">{row.label}</span>
                      <span className="font-mono-label text-[#524E47]">{row.count}</span>
                    </div>
                    <div className="h-3 w-full rounded-full bg-[#EFEAE0] overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{
                          width: `${Math.round((row.count / maxProviderCount) * 100)}%`,
                        }}
                        transition={{ duration: 0.45 }}
                        className={`h-full rounded-full ${row.barCls}`}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-xl border border-[#E4DFD4] bg-white p-5 space-y-4">
              <h2 className="font-display text-lg font-bold text-[#161614]">
                Projects by Lifecycle Stage
              </h2>
              <div className="space-y-3">
                {statusBreakdown.map((item) => (
                  <div key={item.label} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-medium">
                      <span className="text-[#161614]">{item.label}</span>
                      <span className="font-mono-label text-[#524E47]">{item.count}</span>
                    </div>
                    <div className="h-3 w-full rounded-full bg-[#EFEAE0] overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{
                          width: `${Math.round((item.count / maxStatusCount) * 100)}%`,
                        }}
                        transition={{ duration: 0.45 }}
                        className={`h-full rounded-full ${item.color}`}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Activity Summaries */}
          <section className="rounded-xl border border-[#E4DFD4] bg-white p-5 space-y-3">
            <h2 className="font-display text-lg font-bold text-[#161614]">
              Recent Platform Activity
            </h2>
            <div className="divide-y divide-[#E4DFD4]">
              {activities.slice(0, 6).map((act) => (
                <div
                  key={act.id}
                  className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <span className="font-semibold text-[#161614]">{act.actorName}</span>{" "}
                    <span className="text-[#524E47]">({act.actorRole})</span> — {act.action}:{" "}
                    <span className="text-[#524E47]">{act.detail}</span>
                  </div>
                  <span className="font-mono-label text-[11px] text-[#78716C] shrink-0">
                    {new Date(act.createdAt).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* USERS & CLIENTS MANAGEMENT */}
      {(activeNav === "users" || activeNav === "clients") && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-2xl font-bold text-[#161614]">
                {activeNav === "clients" ? "Client Directory" : "User Management"}
              </h1>
              <p className="text-sm text-[#524E47]">
                Search accounts, filter by role, and activate or deactivate access.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  aria-label="Search users"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search name or email..."
                  className="rounded-md border border-[#CDC5B5] bg-white pl-8 pr-3 py-1.5 text-xs text-[#161614]"
                />
              </div>

              {activeNav === "users" && (
                <select
                  aria-label="Filter users by role"
                  value={roleFilter}
                  onChange={(e) =>
                    setRoleFilter(
                      e.target.value as "all" | "client" | "freelancer" | "admin"
                    )
                  }
                  className="rounded-md border border-[#CDC5B5] bg-white px-3 py-1.5 text-xs font-medium text-[#161614]"
                >
                  <option value="all">All Roles</option>
                  <option value="client">Clients</option>
                  <option value="freelancer">Freelancers</option>
                  <option value="admin">Admins</option>
                </select>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-[#161614] bg-white overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E4DFD4] bg-[#FAF8F4] font-mono-label uppercase text-[10px] text-[#524E47]">
                <tr>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Last Login</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4DFD4]">
                {filteredUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-[#FAF8F4]/60">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-[#161614]">{u.name}</div>
                      <div className="text-[#524E47]">{u.email}</div>
                    </td>
                    <td className="px-4 py-3 capitalize font-mono-label">{u.role}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded border px-2 py-0.5 font-mono-label text-[10px] font-semibold ${
                          u.isActive
                            ? "border-[#86EFAC] bg-[#DCFCE7] text-[#166534]"
                            : "border-[#FCA5A5] bg-[#FEE2E2] text-[#991B1B]"
                        }`}
                      >
                        {u.isActive ? "Active" : "Deactivated"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[#524E47]">
                      {u.lastLoginAt
                        ? new Date(u.lastLoginAt).toLocaleString()
                        : "Never"}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {u.id === user.id ? (
                        <span className="font-mono-label text-[10px] text-[#78716C]">
                          Current Session
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={togglingUserId === u.id}
                          onClick={() => handleToggleUserStatus(u)}
                          className={`rounded border px-3 py-1 text-[11px] font-semibold transition-colors ${
                            u.isActive
                              ? "border-[#FCA5A5] bg-white text-[#991B1B] hover:bg-[#FEE2E2]"
                              : "border-[#86EFAC] bg-[#DCFCE7] text-[#166534]"
                          }`}
                        >
                          {togglingUserId === u.id
                            ? "Updating..."
                            : u.isActive
                            ? "Deactivate"
                            : "Activate"}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PROJECT MANAGEMENT */}
      {activeNav === "projects" && (
        <div className="space-y-5">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#161614]">
              Project Records
            </h1>
            <p className="text-sm text-[#524E47]">
              Inspect project ownership, assignment, and scoping progress across the workspace.
            </p>
          </div>

          <div className="rounded-xl border border-[#161614] bg-white overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E4DFD4] bg-[#FAF8F4] font-mono-label uppercase text-[10px] text-[#524E47]">
                <tr>
                  <th className="px-4 py-3">Project Name</th>
                  <th className="px-4 py-3">Client</th>
                  <th className="px-4 py-3">Assigned Freelancer</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-4 py-3">Last Activity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4DFD4]">
                {projects.map((p) => (
                  <tr key={p.id} className="hover:bg-[#FAF8F4]/60">
                    <td className="px-4 py-3 font-semibold text-[#161614]">{p.title}</td>
                    <td className="px-4 py-3 text-[#524E47]">{p.clientName}</td>
                    <td className="px-4 py-3 text-[#524E47]">
                      {p.freelancerName || "Unassigned"}
                    </td>
                    <td className="px-4 py-3 font-mono-label uppercase text-[10px]">
                      {p.status.replace("_", " ")}
                    </td>
                    <td className="px-4 py-3 text-[#524E47]">
                      {new Date(p.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-[#524E47]">
                      {new Date(p.updatedAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* AI USAGE */}
      {activeNav === "ai-usage" && (
        <div className="space-y-6">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#161614]">
              AI Analysis Usage &amp; Reliability
            </h1>
            <p className="text-sm text-[#524E47]">
              Tracks real analysis calls, fallback rates, and latency. Secrets and raw client text
              are never logged.
            </p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: "Total Requests", value: totalAiRequests },
              { label: "Successful AI Runs", value: successfulAiRequests },
              { label: "Fallback / Failed", value: failedAiRequests },
              { label: "Fallback / Error Rate", value: `${errorRate}%` },
            ].map((m) => (
              <div
                key={m.label}
                className="rounded-xl border border-[#E4DFD4] bg-white p-4"
              >
                <div className="font-mono-label text-[10px] uppercase text-[#524E47]">
                  {m.label}
                </div>
                <div className="mt-1 font-display text-2xl font-bold text-[#161614]">
                  {m.value}
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-[#161614] bg-white overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E4DFD4] bg-[#FAF8F4] font-mono-label uppercase text-[10px] text-[#524E47]">
                <tr>
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Provider / Model</th>
                  <th className="px-4 py-3">Outcome</th>
                  <th className="px-4 py-3">Latency</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4DFD4]">
                {aiLogs.map((l) => (
                  <tr key={l.id}>
                    <td className="px-4 py-3 text-[#524E47]">
                      {new Date(l.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 capitalize font-mono-label">{l.userRole}</td>
                    <td className="px-4 py-3">
                      <span className="font-semibold text-[#161614]">{l.provider}</span>{" "}
                      <span className="text-[#78716C]">({l.model})</span>
                    </td>
                    <td className="px-4 py-3">
                      {l.success && !l.isFallback ? (
                        <span className="rounded bg-[#DCFCE7] px-2 py-0.5 font-mono-label text-[10px] text-[#166534]">
                          Success
                        </span>
                      ) : (
                        <span className="rounded bg-[#FEF3C7] px-2 py-0.5 font-mono-label text-[10px] text-[#92400E]">
                          Fallback / Failed
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono-label text-[#524E47]">
                      {l.durationMs} ms
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* REAL SYSTEM HEALTH */}
      {activeNav === "health" && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-2xl font-bold text-[#161614]">
                Live System Health
              </h1>
              <p className="text-sm text-[#524E47]">
                Real-time environment checks (checked {new Date(health.checkedAt).toLocaleString()}
                ). Missing configurations are reported honestly.
              </p>
            </div>
            <button
              type="button"
              onClick={handleRefreshOverviewAndHealth}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#161614] bg-[#FDE047] px-4 py-2 text-xs font-bold text-[#161614]"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshingHealth ? "animate-spin" : ""}`} />
              Re-check Health
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Backend */}
            <div className="rounded-xl border border-[#86EFAC] bg-white p-5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-display font-bold text-[#161614]">Backend API</span>
                <span className="inline-flex items-center gap-1 rounded bg-[#DCFCE7] px-2.5 py-0.5 font-mono-label text-[10px] font-semibold text-[#166534]">
                  <CheckCircle2 className="w-3 h-3" /> Operational
                </span>
              </div>
              <p className="text-xs text-[#524E47]">Runtime: {health.backend.runtime}</p>
            </div>

            {/* Database */}
            <div
              className={`rounded-xl border bg-white p-5 space-y-2 ${
                health.database.status === "connected"
                  ? "border-[#86EFAC]"
                  : health.database.status === "degraded"
                  ? "border-[#FCD34D]"
                  : "border-[#FCA5A5]"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-display font-bold text-[#161614]">Database Status</span>
                <span
                  className={`inline-flex items-center gap-1 rounded px-2.5 py-0.5 font-mono-label text-[10px] font-semibold ${
                    health.database.status === "connected"
                      ? "bg-[#DCFCE7] text-[#166534]"
                      : health.database.status === "degraded"
                      ? "bg-[#FEF3C7] text-[#92400E]"
                      : "bg-[#FEE2E2] text-[#991B1B]"
                  }`}
                >
                  {health.database.status === "connected" ? (
                    <CheckCircle2 className="w-3 h-3" />
                  ) : health.database.status === "degraded" ? (
                    <AlertTriangle className="w-3 h-3" />
                  ) : (
                    <XCircle className="w-3 h-3" />
                  )}
                  {health.database.status.toUpperCase()} ({health.database.mode})
                </span>
              </div>
              <p className="text-xs text-[#524E47]">{health.database.detail}</p>
            </div>

            {/* AI Providers */}
            <div
              className={`rounded-xl border bg-white p-5 space-y-2 ${
                health.aiProviders.status === "configured"
                  ? "border-[#86EFAC]"
                  : "border-[#FCD34D]"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-display font-bold text-[#161614]">
                  AI Provider Availability
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded px-2.5 py-0.5 font-mono-label text-[10px] font-semibold ${
                    health.aiProviders.status === "configured"
                      ? "bg-[#DCFCE7] text-[#166534]"
                      : "bg-[#FEF3C7] text-[#92400E]"
                  }`}
                >
                  {health.aiProviders.status === "configured"
                    ? "KEYS CONFIGURED"
                    : "FALLBACK ONLY"}
                </span>
              </div>
              <p className="text-xs text-[#524E47]">{health.aiProviders.detail}</p>
              <div className="text-[11px] font-mono-label text-[#78716C]">
                Gemini ({health.aiProviders.geminiModel}):{" "}
                {health.aiProviders.geminiConfigured ? "Configured" : "Not configured"} · OpenAI (
                {health.aiProviders.openaiModel}):{" "}
                {health.aiProviders.openaiConfigured ? "Configured" : "Not configured"}
              </div>
            </div>

            {/* Auth Signing Secret */}
            <div
              className={`rounded-xl border bg-white p-5 space-y-2 ${
                health.auth.productionSecretConfigured
                  ? "border-[#86EFAC]"
                  : "border-[#FCD34D]"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-display font-bold text-[#161614]">
                  Session Authentication
                </span>
                <span
                  className={`rounded px-2.5 py-0.5 font-mono-label text-[10px] font-semibold ${
                    health.auth.productionSecretConfigured
                      ? "bg-[#DCFCE7] text-[#166534]"
                      : "bg-[#FEF3C7] text-[#92400E]"
                  }`}
                >
                  {health.auth.productionSecretConfigured
                    ? "PRODUCTION SECRET SET"
                    : "DEMO FALLBACK SECRET"}
                </span>
              </div>
              <p className="text-xs text-[#524E47]">{health.auth.detail}</p>
            </div>
          </div>

          {/* Recent System Errors */}
          <section className="rounded-xl border border-[#E4DFD4] bg-white p-5 space-y-3">
            <h2 className="font-display text-lg font-bold text-[#161614] flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-[#92400E]" /> Recent System Errors
            </h2>
            {health.recentErrors.length === 0 ? (
              <p className="text-xs text-[#524E47]">No recent errors recorded.</p>
            ) : (
              <div className="space-y-2">
                {health.recentErrors.map((err) => (
                  <div
                    key={err.id}
                    className="rounded-lg border border-[#FCA5A5] bg-[#FEE2E2]/30 p-3 text-xs space-y-0.5"
                  >
                    <div className="flex items-center justify-between font-mono-label text-[10px] text-[#991B1B]">
                      <span>{err.source}</span>
                      <span>{new Date(err.createdAt).toLocaleString()}</span>
                    </div>
                    <p className="text-[#161614]">{err.message}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* SETTINGS & UPCOMING FEATURES */}
      {activeNav === "settings" && (
        <div className="space-y-8">
          <div className="rounded-xl border border-[#E4DFD4] bg-white p-6 max-w-2xl space-y-3">
            <h1 className="font-display text-2xl font-bold text-[#161614]">
              Admin Settings &amp; Security Policy
            </h1>
            <p className="text-sm text-[#524E47]">
              API keys (`GEMINI_API_KEY`, `OPENAI_API_KEY`), database URLs (`DATABASE_URL`), and
              signing secrets (`SESSION_SECRET`) are kept strictly server-side and are never
              rendered in browser responses or UI views.
            </p>
          </div>

          <ComingSoonSection compact />
        </div>
      )}
    </PortalShell>
  );
}

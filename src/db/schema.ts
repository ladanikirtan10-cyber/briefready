import {
  boolean,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

export const usersTable = pgTable("br_users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").notNull(), // 'client' | 'freelancer' | 'admin'
  isActive: boolean("is_active").notNull().default(true),
  isDemo: boolean("is_demo").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
});

export const projectsTable = pgTable("br_projects", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  category: text("category").notNull(),
  description: text("description").notNull(),
  desiredDeadline: text("desired_deadline"),
  budgetRange: text("budget_range"),
  attachmentName: text("attachment_name"),
  status: text("status").notNull().default("pending_review"),
  progress: integer("progress").notNull().default(15),
  clientId: text("client_id").notNull(),
  clientName: text("client_name").notNull(),
  freelancerId: text("freelancer_id"),
  freelancerName: text("freelancer_name"),
  isDemo: boolean("is_demo").notNull().default(false),
  briefJson: jsonb("brief_json"),
  deliverablesJson: jsonb("deliverables_json").notNull().default([]),
  questionsJson: jsonb("questions_json").notNull().default([]),
  messagesJson: jsonb("messages_json").notNull().default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const aiUsageLogsTable = pgTable("br_ai_usage_logs", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  userRole: text("user_role").notNull(),
  isDemo: boolean("is_demo").notNull().default(false),
  provider: text("provider").notNull(),
  model: text("model").notNull(),
  success: boolean("success").notNull(),
  isFallback: boolean("is_fallback").notNull().default(false),
  durationMs: integer("duration_ms").notNull().default(0),
  errorMessage: text("error_message"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const activityLogsTable = pgTable("br_activity_logs", {
  id: text("id").primaryKey(),
  projectId: text("project_id"),
  projectTitle: text("project_title"),
  actorId: text("actor_id").notNull(),
  actorName: text("actor_name").notNull(),
  actorRole: text("actor_role").notNull(),
  action: text("action").notNull(),
  detail: text("detail").notNull(),
  isDemo: boolean("is_demo").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const systemErrorsTable = pgTable("br_system_errors", {
  id: text("id").primaryKey(),
  source: text("source").notNull(),
  message: text("message").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

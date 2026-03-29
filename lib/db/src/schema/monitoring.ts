import { pgTable, serial, text, integer, timestamp, boolean, real } from "drizzle-orm/pg-core";

export const apiMetricsTable = pgTable("api_metrics", {
  id: serial("id").primaryKey(),
  moduleKey: text("module_key").notNull(),
  method: text("method").notNull(),
  path: text("path").notNull(),
  statusCode: integer("status_code").notNull(),
  responseTimeMs: real("response_time_ms").notNull(),
  recordedAt: timestamp("recorded_at").notNull().defaultNow(),
});

export type ApiMetric = typeof apiMetricsTable.$inferSelect;

export const moduleSettingsTable = pgTable("module_settings", {
  id: serial("id").primaryKey(),
  moduleKey: text("module_key").notNull().unique(),
  isEnabled: boolean("is_enabled").notNull().default(true),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export type ModuleSetting = typeof moduleSettingsTable.$inferSelect;

export const backupLogsTable = pgTable("backup_logs", {
  id: serial("id").primaryKey(),
  triggeredBy: text("triggered_by").notNull().default("auto"),
  filePath: text("file_path"),
  fileSize: integer("file_size"),
  status: text("status").notNull().default("pending"),
  errorMessage: text("error_message"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type BackupLog = typeof backupLogsTable.$inferSelect;

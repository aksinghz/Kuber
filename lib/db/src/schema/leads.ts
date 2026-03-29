import { pgTable, serial, text, timestamp, boolean, integer, numeric, json } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { companiesTable } from "./companies";
import { branchesTable } from "./branches";

export const LEAD_STATUSES = [
  "new",
  "contacted",
  "followup_scheduled",
  "qualified",
  "quotation_sent",
  "negotiation",
  "won",
  "lost",
] as const;
export type LeadStatus = typeof LEAD_STATUSES[number];

export const LEAD_SOURCES = [
  "website",
  "referral",
  "cold_call",
  "email_campaign",
  "social_media",
  "trade_show",
  "advertisement",
  "walk_in",
  "other",
] as const;

export const LEAD_PRIORITIES = ["low", "medium", "high"] as const;

export const leadsTable = pgTable("leads", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id").notNull().references(() => companiesTable.id, { onDelete: "cascade" }),
  branchId: integer("branch_id").references(() => branchesTable.id, { onDelete: "set null" }),
  title: text("title").notNull(),
  contactName: text("contact_name").notNull(),
  contactEmail: text("contact_email"),
  contactPhone: text("contact_phone"),
  contactCompany: text("contact_company"),
  source: text("source").default("other"),
  status: text("status").notNull().default("new"),
  priority: text("priority").notNull().default("medium"),
  value: numeric("value", { precision: 15, scale: 2 }).default("0"),
  tags: json("tags").$type<string[]>().default([]),
  notes: text("notes"),
  nextFollowupDate: timestamp("next_followup_date"),
  qualBudget: boolean("qual_budget").default(false),
  qualRequirement: boolean("qual_requirement").default(false),
  qualDecisionMaker: boolean("qual_decision_maker").default(false),
  qualTimeline: boolean("qual_timeline").default(false),
  assignedToId: integer("assigned_to_id"),
  assignedToName: text("assigned_to_name"),
  createdById: integer("created_by_id"),
  createdByName: text("created_by_name"),
  lastFollowupById: integer("last_followup_by_id"),
  lastFollowupByName: text("last_followup_by_name"),
  contactId: integer("contact_id"),
  lostReason: text("lost_reason"),
  wonAt: timestamp("won_at"),
  lostAt: timestamp("lost_at"),
  aiScore: integer("ai_score"),
  aiScoreCategory: text("ai_score_category"),
  aiScoreReason: text("ai_score_reason"),
  aiScoredAt: timestamp("ai_scored_at"),
  autoFollowupEnabled: boolean("auto_followup_enabled").default(false),
  autoFollowupIntervalDays: integer("auto_followup_interval_days").default(3),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const leadActivitiesTable = pgTable("lead_activities", {
  id: serial("id").primaryKey(),
  leadId: integer("lead_id").notNull().references(() => leadsTable.id, { onDelete: "cascade" }),
  companyId: integer("company_id").notNull(),
  type: text("type").notNull().default("note"),
  title: text("title").notNull(),
  description: text("description"),
  performedById: integer("performed_by_id"),
  performedByName: text("performed_by_name"),
  nextFollowupDate: timestamp("next_followup_date"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const quotationsTable = pgTable("quotations", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id").notNull().references(() => companiesTable.id, { onDelete: "cascade" }),
  leadId: integer("lead_id").references(() => leadsTable.id, { onDelete: "set null" }),
  quotationNumber: text("quotation_number").notNull(),
  status: text("status").notNull().default("draft"),
  version: integer("version").notNull().default(1),
  contactName: text("contact_name").notNull(),
  contactEmail: text("contact_email"),
  contactPhone: text("contact_phone"),
  contactCompany: text("contact_company"),
  validityDate: timestamp("validity_date"),
  notes: text("notes"),
  terms: text("terms"),
  subtotal: numeric("subtotal", { precision: 15, scale: 2 }).notNull().default("0"),
  totalDiscount: numeric("total_discount", { precision: 15, scale: 2 }).notNull().default("0"),
  totalTax: numeric("total_tax", { precision: 15, scale: 2 }).notNull().default("0"),
  total: numeric("total", { precision: 15, scale: 2 }).notNull().default("0"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const quotationItemsTable = pgTable("quotation_items", {
  id: serial("id").primaryKey(),
  quotationId: integer("quotation_id").notNull().references(() => quotationsTable.id, { onDelete: "cascade" }),
  productName: text("product_name").notNull(),
  description: text("description"),
  quantity: numeric("quantity", { precision: 10, scale: 2 }).notNull().default("1"),
  unit: text("unit").default("pcs"),
  rate: numeric("rate", { precision: 15, scale: 2 }).notNull().default("0"),
  discount: numeric("discount", { precision: 5, scale: 2 }).default("0"),
  gstRate: numeric("gst_rate", { precision: 5, scale: 2 }).default("18"),
  gstAmount: numeric("gst_amount", { precision: 15, scale: 2 }).default("0"),
  amount: numeric("amount", { precision: 15, scale: 2 }).notNull().default("0"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertLeadSchema = createInsertSchema(leadsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertLead = z.infer<typeof insertLeadSchema>;
export type Lead = typeof leadsTable.$inferSelect;

export const insertLeadActivitySchema = createInsertSchema(leadActivitiesTable).omit({ id: true, createdAt: true });
export type InsertLeadActivity = z.infer<typeof insertLeadActivitySchema>;
export type LeadActivity = typeof leadActivitiesTable.$inferSelect;

export const insertQuotationSchema = createInsertSchema(quotationsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertQuotation = z.infer<typeof insertQuotationSchema>;
export type Quotation = typeof quotationsTable.$inferSelect;

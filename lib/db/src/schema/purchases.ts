import { pgTable, serial, text, timestamp, boolean, integer, numeric, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { companiesTable } from "./companies";
import { contactsTable } from "./contacts";
import { branchesTable } from "./branches";

export const purchasesTable = pgTable("purchases", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id").notNull().references(() => companiesTable.id, { onDelete: "cascade" }),
  branchId: integer("branch_id").references(() => branchesTable.id, { onDelete: "set null" }),
  purchaseNumber: text("purchase_number").notNull(),
  contactId: integer("contact_id").references(() => contactsTable.id),
  contactName: text("contact_name"),
  purchaseDate: timestamp("purchase_date").notNull().defaultNow(),
  dueDate: timestamp("due_date"),
  status: text("status").notNull().default("draft"),
  items: jsonb("items").notNull().default([]),
  subtotal: numeric("subtotal", { precision: 15, scale: 2 }).notNull().default("0"),
  taxAmount: numeric("tax_amount", { precision: 15, scale: 2 }).notNull().default("0"),
  totalAmount: numeric("total_amount", { precision: 15, scale: 2 }).notNull().default("0"),
  paidAmount: numeric("paid_amount", { precision: 15, scale: 2 }).notNull().default("0"),
  dueAmount: numeric("due_amount", { precision: 15, scale: 2 }).notNull().default("0"),
  notes: text("notes"),
  referenceNo: text("reference_no"),
  lcNo: text("lc_no"),
  cnfAgent: text("cnf_agent"),
  paymentMethod: text("payment_method").default("cash"),
  discount: numeric("discount", { precision: 15, scale: 2 }).default("0"),
  discountType: text("discount_type").default("fixed"),
  documentRef: text("document_ref"),
  isQuotation: boolean("is_quotation").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertPurchaseSchema = createInsertSchema(purchasesTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertPurchase = z.infer<typeof insertPurchaseSchema>;
export type Purchase = typeof purchasesTable.$inferSelect;

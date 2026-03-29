import { pgTable, serial, text, timestamp, integer, numeric, boolean, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { companiesTable } from "./companies";
import { branchesTable } from "./branches";

// ── GST Ledger (Electronic Cash / Credit / Liability) ─────────────────────
export const gstLedgerEntriesTable = pgTable("gst_ledger_entries", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id").notNull().references(() => companiesTable.id, { onDelete: "cascade" }),
  branchId: integer("branch_id").references(() => branchesTable.id, { onDelete: "set null" }),
  ledgerType: text("ledger_type").notNull(), // "cash" | "credit" | "liability"
  taxType: text("tax_type").notNull(),       // "cgst" | "sgst" | "igst" | "cess"
  entryType: text("entry_type").notNull(),   // "debit" | "credit"
  amount: numeric("amount", { precision: 15, scale: 2 }).notNull(),
  referenceType: text("reference_type"),     // "sale" | "purchase" | "payment" | "return"
  referenceId: integer("reference_id"),
  referenceNumber: text("reference_number"),
  period: text("period").notNull(),          // e.g. "2025-03" (YYYY-MM)
  description: text("description"),
  entryDate: timestamp("entry_date").notNull().defaultNow(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertGstLedgerEntrySchema = createInsertSchema(gstLedgerEntriesTable).omit({ id: true, createdAt: true });
export type InsertGstLedgerEntry = z.infer<typeof insertGstLedgerEntrySchema>;
export type GstLedgerEntry = typeof gstLedgerEntriesTable.$inferSelect;

// ── GST Returns (GSTR-1, GSTR-3B, GSTR-2B, GSTR-9) ──────────────────────
export const gstReturnsTable = pgTable("gst_returns", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id").notNull().references(() => companiesTable.id, { onDelete: "cascade" }),
  branchId: integer("branch_id").references(() => branchesTable.id, { onDelete: "set null" }),
  returnType: text("return_type").notNull(),  // "gstr1" | "gstr3b" | "gstr2b" | "gstr9" | "gstr9c"
  period: text("period").notNull(),           // "2025-03" for monthly, "2024-25" for annual
  periodType: text("period_type").notNull().default("monthly"), // "monthly" | "quarterly" | "annual"
  status: text("status").notNull().default("pending"), // "pending" | "prepared" | "filed" | "accepted" | "rejected"
  dueDate: timestamp("due_date"),
  filedDate: timestamp("filed_date"),
  arn: text("arn"),                           // Acknowledgement Reference Number
  totalTaxableValue: numeric("total_taxable_value", { precision: 15, scale: 2 }).default("0"),
  totalCgst: numeric("total_cgst", { precision: 15, scale: 2 }).default("0"),
  totalSgst: numeric("total_sgst", { precision: 15, scale: 2 }).default("0"),
  totalIgst: numeric("total_igst", { precision: 15, scale: 2 }).default("0"),
  totalCess: numeric("total_cess", { precision: 15, scale: 2 }).default("0"),
  itcClaimed: numeric("itc_claimed", { precision: 15, scale: 2 }).default("0"),
  taxPaid: numeric("tax_paid", { precision: 15, scale: 2 }).default("0"),
  lateFee: numeric("late_fee", { precision: 15, scale: 2 }).default("0"),
  interest: numeric("interest", { precision: 15, scale: 2 }).default("0"),
  notes: text("notes"),
  summaryData: jsonb("summary_data"),         // Raw JSON for detailed return data
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertGstReturnSchema = createInsertSchema(gstReturnsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertGstReturn = z.infer<typeof insertGstReturnSchema>;
export type GstReturn = typeof gstReturnsTable.$inferSelect;

// ── ITC Entries (Input Tax Credit) ────────────────────────────────────────
export const itcEntriesTable = pgTable("itc_entries", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id").notNull().references(() => companiesTable.id, { onDelete: "cascade" }),
  supplierGstin: text("supplier_gstin"),
  supplierName: text("supplier_name").notNull(),
  invoiceNumber: text("invoice_number").notNull(),
  invoiceDate: timestamp("invoice_date").notNull(),
  taxableAmount: numeric("taxable_amount", { precision: 15, scale: 2 }).notNull(),
  cgst: numeric("cgst", { precision: 15, scale: 2 }).notNull().default("0"),
  sgst: numeric("sgst", { precision: 15, scale: 2 }).notNull().default("0"),
  igst: numeric("igst", { precision: 15, scale: 2 }).notNull().default("0"),
  cess: numeric("cess", { precision: 15, scale: 2 }).notNull().default("0"),
  totalItc: numeric("total_itc", { precision: 15, scale: 2 }).notNull().default("0"),
  status: text("status").notNull().default("pending"), // "pending" | "available" | "utilized" | "reversed" | "mismatched"
  matchStatus: text("match_status").default("unmatched"), // "matched" | "unmatched" | "pending"
  period: text("period").notNull(),
  purchaseId: integer("purchase_id"),
  reversalReason: text("reversal_reason"),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertItcEntrySchema = createInsertSchema(itcEntriesTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertItcEntry = z.infer<typeof insertItcEntrySchema>;
export type ItcEntry = typeof itcEntriesTable.$inferSelect;

// ── E-Way Bills ────────────────────────────────────────────────────────────
export const eWayBillsTable = pgTable("eway_bills", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id").notNull().references(() => companiesTable.id, { onDelete: "cascade" }),
  ewbNumber: text("ewb_number").unique(),
  invoiceNumber: text("invoice_number").notNull(),
  invoiceDate: timestamp("invoice_date").notNull(),
  invoiceValue: numeric("invoice_value", { precision: 15, scale: 2 }).notNull(),
  supplyType: text("supply_type").notNull().default("outward"), // "outward" | "inward"
  subType: text("sub_type").notNull().default("supply"),
  fromGstin: text("from_gstin"),
  fromName: text("from_name"),
  fromAddress: text("from_address"),
  fromState: text("from_state"),
  fromPincode: text("from_pincode"),
  toGstin: text("to_gstin"),
  toName: text("to_name").notNull(),
  toAddress: text("to_address"),
  toState: text("to_state"),
  toPincode: text("to_pincode"),
  transportMode: text("transport_mode").notNull().default("road"), // "road" | "rail" | "air" | "ship"
  vehicleNumber: text("vehicle_number"),
  transporterName: text("transporter_name"),
  transporterId: text("transporter_id"),
  approximateDistance: integer("approximate_distance"),          // in km
  hsnCode: text("hsn_code"),
  goodsDescription: text("goods_description"),
  quantity: numeric("quantity", { precision: 10, scale: 3 }),
  unit: text("unit"),
  taxableValue: numeric("taxable_value", { precision: 15, scale: 2 }),
  cgstRate: numeric("cgst_rate", { precision: 5, scale: 2 }).default("0"),
  sgstRate: numeric("sgst_rate", { precision: 5, scale: 2 }).default("0"),
  igstRate: numeric("igst_rate", { precision: 5, scale: 2 }).default("0"),
  status: text("status").notNull().default("active"), // "active" | "cancelled" | "expired"
  validUpto: timestamp("valid_upto"),
  generatedAt: timestamp("generated_at"),
  cancelledAt: timestamp("cancelled_at"),
  cancelReason: text("cancel_reason"),
  saleId: integer("sale_id"),
  purchaseId: integer("purchase_id"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertEWayBillSchema = createInsertSchema(eWayBillsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertEWayBill = z.infer<typeof insertEWayBillSchema>;
export type EWayBill = typeof eWayBillsTable.$inferSelect;

// ── TDS Entries ────────────────────────────────────────────────────────────
export const tdsEntriesTable = pgTable("tds_entries", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id").notNull().references(() => companiesTable.id, { onDelete: "cascade" }),
  deducteeType: text("deductee_type").notNull(), // "individual" | "company" | "huf" | "partnership"
  deducteeName: text("deductee_name").notNull(),
  deducteePan: text("deductee_pan"),
  section: text("section").notNull(),           // "192" | "194C" | "194J" | "194A" | "194H" | "194I" | "194N" etc
  paymentNature: text("payment_nature").notNull(), // "salary" | "contractor" | "professional" | "rent" | "commission" etc
  paymentAmount: numeric("payment_amount", { precision: 15, scale: 2 }).notNull(),
  tdsRate: numeric("tds_rate", { precision: 5, scale: 2 }).notNull(),
  tdsAmount: numeric("tds_amount", { precision: 15, scale: 2 }).notNull(),
  surcharge: numeric("surcharge", { precision: 15, scale: 2 }).default("0"),
  educationCess: numeric("education_cess", { precision: 15, scale: 2 }).default("0"),
  totalDeduction: numeric("total_deduction", { precision: 15, scale: 2 }).notNull(),
  netPayment: numeric("net_payment", { precision: 15, scale: 2 }).notNull(),
  paymentDate: timestamp("payment_date").notNull(),
  dueDate: timestamp("due_date"),               // TDS deposit due date
  depositedDate: timestamp("deposited_date"),
  challanNumber: text("challan_number"),
  bsrCode: text("bsr_code"),
  status: text("status").notNull().default("pending"), // "pending" | "deposited" | "certificate_issued"
  quarter: text("quarter").notNull(),           // "Q1" | "Q2" | "Q3" | "Q4"
  financialYear: text("financial_year").notNull(), // "2024-25"
  returnFiled: boolean("return_filed").notNull().default(false),
  returnType: text("return_type"),              // "24Q" | "26Q"
  certificateNumber: text("certificate_number"), // Form 16 / 16A number
  notes: text("notes"),
  referenceType: text("reference_type"),        // "expense" | "purchase" | "salary"
  referenceId: integer("reference_id"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertTdsEntrySchema = createInsertSchema(tdsEntriesTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertTdsEntry = z.infer<typeof insertTdsEntrySchema>;
export type TdsEntry = typeof tdsEntriesTable.$inferSelect;

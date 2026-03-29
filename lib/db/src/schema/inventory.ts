import { pgTable, serial, text, timestamp, integer, numeric, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { companiesTable } from "./companies";
import { productsTable } from "./products";
import { branchesTable } from "./branches";

export const stockMovementsTable = pgTable("stock_movements", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id").notNull().references(() => companiesTable.id, { onDelete: "cascade" }),
  branchId: integer("branch_id").references(() => branchesTable.id, { onDelete: "set null" }),
  productId: integer("product_id").notNull().references(() => productsTable.id, { onDelete: "cascade" }),
  movementType: text("movement_type").notNull(),
  quantity: numeric("quantity", { precision: 15, scale: 3 }).notNull(),
  rate: numeric("rate", { precision: 15, scale: 2 }),
  referenceType: text("reference_type"),
  referenceId: integer("reference_id"),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const productSerialsTable = pgTable("product_serials", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id").notNull().references(() => companiesTable.id, { onDelete: "cascade" }),
  branchId: integer("branch_id").references(() => branchesTable.id, { onDelete: "set null" }),
  productId: integer("product_id").notNull().references(() => productsTable.id, { onDelete: "cascade" }),
  serialNumber: text("serial_number").notNull(),
  status: text("status").notNull().default("available"),
  movementId: integer("movement_id").references(() => stockMovementsTable.id, { onDelete: "set null" }),
  notes: text("notes"),
  imei: text("imei"),
  warrantyExpiry: timestamp("warranty_expiry"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertStockMovementSchema = createInsertSchema(stockMovementsTable).omit({ id: true, createdAt: true });
export type InsertStockMovement = z.infer<typeof insertStockMovementSchema>;
export type StockMovement = typeof stockMovementsTable.$inferSelect;

export const insertProductSerialSchema = createInsertSchema(productSerialsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertProductSerial = z.infer<typeof insertProductSerialSchema>;
export type ProductSerial = typeof productSerialsTable.$inferSelect;

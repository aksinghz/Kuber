import { pgTable, serial, text, timestamp, boolean, integer, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { companiesTable } from "./companies";

export const productsTable = pgTable("products", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id").notNull().references(() => companiesTable.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  sku: text("sku"),
  hsnCode: text("hsn_code"),
  category: text("category"),
  brand: text("brand"),
  unit: text("unit").notNull().default("pcs"),
  productType: text("product_type").notNull().default("single"),
  purchasePrice: numeric("purchase_price", { precision: 15, scale: 2 }).notNull().default("0"),
  sellingPrice: numeric("selling_price", { precision: 15, scale: 2 }).notNull().default("0"),
  minSellingPrice: numeric("min_selling_price", { precision: 15, scale: 2 }),
  gstRate: numeric("gst_rate", { precision: 5, scale: 2 }).notNull().default("0"),
  currentStock: numeric("current_stock", { precision: 15, scale: 3 }).notNull().default("0"),
  alertQuantity: numeric("alert_quantity", { precision: 15, scale: 3 }),
  description: text("description"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertProductSchema = createInsertSchema(productsTable).omit({ id: true, createdAt: true, updatedAt: true, currentStock: true });
export type InsertProduct = z.infer<typeof insertProductSchema>;
export type Product = typeof productsTable.$inferSelect;

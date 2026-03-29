import { pgTable, serial, text, timestamp, boolean, integer, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { companiesTable } from "./companies";

export const brandsTable = pgTable("brands", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id").notNull().references(() => companiesTable.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const productCategoriesTable = pgTable("product_categories", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id").notNull().references(() => companiesTable.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  parentId: integer("parent_id"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const productModelsTable = pgTable("product_models", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id").notNull().references(() => companiesTable.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  brandId: integer("brand_id").references(() => brandsTable.id, { onDelete: "set null" }),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const productsTable = pgTable("products", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id").notNull().references(() => companiesTable.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  sku: text("sku"),
  hsnCode: text("hsn_code"),
  category: text("category"),
  subCategory: text("sub_category"),
  brand: text("brand"),
  brandId: integer("brand_id").references(() => brandsTable.id, { onDelete: "set null" }),
  categoryId: integer("category_id").references(() => productCategoriesTable.id, { onDelete: "set null" }),
  subCategoryId: integer("sub_category_id").references(() => productCategoriesTable.id, { onDelete: "set null" }),
  model: text("model"),
  modelId: integer("model_id").references(() => productModelsTable.id, { onDelete: "set null" }),
  unit: text("unit").notNull().default("pcs"),
  productType: text("product_type").notNull().default("single"),
  purchasePrice: numeric("purchase_price", { precision: 15, scale: 2 }).notNull().default("0"),
  sellingPrice: numeric("selling_price", { precision: 15, scale: 2 }).notNull().default("0"),
  minSellingPrice: numeric("min_selling_price", { precision: 15, scale: 2 }),
  gstRate: numeric("gst_rate", { precision: 5, scale: 2 }).notNull().default("0"),
  currentStock: numeric("current_stock", { precision: 15, scale: 3 }).notNull().default("0"),
  alertQuantity: numeric("alert_quantity", { precision: 15, scale: 3 }),
  reorderLevel: numeric("reorder_level", { precision: 15, scale: 3 }).notNull().default("5"),
  imageUrl: text("image_url"),
  description: text("description"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertBrandSchema = createInsertSchema(brandsTable).omit({ id: true, createdAt: true });
export type InsertBrand = z.infer<typeof insertBrandSchema>;
export type Brand = typeof brandsTable.$inferSelect;

export const insertProductCategorySchema = createInsertSchema(productCategoriesTable).omit({ id: true, createdAt: true });
export type InsertProductCategory = z.infer<typeof insertProductCategorySchema>;
export type ProductCategory = typeof productCategoriesTable.$inferSelect;

export const insertProductModelSchema = createInsertSchema(productModelsTable).omit({ id: true, createdAt: true });
export type InsertProductModel = z.infer<typeof insertProductModelSchema>;
export type ProductModel = typeof productModelsTable.$inferSelect;

export const insertProductSchema = createInsertSchema(productsTable).omit({ id: true, createdAt: true, updatedAt: true, currentStock: true });
export type InsertProduct = z.infer<typeof insertProductSchema>;
export type Product = typeof productsTable.$inferSelect;

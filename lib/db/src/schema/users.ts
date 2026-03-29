import { pgTable, serial, text, timestamp, boolean, integer, json } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const ROLES = [
  "super_admin",
  "admin",
  "project_manager",
  "account_manager",
  "contact_manager",
  "product_manager",
  "inventory_manager",
  "purchase_manager",
  "ca",
  "hr_manager",
] as const;

export type Role = typeof ROLES[number];

export const usersTable = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  name: text("name").notNull(),
  role: text("role").notNull().default("admin"),
  profileImage: text("profile_image"),
  isActive: boolean("is_active").notNull().default(true),
  moduleAccess: json("module_access").$type<string[]>().default([]),
  activeCompanyId: integer("active_company_id"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertUserSchema = createInsertSchema(usersTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof usersTable.$inferSelect;

import { pgTable, serial, text, timestamp, boolean, integer, numeric, date } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { companiesTable } from "./companies";
import { employeesTable } from "./employees";

export const leaveTypesTable = pgTable("leave_types", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id").notNull().references(() => companiesTable.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  code: text("code").notNull(),
  description: text("description"),
  color: text("color").default("#3B82F6"),
  isPaid: boolean("is_paid").notNull().default(true),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const leaveDefinitionsTable = pgTable("leave_definitions", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id").notNull().references(() => companiesTable.id, { onDelete: "cascade" }),
  leaveTypeId: integer("leave_type_id").notNull().references(() => leaveTypesTable.id, { onDelete: "cascade" }),
  annualLimit: numeric("annual_limit", { precision: 5, scale: 1 }).notNull().default("12"),
  accrualType: text("accrual_type").notNull().default("monthly"),
  carryForwardEnabled: boolean("carry_forward_enabled").notNull().default(false),
  carryForwardLimit: numeric("carry_forward_limit", { precision: 5, scale: 1 }).default("0"),
  minDays: numeric("min_days", { precision: 3, scale: 1 }).default("0.5"),
  maxDays: numeric("max_days", { precision: 5, scale: 1 }).default("30"),
  requiresApproval: boolean("requires_approval").notNull().default(true),
  noticeDays: integer("notice_days").default(0),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const leavePolicyRolesTable = pgTable("leave_policy_roles", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id").notNull().references(() => companiesTable.id, { onDelete: "cascade" }),
  role: text("role").notNull(),
  leaveTypeId: integer("leave_type_id").notNull().references(() => leaveTypesTable.id, { onDelete: "cascade" }),
  annualLimit: numeric("annual_limit", { precision: 5, scale: 1 }).notNull().default("12"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const leavePolicyStaffTable = pgTable("leave_policy_staff", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id").notNull().references(() => companiesTable.id, { onDelete: "cascade" }),
  employeeId: integer("employee_id").notNull().references(() => employeesTable.id, { onDelete: "cascade" }),
  leaveTypeId: integer("leave_type_id").notNull().references(() => leaveTypesTable.id, { onDelete: "cascade" }),
  annualLimit: numeric("annual_limit", { precision: 5, scale: 1 }).notNull().default("12"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const leaveRequestsTable = pgTable("leave_requests", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id").notNull().references(() => companiesTable.id, { onDelete: "cascade" }),
  employeeId: integer("employee_id").notNull().references(() => employeesTable.id, { onDelete: "cascade" }),
  leaveTypeId: integer("leave_type_id").notNull().references(() => leaveTypesTable.id, { onDelete: "cascade" }),
  startDate: date("start_date").notNull(),
  endDate: date("end_date").notNull(),
  days: numeric("days", { precision: 4, scale: 1 }).notNull().default("1"),
  reason: text("reason"),
  status: text("status").notNull().default("pending"),
  adjustedFrom: integer("adjusted_from"),
  rejectionReason: text("rejection_reason"),
  appliedAt: timestamp("applied_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const leaveApprovalsTable = pgTable("leave_approvals", {
  id: serial("id").primaryKey(),
  leaveRequestId: integer("leave_request_id").notNull().references(() => leaveRequestsTable.id, { onDelete: "cascade" }),
  level: integer("level").notNull().default(1),
  approverId: integer("approver_id").references(() => employeesTable.id),
  approverName: text("approver_name"),
  action: text("action").notNull(),
  remarks: text("remarks"),
  actionAt: timestamp("action_at").notNull().defaultNow(),
});

export const leaveBalancesTable = pgTable("leave_balances", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id").notNull().references(() => companiesTable.id, { onDelete: "cascade" }),
  employeeId: integer("employee_id").notNull().references(() => employeesTable.id, { onDelete: "cascade" }),
  leaveTypeId: integer("leave_type_id").notNull().references(() => leaveTypesTable.id, { onDelete: "cascade" }),
  year: integer("year").notNull(),
  allocated: numeric("allocated", { precision: 5, scale: 1 }).notNull().default("0"),
  used: numeric("used", { precision: 5, scale: 1 }).notNull().default("0"),
  carryForward: numeric("carry_forward", { precision: 5, scale: 1 }).notNull().default("0"),
  pending: numeric("pending", { precision: 5, scale: 1 }).notNull().default("0"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const holidayCalendarTable = pgTable("holiday_calendar", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id").notNull().references(() => companiesTable.id, { onDelete: "cascade" }),
  branchId: text("branch_id"),
  name: text("name").notNull(),
  date: date("date").notNull(),
  year: integer("year").notNull(),
  type: text("type").notNull().default("national"),
  description: text("description"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const leaveCarryForwardTable = pgTable("leave_carry_forward", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id").notNull().references(() => companiesTable.id, { onDelete: "cascade" }),
  employeeId: integer("employee_id").notNull().references(() => employeesTable.id, { onDelete: "cascade" }),
  leaveTypeId: integer("leave_type_id").notNull().references(() => leaveTypesTable.id, { onDelete: "cascade" }),
  fromYear: integer("from_year").notNull(),
  toYear: integer("to_year").notNull(),
  amount: numeric("amount", { precision: 5, scale: 1 }).notNull().default("0"),
  processedAt: timestamp("processed_at").notNull().defaultNow(),
  status: text("status").notNull().default("processed"),
});

export const insertLeaveTypeSchema = createInsertSchema(leaveTypesTable).omit({ id: true, createdAt: true, updatedAt: true });
export const insertLeaveDefinitionSchema = createInsertSchema(leaveDefinitionsTable).omit({ id: true, createdAt: true, updatedAt: true });
export const insertLeaveRequestSchema = createInsertSchema(leaveRequestsTable).omit({ id: true, appliedAt: true, updatedAt: true });
export const insertLeaveBalanceSchema = createInsertSchema(leaveBalancesTable).omit({ id: true, updatedAt: true });
export const insertHolidaySchema = createInsertSchema(holidayCalendarTable).omit({ id: true, createdAt: true });

export type LeaveType = typeof leaveTypesTable.$inferSelect;
export type LeaveDefinition = typeof leaveDefinitionsTable.$inferSelect;
export type LeaveRequest = typeof leaveRequestsTable.$inferSelect;
export type LeaveBalance = typeof leaveBalancesTable.$inferSelect;
export type HolidayCalendar = typeof holidayCalendarTable.$inferSelect;
export type LeaveCarryForward = typeof leaveCarryForwardTable.$inferSelect;

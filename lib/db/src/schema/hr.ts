import { pgTable, serial, text, timestamp, boolean, integer, numeric, date } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { companiesTable } from "./companies";
import { employeesTable } from "./employees";

export const attendanceTable = pgTable("attendance", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id").notNull().references(() => companiesTable.id, { onDelete: "cascade" }),
  employeeId: integer("employee_id").notNull().references(() => employeesTable.id, { onDelete: "cascade" }),
  date: date("date").notNull(),
  checkIn: text("check_in"),
  checkOut: text("check_out"),
  status: text("status").notNull().default("present"),
  lateMinutes: integer("late_minutes").default(0),
  workHours: numeric("work_hours", { precision: 4, scale: 2 }).default("0"),
  notes: text("notes"),
  entryType: text("entry_type").notNull().default("manual"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const salaryComponentsTable = pgTable("salary_components", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id").notNull().references(() => companiesTable.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  type: text("type").notNull().default("allowance"),
  calculationType: text("calculation_type").notNull().default("fixed"),
  value: numeric("value", { precision: 10, scale: 2 }).notNull().default("0"),
  isDefault: boolean("is_default").notNull().default(false),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const payrollRecordsTable = pgTable("payroll_records", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id").notNull().references(() => companiesTable.id, { onDelete: "cascade" }),
  employeeId: integer("employee_id").notNull().references(() => employeesTable.id, { onDelete: "cascade" }),
  month: integer("month").notNull(),
  year: integer("year").notNull(),
  basicSalary: numeric("basic_salary", { precision: 15, scale: 2 }).notNull().default("0"),
  totalAllowances: numeric("total_allowances", { precision: 15, scale: 2 }).notNull().default("0"),
  totalDeductions: numeric("total_deductions", { precision: 15, scale: 2 }).notNull().default("0"),
  grossSalary: numeric("gross_salary", { precision: 15, scale: 2 }).notNull().default("0"),
  netSalary: numeric("net_salary", { precision: 15, scale: 2 }).notNull().default("0"),
  workingDays: integer("working_days").default(0),
  presentDays: integer("present_days").default(0),
  leaveDays: numeric("leave_days", { precision: 4, scale: 1 }).default("0"),
  status: text("status").notNull().default("draft"),
  processedAt: timestamp("processed_at"),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const staffWorkloadTable = pgTable("staff_workload", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id").notNull().references(() => companiesTable.id, { onDelete: "cascade" }),
  employeeId: integer("employee_id").notNull().references(() => employeesTable.id, { onDelete: "cascade" }),
  taskTitle: text("task_title").notNull(),
  taskDescription: text("task_description"),
  priority: text("priority").notNull().default("medium"),
  dueDate: date("due_date"),
  estimatedHours: numeric("estimated_hours", { precision: 5, scale: 1 }).default("0"),
  actualHours: numeric("actual_hours", { precision: 5, scale: 1 }).default("0"),
  status: text("status").notNull().default("pending"),
  approvalStatus: text("approval_status").notNull().default("pending"),
  approverId: integer("approver_id").references(() => employeesTable.id),
  approvedAt: timestamp("approved_at"),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const employeeBankInfoTable = pgTable("employee_bank_info", {
  id: serial("id").primaryKey(),
  employeeId: integer("employee_id").notNull().references(() => employeesTable.id, { onDelete: "cascade" }),
  bankName: text("bank_name"),
  accountNumber: text("account_number"),
  accountHolderName: text("account_holder_name"),
  ifscCode: text("ifsc_code"),
  branchName: text("branch_name"),
  upiId: text("upi_id"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertAttendanceSchema = createInsertSchema(attendanceTable).omit({ id: true, createdAt: true, updatedAt: true });
export const insertSalaryComponentSchema = createInsertSchema(salaryComponentsTable).omit({ id: true, createdAt: true });
export const insertPayrollRecordSchema = createInsertSchema(payrollRecordsTable).omit({ id: true, createdAt: true, updatedAt: true });
export const insertStaffWorkloadSchema = createInsertSchema(staffWorkloadTable).omit({ id: true, createdAt: true, updatedAt: true });

export type Attendance = typeof attendanceTable.$inferSelect;
export type SalaryComponent = typeof salaryComponentsTable.$inferSelect;
export type PayrollRecord = typeof payrollRecordsTable.$inferSelect;
export type StaffWorkload = typeof staffWorkloadTable.$inferSelect;
export type EmployeeBankInfo = typeof employeeBankInfoTable.$inferSelect;

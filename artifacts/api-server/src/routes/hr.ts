import { Router, type IRouter } from "express";
import { db, attendanceTable, salaryComponentsTable, payrollRecordsTable, staffWorkloadTable, employeeBankInfoTable, employeesTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";

const router: IRouter = Router();

router.get("/companies/:companyId/attendance", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const { month, year, employeeId } = req.query;
  let query = db.select().from(attendanceTable).where(eq(attendanceTable.companyId, companyId));
  const rows = await db.select().from(attendanceTable).where(eq(attendanceTable.companyId, companyId)).orderBy(desc(attendanceTable.date));
  return res.json(rows);
});

router.post("/companies/:companyId/attendance", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const { employeeId, date, checkIn, checkOut, status, notes, lateMinutes, workHours } = req.body;
  if (!employeeId || !date) return res.status(400).json({ error: "Employee and date required" });
  const [item] = await db.insert(attendanceTable).values({
    companyId, employeeId, date, checkIn, checkOut, status: status ?? "present",
    notes, lateMinutes: lateMinutes ?? 0, workHours: workHours?.toString() ?? "0", entryType: "manual",
  }).returning();
  return res.status(201).json(item);
});

router.patch("/companies/:companyId/attendance/:id", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const id = parseInt(req.params.id);
  const { checkIn, checkOut, status, notes, lateMinutes, workHours } = req.body;
  const [updated] = await db.update(attendanceTable).set({
    ...(checkIn !== undefined && { checkIn }), ...(checkOut !== undefined && { checkOut }),
    ...(status && { status }), ...(notes !== undefined && { notes }),
    ...(lateMinutes !== undefined && { lateMinutes }), ...(workHours !== undefined && { workHours: workHours.toString() }),
    updatedAt: new Date(),
  }).where(and(eq(attendanceTable.id, id), eq(attendanceTable.companyId, companyId))).returning();
  return res.json(updated);
});

router.get("/companies/:companyId/salary-components", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const items = await db.select().from(salaryComponentsTable).where(eq(salaryComponentsTable.companyId, companyId));
  return res.json(items);
});

router.post("/companies/:companyId/salary-components", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const { name, type, calculationType, value, isDefault } = req.body;
  if (!name) return res.status(400).json({ error: "Name required" });
  const [item] = await db.insert(salaryComponentsTable).values({
    companyId, name, type: type ?? "allowance", calculationType: calculationType ?? "fixed",
    value: value?.toString() ?? "0", isDefault: isDefault ?? false,
  }).returning();
  return res.status(201).json(item);
});

router.patch("/companies/:companyId/salary-components/:id", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const id = parseInt(req.params.id);
  const { name, type, calculationType, value, isDefault, isActive } = req.body;
  const [updated] = await db.update(salaryComponentsTable).set({
    ...(name && { name }), ...(type && { type }), ...(calculationType && { calculationType }),
    ...(value !== undefined && { value: value.toString() }), ...(isDefault !== undefined && { isDefault }),
    ...(isActive !== undefined && { isActive }),
  }).where(and(eq(salaryComponentsTable.id, id), eq(salaryComponentsTable.companyId, companyId))).returning();
  return res.json(updated);
});

router.delete("/companies/:companyId/salary-components/:id", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const id = parseInt(req.params.id);
  await db.delete(salaryComponentsTable).where(and(eq(salaryComponentsTable.id, id), eq(salaryComponentsTable.companyId, companyId)));
  return res.json({ success: true });
});

router.get("/companies/:companyId/payroll", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const { month, year } = req.query;
  const records = await db.select().from(payrollRecordsTable).where(eq(payrollRecordsTable.companyId, companyId)).orderBy(desc(payrollRecordsTable.createdAt));
  return res.json(records);
});

router.post("/companies/:companyId/payroll/process", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const { employeeId, month, year, basicSalary, totalAllowances, totalDeductions, workingDays, presentDays, leaveDays, notes } = req.body;
  if (!employeeId || !month || !year) return res.status(400).json({ error: "Employee, month, year required" });
  const gross = parseFloat(basicSalary || 0) + parseFloat(totalAllowances || 0);
  const net = gross - parseFloat(totalDeductions || 0);
  const [item] = await db.insert(payrollRecordsTable).values({
    companyId, employeeId, month, year,
    basicSalary: basicSalary?.toString() ?? "0",
    totalAllowances: totalAllowances?.toString() ?? "0",
    totalDeductions: totalDeductions?.toString() ?? "0",
    grossSalary: gross.toString(), netSalary: net.toString(),
    workingDays: workingDays ?? 0, presentDays: presentDays ?? 0,
    leaveDays: leaveDays?.toString() ?? "0",
    status: "draft", notes,
  }).returning();
  return res.status(201).json(item);
});

router.patch("/companies/:companyId/payroll/:id/finalize", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const id = parseInt(req.params.id);
  const [updated] = await db.update(payrollRecordsTable).set({ status: "finalized", processedAt: new Date(), updatedAt: new Date() })
    .where(and(eq(payrollRecordsTable.id, id), eq(payrollRecordsTable.companyId, companyId))).returning();
  return res.json(updated);
});

router.get("/companies/:companyId/workload", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const tasks = await db.select().from(staffWorkloadTable).where(eq(staffWorkloadTable.companyId, companyId)).orderBy(desc(staffWorkloadTable.createdAt));
  return res.json(tasks);
});

router.post("/companies/:companyId/workload", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const { employeeId, taskTitle, taskDescription, priority, dueDate, estimatedHours } = req.body;
  if (!employeeId || !taskTitle) return res.status(400).json({ error: "Employee and task title required" });
  const [item] = await db.insert(staffWorkloadTable).values({
    companyId, employeeId, taskTitle, taskDescription, priority: priority ?? "medium",
    dueDate, estimatedHours: estimatedHours?.toString() ?? "0",
    status: "pending", approvalStatus: "pending",
  }).returning();
  return res.status(201).json(item);
});

router.patch("/companies/:companyId/workload/:id/approve", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const id = parseInt(req.params.id);
  const { approverId } = req.body;
  const [updated] = await db.update(staffWorkloadTable).set({
    approvalStatus: "approved", approverId, approvedAt: new Date(), updatedAt: new Date(),
  }).where(and(eq(staffWorkloadTable.id, id), eq(staffWorkloadTable.companyId, companyId))).returning();
  return res.json(updated);
});

router.patch("/companies/:companyId/workload/:id/reject", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const id = parseInt(req.params.id);
  const [updated] = await db.update(staffWorkloadTable).set({
    approvalStatus: "rejected", updatedAt: new Date(),
  }).where(and(eq(staffWorkloadTable.id, id), eq(staffWorkloadTable.companyId, companyId))).returning();
  return res.json(updated);
});

router.patch("/companies/:companyId/workload/:id/complete", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const id = parseInt(req.params.id);
  const { actualHours } = req.body;
  const [updated] = await db.update(staffWorkloadTable).set({
    status: "completed", actualHours: actualHours?.toString(), completedAt: new Date(), updatedAt: new Date(),
  }).where(and(eq(staffWorkloadTable.id, id), eq(staffWorkloadTable.companyId, companyId))).returning();
  return res.json(updated);
});

router.get("/employees/:employeeId/bank-info", async (req, res) => {
  const employeeId = parseInt(req.params.employeeId);
  const [info] = await db.select().from(employeeBankInfoTable).where(eq(employeeBankInfoTable.employeeId, employeeId));
  return res.json(info || null);
});

router.post("/employees/:employeeId/bank-info", async (req, res) => {
  const employeeId = parseInt(req.params.employeeId);
  const { bankName, accountNumber, accountHolderName, ifscCode, branchName, upiId } = req.body;
  const existing = await db.select().from(employeeBankInfoTable).where(eq(employeeBankInfoTable.employeeId, employeeId));
  if (existing.length > 0) {
    const [updated] = await db.update(employeeBankInfoTable).set({
      bankName, accountNumber, accountHolderName, ifscCode, branchName, upiId, updatedAt: new Date(),
    }).where(eq(employeeBankInfoTable.employeeId, employeeId)).returning();
    return res.json(updated);
  }
  const [item] = await db.insert(employeeBankInfoTable).values({ employeeId, bankName, accountNumber, accountHolderName, ifscCode, branchName, upiId }).returning();
  return res.status(201).json(item);
});

export default router;

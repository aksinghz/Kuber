import { Router, type IRouter } from "express";
import { db, leaveTypesTable, leaveDefinitionsTable, leavePolicyRolesTable, leavePolicyStaffTable, leaveRequestsTable, leaveApprovalsTable, leaveBalancesTable, holidayCalendarTable, leaveCarryForwardTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";

const router: IRouter = Router();

router.get("/companies/:companyId/leave-types", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const items = await db.select().from(leaveTypesTable).where(eq(leaveTypesTable.companyId, companyId)).orderBy(leaveTypesTable.name);
  return res.json(items);
});

router.post("/companies/:companyId/leave-types", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const { name, code, description, color, isPaid } = req.body;
  if (!name || !code) return res.status(400).json({ error: "Name and code required" });
  const [item] = await db.insert(leaveTypesTable).values({ companyId, name, code, description, color, isPaid: isPaid ?? true }).returning();
  return res.status(201).json(item);
});

router.patch("/companies/:companyId/leave-types/:id", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const id = parseInt(req.params.id);
  const { name, code, description, color, isPaid, isActive } = req.body;
  const [updated] = await db.update(leaveTypesTable).set({
    ...(name && { name }), ...(code && { code }), ...(description !== undefined && { description }),
    ...(color && { color }), ...(isPaid !== undefined && { isPaid }), ...(isActive !== undefined && { isActive }),
    updatedAt: new Date(),
  }).where(and(eq(leaveTypesTable.id, id), eq(leaveTypesTable.companyId, companyId))).returning();
  return res.json(updated);
});

router.delete("/companies/:companyId/leave-types/:id", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const id = parseInt(req.params.id);
  await db.delete(leaveTypesTable).where(and(eq(leaveTypesTable.id, id), eq(leaveTypesTable.companyId, companyId)));
  return res.json({ success: true });
});

router.get("/companies/:companyId/leave-definitions", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const items = await db.select().from(leaveDefinitionsTable).where(eq(leaveDefinitionsTable.companyId, companyId));
  return res.json(items);
});

router.post("/companies/:companyId/leave-definitions", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const { leaveTypeId, annualLimit, accrualType, carryForwardEnabled, carryForwardLimit, minDays, maxDays, requiresApproval, noticeDays } = req.body;
  const [item] = await db.insert(leaveDefinitionsTable).values({
    companyId, leaveTypeId, annualLimit: annualLimit?.toString(), accrualType, carryForwardEnabled, carryForwardLimit: carryForwardLimit?.toString(),
    minDays: minDays?.toString(), maxDays: maxDays?.toString(), requiresApproval, noticeDays,
  }).returning();
  return res.status(201).json(item);
});

router.patch("/companies/:companyId/leave-definitions/:id", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const id = parseInt(req.params.id);
  const body = req.body;
  const [updated] = await db.update(leaveDefinitionsTable).set({
    ...(body.annualLimit !== undefined && { annualLimit: body.annualLimit.toString() }),
    ...(body.accrualType && { accrualType: body.accrualType }),
    ...(body.carryForwardEnabled !== undefined && { carryForwardEnabled: body.carryForwardEnabled }),
    ...(body.carryForwardLimit !== undefined && { carryForwardLimit: body.carryForwardLimit.toString() }),
    ...(body.requiresApproval !== undefined && { requiresApproval: body.requiresApproval }),
    ...(body.noticeDays !== undefined && { noticeDays: body.noticeDays }),
    updatedAt: new Date(),
  }).where(and(eq(leaveDefinitionsTable.id, id), eq(leaveDefinitionsTable.companyId, companyId))).returning();
  return res.json(updated);
});

router.get("/companies/:companyId/leave-policy/roles", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const items = await db.select().from(leavePolicyRolesTable).where(eq(leavePolicyRolesTable.companyId, companyId));
  return res.json(items);
});

router.post("/companies/:companyId/leave-policy/roles", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const { role, leaveTypeId, annualLimit } = req.body;
  const [item] = await db.insert(leavePolicyRolesTable).values({ companyId, role, leaveTypeId, annualLimit: annualLimit?.toString() }).returning();
  return res.status(201).json(item);
});

router.get("/companies/:companyId/leave-policy/staff", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const items = await db.select().from(leavePolicyStaffTable).where(eq(leavePolicyStaffTable.companyId, companyId));
  return res.json(items);
});

router.post("/companies/:companyId/leave-policy/staff", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const { employeeId, leaveTypeId, annualLimit } = req.body;
  const [item] = await db.insert(leavePolicyStaffTable).values({ companyId, employeeId, leaveTypeId, annualLimit: annualLimit?.toString() }).returning();
  return res.status(201).json(item);
});

router.get("/companies/:companyId/leave-requests", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const requests = await db.select().from(leaveRequestsTable).where(eq(leaveRequestsTable.companyId, companyId)).orderBy(desc(leaveRequestsTable.appliedAt));
  return res.json(requests);
});

router.post("/companies/:companyId/leave-requests", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const { employeeId, leaveTypeId, startDate, endDate, days, reason } = req.body;
  if (!employeeId || !leaveTypeId || !startDate || !endDate) return res.status(400).json({ error: "Required fields missing" });
  const [item] = await db.insert(leaveRequestsTable).values({
    companyId, employeeId, leaveTypeId, startDate, endDate, days: days?.toString() ?? "1", reason, status: "pending",
  }).returning();
  return res.status(201).json(item);
});

router.patch("/companies/:companyId/leave-requests/:id/approve", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const id = parseInt(req.params.id);
  const { approverId, approverName, remarks } = req.body;
  const [updated] = await db.update(leaveRequestsTable).set({ status: "approved", updatedAt: new Date() })
    .where(and(eq(leaveRequestsTable.id, id), eq(leaveRequestsTable.companyId, companyId))).returning();
  await db.insert(leaveApprovalsTable).values({ leaveRequestId: id, action: "approved", approverId, approverName, remarks });
  return res.json(updated);
});

router.patch("/companies/:companyId/leave-requests/:id/reject", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const id = parseInt(req.params.id);
  const { rejectionReason, approverId, approverName } = req.body;
  const [updated] = await db.update(leaveRequestsTable).set({ status: "rejected", rejectionReason, updatedAt: new Date() })
    .where(and(eq(leaveRequestsTable.id, id), eq(leaveRequestsTable.companyId, companyId))).returning();
  await db.insert(leaveApprovalsTable).values({ leaveRequestId: id, action: "rejected", approverId, approverName, remarks: rejectionReason });
  return res.json(updated);
});

router.patch("/companies/:companyId/leave-requests/:id/adjust", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const id = parseInt(req.params.id);
  const { startDate, endDate, days, reason } = req.body;
  const [updated] = await db.update(leaveRequestsTable).set({
    ...(startDate && { startDate }), ...(endDate && { endDate }),
    ...(days !== undefined && { days: days.toString() }), ...(reason && { reason }),
    status: "pending", updatedAt: new Date(),
  }).where(and(eq(leaveRequestsTable.id, id), eq(leaveRequestsTable.companyId, companyId))).returning();
  return res.json(updated);
});

router.get("/companies/:companyId/leave-balances", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const year = parseInt(req.query.year as string) || new Date().getFullYear();
  const balances = await db.select().from(leaveBalancesTable)
    .where(and(eq(leaveBalancesTable.companyId, companyId), eq(leaveBalancesTable.year, year)));
  return res.json(balances);
});

router.post("/companies/:companyId/leave-balances/forward", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const { employeeId, leaveTypeId, fromYear, toYear, amount } = req.body;
  const [item] = await db.insert(leaveCarryForwardTable).values({
    companyId, employeeId, leaveTypeId, fromYear, toYear, amount: amount?.toString(),
  }).returning();
  return res.status(201).json(item);
});

router.get("/companies/:companyId/holidays", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const year = parseInt(req.query.year as string) || new Date().getFullYear();
  const items = await db.select().from(holidayCalendarTable)
    .where(and(eq(holidayCalendarTable.companyId, companyId), eq(holidayCalendarTable.year, year)))
    .orderBy(holidayCalendarTable.date);
  return res.json(items);
});

router.post("/companies/:companyId/holidays", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const { name, date, year, type, description, branchId } = req.body;
  if (!name || !date) return res.status(400).json({ error: "Name and date required" });
  const [item] = await db.insert(holidayCalendarTable).values({
    companyId, name, date, year: year || new Date(date).getFullYear(), type: type || "national", description, branchId,
  }).returning();
  return res.status(201).json(item);
});

router.delete("/companies/:companyId/holidays/:id", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const id = parseInt(req.params.id);
  await db.delete(holidayCalendarTable).where(and(eq(holidayCalendarTable.id, id), eq(holidayCalendarTable.companyId, companyId)));
  return res.json({ success: true });
});

router.get("/companies/:companyId/carry-forward", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const items = await db.select().from(leaveCarryForwardTable).where(eq(leaveCarryForwardTable.companyId, companyId)).orderBy(desc(leaveCarryForwardTable.processedAt));
  return res.json(items);
});

export default router;

import { Router, type IRouter } from "express";
import { db, employeesTable } from "@workspace/db";
import { eq, and, desc, isNull } from "drizzle-orm";

const router: IRouter = Router();

function parseEmployee(e: any) {
  return { ...e, salary: parseFloat(e.salary) || 0 };
}

router.get("/companies/:companyId/employees", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const { branchId } = req.query as { branchId?: string };

  const conditions: any[] = [eq(employeesTable.companyId, companyId)];
  if (branchId) conditions.push(eq(employeesTable.branchId, parseInt(branchId)));

  const employees = await db.select().from(employeesTable).where(and(...conditions)).orderBy(desc(employeesTable.createdAt));
  return res.json(employees.map(parseEmployee));
});

router.post("/companies/:companyId/employees", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const { name, employeeCode, designation, department, phone, email, salary, joiningDate, branchId } = req.body;
  if (!name) return res.status(400).json({ error: "Name required" });

  const [employee] = await db.insert(employeesTable).values({
    companyId, name, employeeCode, designation, department, phone, email,
    branchId: branchId || null,
    salary: (salary || 0).toString(),
    joiningDate: new Date(joiningDate || Date.now()),
  }).returning();

  return res.status(201).json(parseEmployee(employee));
});

router.get("/companies/:companyId/employees/:employeeId", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const employeeId = parseInt(req.params.employeeId);
  const [employee] = await db.select().from(employeesTable)
    .where(and(eq(employeesTable.id, employeeId), eq(employeesTable.companyId, companyId)));
  if (!employee) return res.status(404).json({ error: "Not found" });
  return res.json(parseEmployee(employee));
});

router.patch("/companies/:companyId/employees/:employeeId", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const employeeId = parseInt(req.params.employeeId);
  const { name, employeeCode, designation, department, phone, email, salary, branchId } = req.body;

  const [updated] = await db.update(employeesTable).set({
    ...(name && { name }),
    ...(employeeCode !== undefined && { employeeCode }),
    ...(designation !== undefined && { designation }),
    ...(department !== undefined && { department }),
    ...(phone !== undefined && { phone }),
    ...(email !== undefined && { email }),
    ...(salary !== undefined && { salary: salary.toString() }),
    ...(branchId !== undefined && { branchId: branchId || null }),
    updatedAt: new Date(),
  }).where(and(eq(employeesTable.id, employeeId), eq(employeesTable.companyId, companyId))).returning();

  return res.json(parseEmployee(updated));
});

router.delete("/companies/:companyId/employees/:employeeId", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const employeeId = parseInt(req.params.employeeId);
  await db.delete(employeesTable).where(and(eq(employeesTable.id, employeeId), eq(employeesTable.companyId, companyId)));
  return res.json({ success: true, message: "Employee deleted" });
});

export default router;

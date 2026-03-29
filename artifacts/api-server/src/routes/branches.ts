import { Router, type IRouter } from "express";
import { db, branchesTable, warehousesTable } from "@workspace/db";
import { eq, and, desc, sql } from "drizzle-orm";

const router: IRouter = Router();

// ── BRANCHES ────────────────────────────────────────────────────────────────

router.get("/companies/:companyId/branches", async (req, res) => {
  const companyId = parseInt(req.params.companyId);

  const branches = await db.select({
    id: branchesTable.id,
    companyId: branchesTable.companyId,
    name: branchesTable.name,
    code: branchesTable.code,
    address: branchesTable.address,
    city: branchesTable.city,
    state: branchesTable.state,
    phone: branchesTable.phone,
    email: branchesTable.email,
    isActive: branchesTable.isActive,
    createdAt: branchesTable.createdAt,
    updatedAt: branchesTable.updatedAt,
    warehouseCount: sql<number>`(SELECT COUNT(*) FROM warehouses w WHERE w.branch_id = branches.id AND w.company_id = ${companyId})`,
  }).from(branchesTable)
    .where(eq(branchesTable.companyId, companyId))
    .orderBy(desc(branchesTable.createdAt));

  return res.json(branches.map(b => ({ ...b, warehouseCount: Number(b.warehouseCount) })));
});

router.post("/companies/:companyId/branches", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const { name, code, address, city, state, phone, email } = req.body;
  if (!name) return res.status(400).json({ error: "Branch name required" });

  const [branch] = await db.insert(branchesTable).values({
    companyId, name, code: code || null, address: address || null,
    city: city || null, state: state || null, phone: phone || null, email: email || null,
  }).returning();

  return res.status(201).json(branch);
});

router.get("/companies/:companyId/branches/:branchId", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const branchId = parseInt(req.params.branchId);
  const [branch] = await db.select().from(branchesTable)
    .where(and(eq(branchesTable.id, branchId), eq(branchesTable.companyId, companyId)));
  if (!branch) return res.status(404).json({ error: "Branch not found" });
  return res.json(branch);
});

router.patch("/companies/:companyId/branches/:branchId", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const branchId = parseInt(req.params.branchId);
  const { name, code, address, city, state, phone, email, isActive } = req.body;

  const [updated] = await db.update(branchesTable).set({
    ...(name !== undefined && { name }),
    ...(code !== undefined && { code }),
    ...(address !== undefined && { address }),
    ...(city !== undefined && { city }),
    ...(state !== undefined && { state }),
    ...(phone !== undefined && { phone }),
    ...(email !== undefined && { email }),
    ...(isActive !== undefined && { isActive }),
    updatedAt: new Date(),
  }).where(and(eq(branchesTable.id, branchId), eq(branchesTable.companyId, companyId))).returning();

  if (!updated) return res.status(404).json({ error: "Branch not found" });
  return res.json(updated);
});

router.delete("/companies/:companyId/branches/:branchId", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const branchId = parseInt(req.params.branchId);
  await db.delete(branchesTable).where(and(eq(branchesTable.id, branchId), eq(branchesTable.companyId, companyId)));
  return res.json({ success: true, message: "Branch deleted" });
});

// ── WAREHOUSES ──────────────────────────────────────────────────────────────

router.get("/companies/:companyId/warehouses", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const { branchId } = req.query as { branchId?: string };

  const conditions = [eq(warehousesTable.companyId, companyId)];
  if (branchId) conditions.push(eq(warehousesTable.branchId, parseInt(branchId)));

  const warehouses = await db.select({
    id: warehousesTable.id,
    companyId: warehousesTable.companyId,
    branchId: warehousesTable.branchId,
    branchName: branchesTable.name,
    name: warehousesTable.name,
    code: warehousesTable.code,
    address: warehousesTable.address,
    isActive: warehousesTable.isActive,
    createdAt: warehousesTable.createdAt,
    updatedAt: warehousesTable.updatedAt,
  }).from(warehousesTable)
    .leftJoin(branchesTable, eq(warehousesTable.branchId, branchesTable.id))
    .where(and(...conditions))
    .orderBy(desc(warehousesTable.createdAt));

  return res.json(warehouses);
});

router.post("/companies/:companyId/warehouses", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const { branchId, name, code, address } = req.body;
  if (!name) return res.status(400).json({ error: "Warehouse name required" });

  const [warehouse] = await db.insert(warehousesTable).values({
    companyId,
    branchId: branchId || null,
    name,
    code: code || null,
    address: address || null,
  }).returning();

  return res.status(201).json(warehouse);
});

router.get("/companies/:companyId/warehouses/:warehouseId", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const warehouseId = parseInt(req.params.warehouseId);
  const [warehouse] = await db.select().from(warehousesTable)
    .where(and(eq(warehousesTable.id, warehouseId), eq(warehousesTable.companyId, companyId)));
  if (!warehouse) return res.status(404).json({ error: "Warehouse not found" });
  return res.json(warehouse);
});

router.patch("/companies/:companyId/warehouses/:warehouseId", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const warehouseId = parseInt(req.params.warehouseId);
  const { branchId, name, code, address, isActive } = req.body;

  const [updated] = await db.update(warehousesTable).set({
    ...(branchId !== undefined && { branchId: branchId || null }),
    ...(name !== undefined && { name }),
    ...(code !== undefined && { code }),
    ...(address !== undefined && { address }),
    ...(isActive !== undefined && { isActive }),
    updatedAt: new Date(),
  }).where(and(eq(warehousesTable.id, warehouseId), eq(warehousesTable.companyId, companyId))).returning();

  if (!updated) return res.status(404).json({ error: "Warehouse not found" });
  return res.json(updated);
});

router.delete("/companies/:companyId/warehouses/:warehouseId", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const warehouseId = parseInt(req.params.warehouseId);
  await db.delete(warehousesTable).where(and(eq(warehousesTable.id, warehouseId), eq(warehousesTable.companyId, companyId)));
  return res.json({ success: true, message: "Warehouse deleted" });
});

export default router;

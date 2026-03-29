import { Router, type IRouter } from "express";
import { db, chartOfAccountsTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";

const router: IRouter = Router();

router.get("/companies/:companyId/chart-of-accounts", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const items = await db.select().from(chartOfAccountsTable)
    .where(eq(chartOfAccountsTable.companyId, companyId))
    .orderBy(chartOfAccountsTable.accountCode);
  return res.json(items);
});

router.post("/companies/:companyId/chart-of-accounts", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const { accountCode, accountName, accountType, parentId, description, isActive } = req.body;
  if (!accountCode || !accountName) return res.status(400).json({ error: "Account code and name required" });

  const [item] = await db.insert(chartOfAccountsTable).values({
    companyId,
    accountCode,
    accountName,
    accountType: accountType || "asset",
    parentId: parentId || null,
    description: description || null,
    isActive: isActive !== undefined ? isActive : true,
  }).returning();

  return res.status(201).json(item);
});

router.get("/companies/:companyId/chart-of-accounts/:accountId", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const accountId = parseInt(req.params.accountId);
  const [item] = await db.select().from(chartOfAccountsTable)
    .where(and(eq(chartOfAccountsTable.id, accountId), eq(chartOfAccountsTable.companyId, companyId)));
  if (!item) return res.status(404).json({ error: "Not found" });
  return res.json(item);
});

router.patch("/companies/:companyId/chart-of-accounts/:accountId", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const accountId = parseInt(req.params.accountId);
  const { accountCode, accountName, accountType, parentId, description, isActive } = req.body;

  const updates: any = { updatedAt: new Date() };
  if (accountCode !== undefined) updates.accountCode = accountCode;
  if (accountName !== undefined) updates.accountName = accountName;
  if (accountType !== undefined) updates.accountType = accountType;
  if (parentId !== undefined) updates.parentId = parentId;
  if (description !== undefined) updates.description = description;
  if (isActive !== undefined) updates.isActive = isActive;

  const [updated] = await db.update(chartOfAccountsTable).set(updates)
    .where(and(eq(chartOfAccountsTable.id, accountId), eq(chartOfAccountsTable.companyId, companyId)))
    .returning();
  if (!updated) return res.status(404).json({ error: "Not found" });
  return res.json(updated);
});

router.delete("/companies/:companyId/chart-of-accounts/:accountId", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const accountId = parseInt(req.params.accountId);
  await db.delete(chartOfAccountsTable)
    .where(and(eq(chartOfAccountsTable.id, accountId), eq(chartOfAccountsTable.companyId, companyId)));
  return res.json({ success: true, message: "Account deleted" });
});

export default router;

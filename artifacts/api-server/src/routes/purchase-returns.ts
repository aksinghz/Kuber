import { Router, type IRouter } from "express";
import { db, purchaseReturnsTable, contactsTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";

const router: IRouter = Router();

function parseReturn(r: any) {
  return {
    ...r,
    totalAmount: parseFloat(r.totalAmount) || 0,
    items: typeof r.items === "string" ? JSON.parse(r.items) : (r.items || []),
  };
}

let returnCounter = 1000;

router.get("/companies/:companyId/purchase-returns", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const items = await db.select().from(purchaseReturnsTable)
    .where(eq(purchaseReturnsTable.companyId, companyId))
    .orderBy(desc(purchaseReturnsTable.createdAt));
  return res.json(items.map(parseReturn));
});

router.post("/companies/:companyId/purchase-returns", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const { purchaseId, returnDate, contactId, items, totalAmount, reason, status } = req.body;
  if (!items?.length) return res.status(400).json({ error: "At least one item required" });

  let contactName: string | null = null;
  if (contactId) {
    const [c] = await db.select().from(contactsTable).where(eq(contactsTable.id, contactId));
    contactName = c?.name || null;
  }

  returnCounter++;
  const returnNumber = `PR-${new Date().getFullYear()}-${String(returnCounter).padStart(4, "0")}`;

  const [item] = await db.insert(purchaseReturnsTable).values({
    companyId,
    purchaseId: purchaseId || null,
    returnNumber,
    returnDate: returnDate ? new Date(returnDate) : new Date(),
    contactId: contactId || null,
    contactName,
    items,
    totalAmount: (totalAmount || 0).toString(),
    reason: reason || null,
    status: status || "pending",
  }).returning();

  return res.status(201).json(parseReturn(item));
});

router.get("/companies/:companyId/purchase-returns/:returnId", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const returnId = parseInt(req.params.returnId);
  const [item] = await db.select().from(purchaseReturnsTable)
    .where(and(eq(purchaseReturnsTable.id, returnId), eq(purchaseReturnsTable.companyId, companyId)));
  if (!item) return res.status(404).json({ error: "Not found" });
  return res.json(parseReturn(item));
});

router.patch("/companies/:companyId/purchase-returns/:returnId", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const returnId = parseInt(req.params.returnId);
  const { status, reason } = req.body;

  const updates: any = { updatedAt: new Date() };
  if (status !== undefined) updates.status = status;
  if (reason !== undefined) updates.reason = reason;

  const [updated] = await db.update(purchaseReturnsTable).set(updates)
    .where(and(eq(purchaseReturnsTable.id, returnId), eq(purchaseReturnsTable.companyId, companyId)))
    .returning();
  if (!updated) return res.status(404).json({ error: "Not found" });
  return res.json(parseReturn(updated));
});

router.delete("/companies/:companyId/purchase-returns/:returnId", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const returnId = parseInt(req.params.returnId);
  await db.delete(purchaseReturnsTable)
    .where(and(eq(purchaseReturnsTable.id, returnId), eq(purchaseReturnsTable.companyId, companyId)));
  return res.json({ success: true, message: "Purchase return deleted" });
});

export default router;

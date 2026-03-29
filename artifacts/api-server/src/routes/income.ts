import { Router, type IRouter } from "express";
import { db, incomeTable, contactsTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";

const router: IRouter = Router();

function parseIncome(i: any) {
  return {
    ...i,
    amount: parseFloat(i.amount) || 0,
    taxAmount: parseFloat(i.taxAmount) || 0,
  };
}

router.get("/companies/:companyId/income", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const items = await db.select().from(incomeTable)
    .where(eq(incomeTable.companyId, companyId))
    .orderBy(desc(incomeTable.createdAt));
  return res.json(items.map(parseIncome));
});

router.post("/companies/:companyId/income", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const { title, category, amount, taxAmount, incomeDate, paymentMode, referenceNo, contactId, notes } = req.body;
  if (!title || !amount) return res.status(400).json({ error: "Title and amount required" });

  let contactName: string | null = null;
  if (contactId) {
    const [c] = await db.select().from(contactsTable).where(eq(contactsTable.id, contactId));
    contactName = c?.name || null;
  }

  const [item] = await db.insert(incomeTable).values({
    companyId,
    title,
    category: category || "other",
    amount: amount.toString(),
    taxAmount: (taxAmount || 0).toString(),
    incomeDate: incomeDate ? new Date(incomeDate) : new Date(),
    paymentMode: paymentMode || "cash",
    referenceNo: referenceNo || null,
    contactId: contactId || null,
    contactName,
    notes: notes || null,
  }).returning();

  return res.status(201).json(parseIncome(item));
});

router.get("/companies/:companyId/income/:incomeId", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const incomeId = parseInt(req.params.incomeId);
  const [item] = await db.select().from(incomeTable)
    .where(and(eq(incomeTable.id, incomeId), eq(incomeTable.companyId, companyId)));
  if (!item) return res.status(404).json({ error: "Not found" });
  return res.json(parseIncome(item));
});

router.patch("/companies/:companyId/income/:incomeId", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const incomeId = parseInt(req.params.incomeId);
  const { title, category, amount, taxAmount, incomeDate, paymentMode, referenceNo, contactId, notes } = req.body;

  const updates: any = { updatedAt: new Date() };
  if (title !== undefined) updates.title = title;
  if (category !== undefined) updates.category = category;
  if (amount !== undefined) updates.amount = amount.toString();
  if (taxAmount !== undefined) updates.taxAmount = taxAmount.toString();
  if (incomeDate !== undefined) updates.incomeDate = new Date(incomeDate);
  if (paymentMode !== undefined) updates.paymentMode = paymentMode;
  if (referenceNo !== undefined) updates.referenceNo = referenceNo;
  if (contactId !== undefined) updates.contactId = contactId;
  if (notes !== undefined) updates.notes = notes;

  const [updated] = await db.update(incomeTable).set(updates)
    .where(and(eq(incomeTable.id, incomeId), eq(incomeTable.companyId, companyId)))
    .returning();
  if (!updated) return res.status(404).json({ error: "Not found" });
  return res.json(parseIncome(updated));
});

router.delete("/companies/:companyId/income/:incomeId", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const incomeId = parseInt(req.params.incomeId);
  await db.delete(incomeTable).where(and(eq(incomeTable.id, incomeId), eq(incomeTable.companyId, companyId)));
  return res.json({ success: true, message: "Income deleted" });
});

export default router;

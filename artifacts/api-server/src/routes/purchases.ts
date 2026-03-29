import { Router, type IRouter } from "express";
import { db, purchasesTable, productsTable, contactsTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";

const router: IRouter = Router();

function parsePurchase(p: any) {
  return {
    ...p,
    subtotal: parseFloat(p.subtotal) || 0,
    taxAmount: parseFloat(p.taxAmount) || 0,
    totalAmount: parseFloat(p.totalAmount) || 0,
    paidAmount: parseFloat(p.paidAmount) || 0,
    dueAmount: parseFloat(p.dueAmount) || 0,
    items: typeof p.items === "string" ? JSON.parse(p.items) : (p.items || []),
  };
}

let poCounter = 1000;

router.get("/companies/:companyId/purchases", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const { status, branchId } = req.query as { status?: string; branchId?: string };
  const conditions: any[] = [eq(purchasesTable.companyId, companyId)];
  if (status) conditions.push(eq(purchasesTable.status, status));
  if (branchId) conditions.push(eq(purchasesTable.branchId, parseInt(branchId)));

  const purchases = await db.select().from(purchasesTable).where(and(...conditions)).orderBy(desc(purchasesTable.createdAt));
  return res.json(purchases.map(parsePurchase));
});

router.post("/companies/:companyId/purchases", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const { contactId, purchaseDate, dueDate, items, paidAmount, notes, status, branchId } = req.body;

  if (!items?.length) return res.status(400).json({ error: "At least one item required" });

  let contactName: string | null = null;
  if (contactId) {
    const [c] = await db.select().from(contactsTable).where(eq(contactsTable.id, contactId));
    contactName = c?.name || null;
  }

  const resolvedItems = [];
  let subtotal = 0;
  let taxAmount = 0;

  for (const item of items) {
    const [product] = await db.select().from(productsTable).where(eq(productsTable.id, item.productId));
    if (!product) continue;

    const qty = item.quantity;
    const rate = item.rate || parseFloat(product.purchasePrice as unknown as string) || 0;
    const gstRate = parseFloat(product.gstRate as unknown as string) || 0;
    const lineTotal = qty * rate;
    const gstAmt = lineTotal * gstRate / 100;

    subtotal += lineTotal;
    taxAmount += gstAmt;

    resolvedItems.push({
      productId: product.id,
      productName: product.name,
      quantity: qty,
      unit: product.unit,
      rate,
      gstRate,
      gstAmount: gstAmt,
      amount: lineTotal + gstAmt,
    });

    // Add to stock
    if (status === "received" || !status) {
      const currentStock = parseFloat(product.currentStock as unknown as string) || 0;
      await db.update(productsTable).set({
        currentStock: (currentStock + qty).toString(),
        purchasePrice: rate.toString(),
        updatedAt: new Date(),
      }).where(eq(productsTable.id, product.id));
    }
  }

  const paid = paidAmount || 0;
  const total = subtotal + taxAmount;
  const due = total - paid;

  poCounter++;
  const purchaseNumber = `PO-${new Date().getFullYear()}-${String(poCounter).padStart(4, "0")}`;

  const [purchase] = await db.insert(purchasesTable).values({
    companyId,
    branchId: branchId || null,
    purchaseNumber,
    contactId: contactId || null,
    contactName,
    purchaseDate: new Date(purchaseDate),
    dueDate: dueDate ? new Date(dueDate) : null,
    status: status || "received",
    items: resolvedItems,
    subtotal: subtotal.toString(),
    taxAmount: taxAmount.toString(),
    totalAmount: total.toString(),
    paidAmount: paid.toString(),
    dueAmount: due.toString(),
    notes: notes || null,
  }).returning();

  return res.status(201).json(parsePurchase(purchase));
});

router.get("/companies/:companyId/purchases/:purchaseId", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const purchaseId = parseInt(req.params.purchaseId);
  const [purchase] = await db.select().from(purchasesTable)
    .where(and(eq(purchasesTable.id, purchaseId), eq(purchasesTable.companyId, companyId)));
  if (!purchase) return res.status(404).json({ error: "Not found" });
  return res.json(parsePurchase(purchase));
});

router.patch("/companies/:companyId/purchases/:purchaseId", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const purchaseId = parseInt(req.params.purchaseId);
  const { status, paidAmount, notes } = req.body;

  const [existing] = await db.select().from(purchasesTable)
    .where(and(eq(purchasesTable.id, purchaseId), eq(purchasesTable.companyId, companyId)));
  if (!existing) return res.status(404).json({ error: "Not found" });

  const paid = paidAmount !== undefined ? paidAmount : parseFloat(existing.paidAmount as unknown as string);
  const total = parseFloat(existing.totalAmount as unknown as string);
  const due = total - paid;

  const [updated] = await db.update(purchasesTable).set({
    ...(status && { status }),
    paidAmount: paid.toString(),
    dueAmount: due.toString(),
    ...(notes !== undefined && { notes }),
    updatedAt: new Date(),
  }).where(and(eq(purchasesTable.id, purchaseId), eq(purchasesTable.companyId, companyId))).returning();

  return res.json(parsePurchase(updated));
});

router.delete("/companies/:companyId/purchases/:purchaseId", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const purchaseId = parseInt(req.params.purchaseId);
  await db.delete(purchasesTable).where(and(eq(purchasesTable.id, purchaseId), eq(purchasesTable.companyId, companyId)));
  return res.json({ success: true, message: "Purchase deleted" });
});

export default router;

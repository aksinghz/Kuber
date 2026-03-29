import { Router, type IRouter } from "express";
import { db, salesTable, productsTable, contactsTable } from "@workspace/db";
import { eq, and, ilike, desc } from "drizzle-orm";

const router: IRouter = Router();

function parseSale(s: any) {
  return {
    ...s,
    subtotal: parseFloat(s.subtotal) || 0,
    discountAmount: parseFloat(s.discountAmount) || 0,
    taxAmount: parseFloat(s.taxAmount) || 0,
    totalAmount: parseFloat(s.totalAmount) || 0,
    paidAmount: parseFloat(s.paidAmount) || 0,
    dueAmount: parseFloat(s.dueAmount) || 0,
    items: typeof s.items === "string" ? JSON.parse(s.items) : (s.items || []),
  };
}

let invoiceCounter = 1000;

router.get("/companies/:companyId/sales", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const { status, search, branchId } = req.query as { status?: string; search?: string; branchId?: string };

  const conditions: any[] = [eq(salesTable.companyId, companyId)];
  if (status) conditions.push(eq(salesTable.status, status));
  if (branchId) conditions.push(eq(salesTable.branchId, parseInt(branchId)));

  const sales = await db.select().from(salesTable).where(and(...conditions)).orderBy(desc(salesTable.createdAt));
  return res.json(sales.map(parseSale));
});

router.post("/companies/:companyId/sales", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const { contactId, invoiceDate, dueDate, items, discountAmount, paidAmount, notes, status, branchId } = req.body;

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
    const rate = item.rate || parseFloat(product.sellingPrice as unknown as string) || 0;
    const discount = item.discount || 0;
    const gstRate = parseFloat(product.gstRate as unknown as string) || 0;
    const lineTotal = qty * rate - discount;
    const gstAmt = lineTotal * gstRate / 100;

    subtotal += lineTotal;
    taxAmount += gstAmt;

    resolvedItems.push({
      productId: product.id,
      productName: product.name,
      quantity: qty,
      unit: product.unit,
      rate,
      discount,
      gstRate,
      gstAmount: gstAmt,
      amount: lineTotal + gstAmt,
    });

    // Decrement stock
    const currentStock = parseFloat(product.currentStock as unknown as string) || 0;
    await db.update(productsTable).set({
      currentStock: Math.max(0, currentStock - qty).toString(),
      updatedAt: new Date(),
    }).where(eq(productsTable.id, product.id));
  }

  const disc = discountAmount || 0;
  const paid = paidAmount || 0;
  const total = subtotal + taxAmount - disc;
  const due = total - paid;

  invoiceCounter++;
  const invoiceNumber = `INV-${new Date().getFullYear()}-${String(invoiceCounter).padStart(4, "0")}`;

  const [sale] = await db.insert(salesTable).values({
    companyId,
    branchId: branchId || null,
    invoiceNumber,
    contactId: contactId || null,
    contactName,
    invoiceDate: new Date(invoiceDate),
    dueDate: dueDate ? new Date(dueDate) : null,
    status: status || (due <= 0 ? "paid" : "sent"),
    items: resolvedItems,
    subtotal: subtotal.toString(),
    discountAmount: disc.toString(),
    taxAmount: taxAmount.toString(),
    totalAmount: total.toString(),
    paidAmount: paid.toString(),
    dueAmount: due.toString(),
    notes: notes || null,
  }).returning();

  return res.status(201).json(parseSale(sale));
});

router.get("/companies/:companyId/sales/:saleId", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const saleId = parseInt(req.params.saleId);
  const [sale] = await db.select().from(salesTable)
    .where(and(eq(salesTable.id, saleId), eq(salesTable.companyId, companyId)));
  if (!sale) return res.status(404).json({ error: "Not found" });
  return res.json(parseSale(sale));
});

router.patch("/companies/:companyId/sales/:saleId", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const saleId = parseInt(req.params.saleId);
  const { status, paidAmount, notes } = req.body;

  const [existing] = await db.select().from(salesTable).where(and(eq(salesTable.id, saleId), eq(salesTable.companyId, companyId)));
  if (!existing) return res.status(404).json({ error: "Not found" });

  const paid = paidAmount !== undefined ? parseFloat(paidAmount) : parseFloat(existing.paidAmount as unknown as string);
  const total = parseFloat(existing.totalAmount as unknown as string);
  const due = total - paid;

  const [updated] = await db.update(salesTable).set({
    ...(status && { status }),
    paidAmount: paid.toString(),
    dueAmount: due.toString(),
    ...(notes !== undefined && { notes }),
    updatedAt: new Date(),
  }).where(and(eq(salesTable.id, saleId), eq(salesTable.companyId, companyId))).returning();

  return res.json(parseSale(updated));
});

router.delete("/companies/:companyId/sales/:saleId", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const saleId = parseInt(req.params.saleId);
  await db.delete(salesTable).where(and(eq(salesTable.id, saleId), eq(salesTable.companyId, companyId)));
  return res.json({ success: true, message: "Sale deleted" });
});

export default router;

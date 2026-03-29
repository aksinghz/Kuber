import { Router, type IRouter } from "express";
import { db, productsTable, stockMovementsTable, productSerialsTable } from "@workspace/db";
import { eq, and, desc, sql, gte, lte, inArray } from "drizzle-orm";

const router: IRouter = Router();

// ─── HELPERS ──────────────────────────────────────────────────────────────────

async function updateProductStock(productId: number) {
  const movements = await db.select({
    total: sql<number>`COALESCE(SUM(${stockMovementsTable.quantity}::numeric), 0)`,
  }).from(stockMovementsTable).where(eq(stockMovementsTable.productId, productId));

  const newStock = Number(movements[0]?.total ?? 0);
  await db.update(productsTable).set({
    currentStock: newStock.toString(),
    updatedAt: new Date(),
  }).where(eq(productsTable.id, productId));

  return newStock;
}

// ─── STOCK ALERTS ─────────────────────────────────────────────────────────────

router.get("/companies/:companyId/stock-alerts", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const products = await db.select().from(productsTable).where(eq(productsTable.companyId, companyId));

  const alerts = products
    .filter(p => {
      const current = parseFloat(p.currentStock as unknown as string) || 0;
      const reorderLevel = parseFloat((p as any).reorderLevel as unknown as string) || 5;
      return current <= reorderLevel;
    })
    .map(p => {
      const current = parseFloat(p.currentStock as unknown as string) || 0;
      const reorderLevel = parseFloat((p as any).reorderLevel as unknown as string) || 5;
      return {
        productId: p.id,
        productName: p.name,
        sku: p.sku,
        unit: p.unit,
        currentStock: current,
        reorderLevel,
        purchasePrice: parseFloat(p.purchasePrice as unknown as string) || 0,
      };
    });

  return res.json(alerts);
});

// ─── STOCK LIST ────────────────────────────────────────────────────────────────

router.get("/companies/:companyId/inventory", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const products = await db.select().from(productsTable).where(eq(productsTable.companyId, companyId));

  const items = products.map(p => {
    const current = parseFloat(p.currentStock as unknown as string) || 0;
    const alert = p.alertQuantity ? parseFloat(p.alertQuantity as unknown as string) : null;
    const price = parseFloat(p.purchasePrice as unknown as string) || 0;
    const sellingPrice = parseFloat(p.sellingPrice as unknown as string) || 0;
    return {
      productId: p.id,
      productName: p.name,
      sku: p.sku,
      unit: p.unit,
      productType: p.productType,
      imageUrl: p.imageUrl,
      currentStock: current,
      alertQuantity: alert,
      purchasePrice: price,
      sellingPrice,
      minSellingPrice: p.minSellingPrice ? parseFloat(p.minSellingPrice as unknown as string) : null,
      gstRate: parseFloat(p.gstRate as unknown as string) || 0,
      stockValue: current * price,
      isLowStock: alert !== null && current <= alert,
      description: p.description,
    };
  });

  return res.json(items);
});

// ─── OPENING STOCK ─────────────────────────────────────────────────────────────

router.post("/companies/:companyId/inventory/opening-stock", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const { items } = req.body as { items: { productId: number; quantity: number; rate: number; notes?: string }[] };

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: "Items array required" });
  }

  const results = [];
  for (const item of items) {
    if (!item.productId || item.quantity === undefined) continue;

    const [movement] = await db.insert(stockMovementsTable).values({
      companyId,
      productId: item.productId,
      movementType: "opening_stock",
      quantity: item.quantity.toString(),
      rate: item.rate?.toString() ?? "0",
      referenceType: "opening",
      notes: item.notes || "Opening stock entry",
    }).returning();

    const newStock = await updateProductStock(item.productId);
    results.push({ productId: item.productId, movementId: movement.id, newStock });
  }

  return res.status(201).json({ success: true, results });
});

// ─── ADJUST STOCK ─────────────────────────────────────────────────────────────

router.post("/companies/:companyId/inventory/adjust", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const { productId, quantity, type, reason } = req.body;

  const [product] = await db.select().from(productsTable)
    .where(and(eq(productsTable.id, productId), eq(productsTable.companyId, companyId)));
  if (!product) return res.status(404).json({ error: "Product not found" });

  const current = parseFloat(product.currentStock as unknown as string) || 0;
  let movementQty = 0;

  if (type === "add") {
    movementQty = Math.abs(quantity);
  } else if (type === "subtract") {
    movementQty = -Math.abs(quantity);
  } else if (type === "set") {
    movementQty = quantity - current;
  }

  if (movementQty === 0) return res.json({ success: true, message: "No change" });

  const [movement] = await db.insert(stockMovementsTable).values({
    companyId,
    productId,
    movementType: "adjustment",
    quantity: movementQty.toString(),
    referenceType: "adjustment",
    notes: reason || "Manual adjustment",
  }).returning();

  const newStock = await updateProductStock(productId);
  return res.json({ success: true, message: `Stock updated to ${newStock}`, movementId: movement.id });
});

// ─── RECEIVE PURCHASE ORDER ─────────────────────────────────────────────────────

router.post("/companies/:companyId/inventory/receive-po", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const { purchaseId, items, notes } = req.body as {
    purchaseId?: number;
    items: { productId: number; quantity: number; rate: number; notes?: string }[];
    notes?: string;
  };

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: "Items required" });
  }

  const results = [];
  for (const item of items) {
    const [product] = await db.select().from(productsTable)
      .where(and(eq(productsTable.id, item.productId), eq(productsTable.companyId, companyId)));
    if (!product) continue;

    const [movement] = await db.insert(stockMovementsTable).values({
      companyId,
      productId: item.productId,
      movementType: "purchase_receive",
      quantity: Math.abs(item.quantity).toString(),
      rate: item.rate?.toString(),
      referenceType: purchaseId ? "purchase" : "manual",
      referenceId: purchaseId || null,
      notes: item.notes || notes || "Stock received",
    }).returning();

    const newStock = await updateProductStock(item.productId);
    results.push({ productId: item.productId, movementId: movement.id, newStock });
  }

  return res.status(201).json({ success: true, results });
});

// ─── STOCK TRANSFER ────────────────────────────────────────────────────────────

router.post("/companies/:companyId/inventory/transfer", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const { fromProductId, toProductId, quantity, notes } = req.body;

  const [from] = await db.select().from(productsTable)
    .where(and(eq(productsTable.id, fromProductId), eq(productsTable.companyId, companyId)));
  const [to] = await db.select().from(productsTable)
    .where(and(eq(productsTable.id, toProductId), eq(productsTable.companyId, companyId)));

  if (!from || !to) return res.status(404).json({ error: "Product not found" });

  const currentFrom = parseFloat(from.currentStock as unknown as string) || 0;
  if (currentFrom < quantity) return res.status(400).json({ error: "Insufficient stock" });

  const [outMovement] = await db.insert(stockMovementsTable).values({
    companyId,
    productId: fromProductId,
    movementType: "transfer_out",
    quantity: (-Math.abs(quantity)).toString(),
    referenceType: "transfer",
    referenceId: toProductId,
    notes: notes || `Transferred to ${to.name}`,
  }).returning();

  await db.insert(stockMovementsTable).values({
    companyId,
    productId: toProductId,
    movementType: "transfer_in",
    quantity: Math.abs(quantity).toString(),
    rate: from.purchasePrice,
    referenceType: "transfer",
    referenceId: fromProductId,
    notes: notes || `Transferred from ${from.name}`,
  });

  const fromStock = await updateProductStock(fromProductId);
  const toStock = await updateProductStock(toProductId);

  return res.status(201).json({ success: true, fromStock, toStock });
});

// ─── MOVEMENT LOG ──────────────────────────────────────────────────────────────

router.get("/companies/:companyId/stock-movements", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const { productId, movementType, from, to, limit = "200" } = req.query as {
    productId?: string; movementType?: string; from?: string; to?: string; limit?: string;
  };

  const conditions = [eq(stockMovementsTable.companyId, companyId)];
  if (productId) conditions.push(eq(stockMovementsTable.productId, parseInt(productId)));
  if (movementType) conditions.push(eq(stockMovementsTable.movementType, movementType));
  if (from) conditions.push(gte(stockMovementsTable.createdAt, new Date(from)));
  if (to) conditions.push(lte(stockMovementsTable.createdAt, new Date(to)));

  const movements = await db.select({
    id: stockMovementsTable.id,
    companyId: stockMovementsTable.companyId,
    productId: stockMovementsTable.productId,
    productName: productsTable.name,
    sku: productsTable.sku,
    unit: productsTable.unit,
    movementType: stockMovementsTable.movementType,
    quantity: stockMovementsTable.quantity,
    rate: stockMovementsTable.rate,
    referenceType: stockMovementsTable.referenceType,
    referenceId: stockMovementsTable.referenceId,
    notes: stockMovementsTable.notes,
    createdAt: stockMovementsTable.createdAt,
  }).from(stockMovementsTable)
    .leftJoin(productsTable, eq(stockMovementsTable.productId, productsTable.id))
    .where(and(...conditions))
    .orderBy(desc(stockMovementsTable.createdAt))
    .limit(parseInt(limit));

  return res.json(movements.map(m => ({
    ...m,
    quantity: parseFloat(m.quantity as unknown as string),
    rate: m.rate ? parseFloat(m.rate as unknown as string) : null,
  })));
});

// ─── PRODUCT COSTING ──────────────────────────────────────────────────────────

router.get("/companies/:companyId/inventory/costing", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const products = await db.select().from(productsTable).where(eq(productsTable.companyId, companyId));

  const costing = await Promise.all(products.map(async p => {
    const movements = await db.select().from(stockMovementsTable)
      .where(and(eq(stockMovementsTable.productId, p.id), eq(stockMovementsTable.companyId, companyId)));

    const totalIn = movements
      .filter(m => parseFloat(m.quantity as unknown as string) > 0)
      .reduce((sum, m) => sum + parseFloat(m.quantity as unknown as string), 0);

    const totalOut = movements
      .filter(m => parseFloat(m.quantity as unknown as string) < 0)
      .reduce((sum, m) => sum + Math.abs(parseFloat(m.quantity as unknown as string)), 0);

    const purchasePrice = parseFloat(p.purchasePrice as unknown as string) || 0;
    const sellingPrice = parseFloat(p.sellingPrice as unknown as string) || 0;
    const currentStock = parseFloat(p.currentStock as unknown as string) || 0;
    const cogs = totalOut * purchasePrice;
    const revenue = totalOut * sellingPrice;
    const grossProfit = revenue - cogs;
    const margin = revenue > 0 ? (grossProfit / revenue) * 100 : 0;

    return {
      productId: p.id,
      productName: p.name,
      sku: p.sku,
      unit: p.unit,
      purchasePrice,
      sellingPrice,
      currentStock,
      totalReceived: totalIn,
      totalSold: totalOut,
      cogs: Math.round(cogs * 100) / 100,
      revenue: Math.round(revenue * 100) / 100,
      grossProfit: Math.round(grossProfit * 100) / 100,
      grossMargin: Math.round(margin * 100) / 100,
      stockValue: currentStock * purchasePrice,
    };
  }));

  return res.json(costing);
});

// ─── PRODUCT SERIALS ──────────────────────────────────────────────────────────

router.get("/companies/:companyId/product-serials", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const { productId, status } = req.query as { productId?: string; status?: string };

  const conditions = [eq(productSerialsTable.companyId, companyId)];
  if (productId) conditions.push(eq(productSerialsTable.productId, parseInt(productId)));
  if (status) conditions.push(eq(productSerialsTable.status, status));

  const serials = await db.select({
    id: productSerialsTable.id,
    companyId: productSerialsTable.companyId,
    productId: productSerialsTable.productId,
    productName: productsTable.name,
    serialNumber: productSerialsTable.serialNumber,
    imei: productSerialsTable.imei,
    status: productSerialsTable.status,
    notes: productSerialsTable.notes,
    warrantyExpiry: productSerialsTable.warrantyExpiry,
    createdAt: productSerialsTable.createdAt,
  }).from(productSerialsTable)
    .leftJoin(productsTable, eq(productSerialsTable.productId, productsTable.id))
    .where(and(...conditions))
    .orderBy(desc(productSerialsTable.createdAt));

  return res.json(serials);
});

router.post("/companies/:companyId/product-serials", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const { productId, serialNumber, imei, notes, warrantyExpiry } = req.body;

  if (!productId || !serialNumber) return res.status(400).json({ error: "Product and serial number required" });

  const [serial] = await db.insert(productSerialsTable).values({
    companyId,
    productId,
    serialNumber: serialNumber.trim(),
    imei: imei?.trim() || null,
    notes: notes?.trim() || null,
    warrantyExpiry: warrantyExpiry ? new Date(warrantyExpiry) : null,
    status: "available",
  }).returning();

  return res.status(201).json(serial);
});

router.patch("/companies/:companyId/product-serials/:serialId", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const serialId = parseInt(req.params.serialId);
  const { status, notes, imei, warrantyExpiry } = req.body;

  const [updated] = await db.update(productSerialsTable).set({
    ...(status && { status }),
    ...(notes !== undefined && { notes }),
    ...(imei !== undefined && { imei }),
    ...(warrantyExpiry !== undefined && { warrantyExpiry: warrantyExpiry ? new Date(warrantyExpiry) : null }),
    updatedAt: new Date(),
  }).where(and(eq(productSerialsTable.id, serialId), eq(productSerialsTable.companyId, companyId))).returning();

  return res.json(updated);
});

router.delete("/companies/:companyId/product-serials/:serialId", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const serialId = parseInt(req.params.serialId);
  await db.delete(productSerialsTable).where(and(eq(productSerialsTable.id, serialId), eq(productSerialsTable.companyId, companyId)));
  return res.json({ success: true });
});

router.post("/companies/:companyId/product-serials/bulk-import", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const { productId, serials } = req.body as {
    productId: number;
    serials: { serialNumber: string; imei?: string; notes?: string }[];
  };

  if (!productId || !Array.isArray(serials) || serials.length === 0) {
    return res.status(400).json({ error: "Product and serials array required" });
  }

  const toInsert = serials
    .filter(s => s.serialNumber?.trim())
    .map(s => ({
      companyId,
      productId,
      serialNumber: s.serialNumber.trim(),
      imei: s.imei?.trim() || null,
      notes: s.notes?.trim() || null,
      status: "available" as const,
    }));

  if (toInsert.length === 0) return res.status(400).json({ error: "No valid serials provided" });

  const inserted = await db.insert(productSerialsTable).values(toInsert).returning();
  return res.status(201).json({ success: true, count: inserted.length, serials: inserted });
});

export default router;

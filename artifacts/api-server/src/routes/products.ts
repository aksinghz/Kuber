import { Router, type IRouter } from "express";
import { db, productsTable } from "@workspace/db";
import { eq, and, ilike } from "drizzle-orm";

const router: IRouter = Router();

function parseProduct(p: any) {
  return {
    ...p,
    purchasePrice: parseFloat(p.purchasePrice) || 0,
    sellingPrice: parseFloat(p.sellingPrice) || 0,
    minSellingPrice: p.minSellingPrice ? parseFloat(p.minSellingPrice) : null,
    gstRate: parseFloat(p.gstRate) || 0,
    currentStock: parseFloat(p.currentStock) || 0,
    alertQuantity: p.alertQuantity ? parseFloat(p.alertQuantity) : null,
  };
}

router.get("/companies/:companyId/products", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const { search, category } = req.query as { search?: string; category?: string };

  const conditions = [eq(productsTable.companyId, companyId)];
  if (search) conditions.push(ilike(productsTable.name, `%${search}%`));
  if (category) conditions.push(eq(productsTable.category, category));

  const products = await db.select().from(productsTable).where(and(...conditions));
  return res.json(products.map(parseProduct));
});

router.post("/companies/:companyId/products", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const { name, sku, hsnCode, category, brand, unit, productType, purchasePrice, sellingPrice, minSellingPrice, gstRate, alertQuantity, description } = req.body;
  if (!name) return res.status(400).json({ error: "Product name required" });

  const [product] = await db.insert(productsTable).values({
    companyId, name, sku, hsnCode, category, brand,
    unit: unit || "PCS",
    productType: productType || "single",
    purchasePrice: purchasePrice?.toString() || "0",
    sellingPrice: sellingPrice?.toString() || "0",
    minSellingPrice: minSellingPrice?.toString(),
    gstRate: gstRate?.toString() || "0",
    alertQuantity: alertQuantity?.toString(),
    description,
  }).returning();

  return res.status(201).json(parseProduct(product));
});

router.get("/companies/:companyId/products/:productId", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const productId = parseInt(req.params.productId);
  const [product] = await db.select().from(productsTable)
    .where(and(eq(productsTable.id, productId), eq(productsTable.companyId, companyId)));
  if (!product) return res.status(404).json({ error: "Not found" });
  return res.json(parseProduct(product));
});

router.patch("/companies/:companyId/products/:productId", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const productId = parseInt(req.params.productId);
  const { name, sku, hsnCode, category, brand, unit, productType, purchasePrice, sellingPrice, minSellingPrice, gstRate, alertQuantity, description } = req.body;

  const [updated] = await db.update(productsTable).set({
    ...(name && { name }),
    ...(sku !== undefined && { sku }),
    ...(hsnCode !== undefined && { hsnCode }),
    ...(category !== undefined && { category }),
    ...(brand !== undefined && { brand }),
    ...(unit && { unit }),
    ...(productType && { productType }),
    ...(purchasePrice !== undefined && { purchasePrice: purchasePrice.toString() }),
    ...(sellingPrice !== undefined && { sellingPrice: sellingPrice.toString() }),
    ...(minSellingPrice !== undefined && { minSellingPrice: minSellingPrice?.toString() }),
    ...(gstRate !== undefined && { gstRate: gstRate.toString() }),
    ...(alertQuantity !== undefined && { alertQuantity: alertQuantity?.toString() }),
    ...(description !== undefined && { description }),
    updatedAt: new Date(),
  }).where(and(eq(productsTable.id, productId), eq(productsTable.companyId, companyId))).returning();

  return res.json(parseProduct(updated));
});

router.delete("/companies/:companyId/products/:productId", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const productId = parseInt(req.params.productId);
  await db.delete(productsTable).where(and(eq(productsTable.id, productId), eq(productsTable.companyId, companyId)));
  return res.json({ success: true, message: "Product deleted" });
});

export default router;

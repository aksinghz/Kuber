import { Router, type IRouter } from "express";
import { db, productsTable, brandsTable, productCategoriesTable, productModelsTable } from "@workspace/db";
import { eq, and, ilike, isNull } from "drizzle-orm";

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

// ─── PRODUCTS ─────────────────────────────────────────────────────────────────

router.get("/companies/:companyId/products", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const { search, category, productType } = req.query as { search?: string; category?: string; productType?: string };

  const conditions = [eq(productsTable.companyId, companyId)];
  if (search) conditions.push(ilike(productsTable.name, `%${search}%`));
  if (category) conditions.push(eq(productsTable.category, category));
  if (productType) conditions.push(eq(productsTable.productType, productType));

  const products = await db.select().from(productsTable).where(and(...conditions));
  return res.json(products.map(parseProduct));
});

router.post("/companies/:companyId/products", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const {
    name, sku, hsnCode, category, subCategory, brand, brandId, categoryId, subCategoryId,
    model, modelId, unit, productType, purchasePrice, sellingPrice, minSellingPrice,
    gstRate, alertQuantity, imageUrl, description
  } = req.body;
  if (!name) return res.status(400).json({ error: "Product name required" });

  const [product] = await db.insert(productsTable).values({
    companyId, name, sku, hsnCode, category, subCategory, brand,
    brandId: brandId || null,
    categoryId: categoryId || null,
    subCategoryId: subCategoryId || null,
    model, modelId: modelId || null,
    unit: unit || "PCS",
    productType: productType || "single",
    purchasePrice: purchasePrice?.toString() || "0",
    sellingPrice: sellingPrice?.toString() || "0",
    minSellingPrice: minSellingPrice?.toString(),
    gstRate: gstRate?.toString() || "0",
    alertQuantity: alertQuantity?.toString(),
    imageUrl, description,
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
  const {
    name, sku, hsnCode, category, subCategory, brand, brandId, categoryId, subCategoryId,
    model, modelId, unit, productType, purchasePrice, sellingPrice, minSellingPrice,
    gstRate, alertQuantity, imageUrl, description, isActive
  } = req.body;

  const [updated] = await db.update(productsTable).set({
    ...(name && { name }),
    ...(sku !== undefined && { sku }),
    ...(hsnCode !== undefined && { hsnCode }),
    ...(category !== undefined && { category }),
    ...(subCategory !== undefined && { subCategory }),
    ...(brand !== undefined && { brand }),
    ...(brandId !== undefined && { brandId: brandId || null }),
    ...(categoryId !== undefined && { categoryId: categoryId || null }),
    ...(subCategoryId !== undefined && { subCategoryId: subCategoryId || null }),
    ...(model !== undefined && { model }),
    ...(modelId !== undefined && { modelId: modelId || null }),
    ...(unit && { unit }),
    ...(productType && { productType }),
    ...(purchasePrice !== undefined && { purchasePrice: purchasePrice.toString() }),
    ...(sellingPrice !== undefined && { sellingPrice: sellingPrice.toString() }),
    ...(minSellingPrice !== undefined && { minSellingPrice: minSellingPrice?.toString() }),
    ...(gstRate !== undefined && { gstRate: gstRate.toString() }),
    ...(alertQuantity !== undefined && { alertQuantity: alertQuantity?.toString() }),
    ...(imageUrl !== undefined && { imageUrl }),
    ...(description !== undefined && { description }),
    ...(isActive !== undefined && { isActive }),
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

// ─── BRANDS ───────────────────────────────────────────────────────────────────

router.get("/companies/:companyId/brands", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const brands = await db.select().from(brandsTable)
    .where(eq(brandsTable.companyId, companyId));
  return res.json(brands);
});

router.post("/companies/:companyId/brands", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: "Brand name required" });
  const [brand] = await db.insert(brandsTable).values({ companyId, name }).returning();
  return res.status(201).json(brand);
});

router.patch("/companies/:companyId/brands/:brandId", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const brandId = parseInt(req.params.brandId);
  const { name, isActive } = req.body;
  const [updated] = await db.update(brandsTable).set({
    ...(name && { name }),
    ...(isActive !== undefined && { isActive }),
  }).where(and(eq(brandsTable.id, brandId), eq(brandsTable.companyId, companyId))).returning();
  return res.json(updated);
});

router.delete("/companies/:companyId/brands/:brandId", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const brandId = parseInt(req.params.brandId);
  await db.delete(brandsTable).where(and(eq(brandsTable.id, brandId), eq(brandsTable.companyId, companyId)));
  return res.json({ success: true });
});

// ─── PRODUCT CATEGORIES ───────────────────────────────────────────────────────

router.get("/companies/:companyId/product-categories", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const { parentOnly } = req.query;
  const conditions = [eq(productCategoriesTable.companyId, companyId)];
  if (parentOnly === "true") conditions.push(isNull(productCategoriesTable.parentId));
  const cats = await db.select().from(productCategoriesTable).where(and(...conditions));
  return res.json(cats);
});

router.post("/companies/:companyId/product-categories", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const { name, parentId } = req.body;
  if (!name) return res.status(400).json({ error: "Category name required" });
  const [cat] = await db.insert(productCategoriesTable).values({
    companyId, name, parentId: parentId || null
  }).returning();
  return res.status(201).json(cat);
});

router.patch("/companies/:companyId/product-categories/:catId", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const catId = parseInt(req.params.catId);
  const { name, isActive } = req.body;
  const [updated] = await db.update(productCategoriesTable).set({
    ...(name && { name }),
    ...(isActive !== undefined && { isActive }),
  }).where(and(eq(productCategoriesTable.id, catId), eq(productCategoriesTable.companyId, companyId))).returning();
  return res.json(updated);
});

router.delete("/companies/:companyId/product-categories/:catId", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const catId = parseInt(req.params.catId);
  await db.delete(productCategoriesTable).where(and(eq(productCategoriesTable.id, catId), eq(productCategoriesTable.companyId, companyId)));
  return res.json({ success: true });
});

// ─── PRODUCT MODELS ───────────────────────────────────────────────────────────

router.get("/companies/:companyId/product-models", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const { brandId } = req.query;
  const conditions = [eq(productModelsTable.companyId, companyId)];
  if (brandId) conditions.push(eq(productModelsTable.brandId, parseInt(brandId as string)));
  const models = await db.select().from(productModelsTable).where(and(...conditions));
  return res.json(models);
});

router.post("/companies/:companyId/product-models", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const { name, brandId } = req.body;
  if (!name) return res.status(400).json({ error: "Model name required" });
  const [model] = await db.insert(productModelsTable).values({
    companyId, name, brandId: brandId || null
  }).returning();
  return res.status(201).json(model);
});

router.patch("/companies/:companyId/product-models/:modelId", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const modelId = parseInt(req.params.modelId);
  const { name, brandId, isActive } = req.body;
  const [updated] = await db.update(productModelsTable).set({
    ...(name && { name }),
    ...(brandId !== undefined && { brandId: brandId || null }),
    ...(isActive !== undefined && { isActive }),
  }).where(and(eq(productModelsTable.id, modelId), eq(productModelsTable.companyId, companyId))).returning();
  return res.json(updated);
});

router.delete("/companies/:companyId/product-models/:modelId", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const modelId = parseInt(req.params.modelId);
  await db.delete(productModelsTable).where(and(eq(productModelsTable.id, modelId), eq(productModelsTable.companyId, companyId)));
  return res.json({ success: true });
});

export default router;

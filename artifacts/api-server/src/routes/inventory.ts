import { Router, type IRouter } from "express";
import { db, productsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

router.get("/companies/:companyId/inventory", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const products = await db.select().from(productsTable).where(eq(productsTable.companyId, companyId));

  const items = products.map(p => {
    const current = parseFloat(p.currentStock as unknown as string) || 0;
    const alert = p.alertQuantity ? parseFloat(p.alertQuantity as unknown as string) : null;
    const price = parseFloat(p.purchasePrice as unknown as string) || 0;
    return {
      productId: p.id,
      productName: p.name,
      sku: p.sku,
      currentStock: current,
      alertQuantity: alert,
      unit: p.unit,
      purchasePrice: price,
      stockValue: current * price,
      isLowStock: alert !== null && current <= alert,
    };
  });

  return res.json(items);
});

router.post("/companies/:companyId/inventory/adjust", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const { productId, quantity, type, reason } = req.body;

  const [product] = await db.select().from(productsTable)
    .where(eq(productsTable.id, productId));
  if (!product || product.companyId !== companyId) {
    return res.status(404).json({ error: "Product not found" });
  }

  const current = parseFloat(product.currentStock as unknown as string) || 0;
  let newStock = current;
  if (type === "add") newStock = current + quantity;
  else if (type === "subtract") newStock = Math.max(0, current - quantity);
  else if (type === "set") newStock = quantity;

  await db.update(productsTable).set({ currentStock: newStock.toString(), updatedAt: new Date() })
    .where(eq(productsTable.id, productId));

  return res.json({ success: true, message: `Stock updated to ${newStock}` });
});

export default router;

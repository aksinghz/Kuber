import { Router, type IRouter } from "express";
import { db, expensesTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";

const router: IRouter = Router();

function parseExpense(e: any) {
  return {
    ...e,
    amount: parseFloat(e.amount) || 0,
    gstAmount: parseFloat(e.gstAmount) || 0,
  };
}

router.get("/companies/:companyId/expenses", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const { branchId } = req.query as { branchId?: string };

  const conditions: any[] = [eq(expensesTable.companyId, companyId)];
  if (branchId) conditions.push(eq(expensesTable.branchId, parseInt(branchId)));

  const expenses = await db.select().from(expensesTable).where(and(...conditions)).orderBy(desc(expensesTable.createdAt));
  return res.json(expenses.map(parseExpense));
});

router.post("/companies/:companyId/expenses", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const { category, description, amount, gstAmount, expenseDate, paymentMode, reference, branchId } = req.body;
  if (!category || !description || !amount) return res.status(400).json({ error: "Category, description, amount required" });

  const [expense] = await db.insert(expensesTable).values({
    companyId, category, description,
    branchId: branchId || null,
    amount: amount.toString(),
    gstAmount: (gstAmount || 0).toString(),
    expenseDate: new Date(expenseDate),
    paymentMode: paymentMode || "cash",
    reference: reference || null,
  }).returning();

  return res.status(201).json(parseExpense(expense));
});

router.delete("/companies/:companyId/expenses/:expenseId", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const expenseId = parseInt(req.params.expenseId);
  await db.delete(expensesTable).where(and(eq(expensesTable.id, expenseId), eq(expensesTable.companyId, companyId)));
  return res.json({ success: true, message: "Expense deleted" });
});

export default router;

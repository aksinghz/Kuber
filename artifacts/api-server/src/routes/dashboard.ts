import { Router, type IRouter } from "express";
import { db, salesTable, purchasesTable, expensesTable, productsTable, contactsTable } from "@workspace/db";
import { eq, and, gte, desc, sql } from "drizzle-orm";

const router: IRouter = Router();

router.get("/companies/:companyId/dashboard", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const period = (req.query.period as string) || "month";

  const now = new Date();
  let startDate: Date;
  if (period === "today") {
    startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  } else if (period === "week") {
    startDate = new Date(now.getTime() - 7 * 24 * 3600 * 1000);
  } else if (period === "month") {
    startDate = new Date(now.getFullYear(), now.getMonth(), 1);
  } else if (period === "quarter") {
    startDate = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1);
  } else {
    startDate = new Date(now.getFullYear(), 3, 1); // FY start April
    if (now.getMonth() < 3) startDate.setFullYear(now.getFullYear() - 1);
  }

  const [sales, purchases, expenses, products, contacts] = await Promise.all([
    db.select().from(salesTable).where(and(eq(salesTable.companyId, companyId), gte(salesTable.invoiceDate, startDate))),
    db.select().from(purchasesTable).where(and(eq(purchasesTable.companyId, companyId), gte(purchasesTable.purchaseDate, startDate))),
    db.select().from(expensesTable).where(and(eq(expensesTable.companyId, companyId), gte(expensesTable.expenseDate, startDate))),
    db.select().from(productsTable).where(eq(productsTable.companyId, companyId)),
    db.select().from(contactsTable).where(eq(contactsTable.companyId, companyId)),
  ]);

  const totalSales = sales.reduce((s, r) => s + (parseFloat(r.totalAmount as unknown as string) || 0), 0);
  const totalPurchases = purchases.reduce((s, r) => s + (parseFloat(r.totalAmount as unknown as string) || 0), 0);
  const totalExpenses = expenses.reduce((s, r) => s + (parseFloat(r.amount as unknown as string) || 0), 0);
  const invoiceDue = sales.reduce((s, r) => s + (parseFloat(r.dueAmount as unknown as string) || 0), 0);
  const purchaseDue = purchases.reduce((s, r) => s + (parseFloat(r.dueAmount as unknown as string) || 0), 0);
  const totalTax = sales.reduce((s, r) => s + (parseFloat(r.taxAmount as unknown as string) || 0), 0);
  const inputTax = purchases.reduce((s, r) => s + (parseFloat(r.taxAmount as unknown as string) || 0), 0);

  const grossProfit = totalSales - totalPurchases;
  const netProfit = grossProfit - totalExpenses;

  const lowStockCount = products.filter(p => {
    const current = parseFloat(p.currentStock as unknown as string) || 0;
    const alert = p.alertQuantity ? parseFloat(p.alertQuantity as unknown as string) : null;
    return alert !== null && current <= alert;
  }).length;

  // Build monthly chart data (last 6 months)
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const monthlySales: { month: string; amount: number }[] = [];
  const monthlyExpenses: { month: string; amount: number }[] = [];

  const allSales = await db.select().from(salesTable).where(eq(salesTable.companyId, companyId));
  const allExpenses = await db.select().from(expensesTable).where(eq(expensesTable.companyId, companyId));

  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const monthKey = monthNames[d.getMonth()];
    const monthSales = allSales.filter(s => {
      const sd = new Date(s.invoiceDate);
      return sd.getMonth() === d.getMonth() && sd.getFullYear() === d.getFullYear();
    }).reduce((acc, r) => acc + (parseFloat(r.totalAmount as unknown as string) || 0), 0);

    const monthExp = allExpenses.filter(e => {
      const ed = new Date(e.expenseDate);
      return ed.getMonth() === d.getMonth() && ed.getFullYear() === d.getFullYear();
    }).reduce((acc, r) => acc + (parseFloat(r.amount as unknown as string) || 0), 0);

    monthlySales.push({ month: monthKey, amount: monthSales });
    monthlyExpenses.push({ month: monthKey, amount: monthExp });
  }

  const recentSales = sales
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5)
    .map(s => ({
      ...s,
      subtotal: parseFloat(s.subtotal as unknown as string) || 0,
      discountAmount: parseFloat(s.discountAmount as unknown as string) || 0,
      taxAmount: parseFloat(s.taxAmount as unknown as string) || 0,
      totalAmount: parseFloat(s.totalAmount as unknown as string) || 0,
      paidAmount: parseFloat(s.paidAmount as unknown as string) || 0,
      dueAmount: parseFloat(s.dueAmount as unknown as string) || 0,
      items: typeof s.items === "string" ? JSON.parse(s.items) : (s.items || []),
    }));

  const recentPurchases = purchases
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5)
    .map(p => ({
      ...p,
      subtotal: parseFloat(p.subtotal as unknown as string) || 0,
      taxAmount: parseFloat(p.taxAmount as unknown as string) || 0,
      totalAmount: parseFloat(p.totalAmount as unknown as string) || 0,
      paidAmount: parseFloat(p.paidAmount as unknown as string) || 0,
      dueAmount: parseFloat(p.dueAmount as unknown as string) || 0,
      items: typeof p.items === "string" ? JSON.parse(p.items) : (p.items || []),
    }));

  return res.json({
    totalSales,
    totalPurchases,
    totalExpenses,
    netProfit,
    grossProfit,
    cashInHand: 50000,
    bankBalance: 125000,
    totalDues: invoiceDue + purchaseDue,
    purchaseDue,
    invoiceDue,
    gstPayable: Math.max(0, totalTax - inputTax),
    gstReceivable: inputTax,
    totalContacts: contacts.length,
    totalProducts: products.length,
    lowStockCount,
    recentSales,
    recentPurchases,
    monthlySales,
    monthlyExpenses,
  });
});

export default router;

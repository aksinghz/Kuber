import { Router, type IRouter } from "express";
import { db, incomeTable, expensesTable, moneyTransfersTable, bankAccountsTable, purchasesTable, salesTable } from "@workspace/db";
import { eq, and, gte, lte, desc, sql } from "drizzle-orm";

const router: IRouter = Router();

function parseNum(v: any) {
  return parseFloat(v) || 0;
}

router.get("/companies/:companyId/reports/transactions", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const { from, to } = req.query as { from?: string; to?: string };

  const incomeConditions: any[] = [eq(incomeTable.companyId, companyId)];
  const expenseConditions: any[] = [eq(expensesTable.companyId, companyId)];
  const transferConditions: any[] = [eq(moneyTransfersTable.companyId, companyId)];

  if (from) {
    incomeConditions.push(gte(incomeTable.incomeDate, new Date(from)));
    expenseConditions.push(gte(expensesTable.expenseDate, new Date(from)));
    transferConditions.push(gte(moneyTransfersTable.transferDate, new Date(from)));
  }
  if (to) {
    incomeConditions.push(lte(incomeTable.incomeDate, new Date(to)));
    expenseConditions.push(lte(expensesTable.expenseDate, new Date(to)));
    transferConditions.push(lte(moneyTransfersTable.transferDate, new Date(to)));
  }

  const [incomes, expenses, transfers] = await Promise.all([
    db.select().from(incomeTable).where(and(...incomeConditions)),
    db.select().from(expensesTable).where(and(...expenseConditions)),
    db.select().from(moneyTransfersTable).where(and(...transferConditions)),
  ]);

  const transactions = [
    ...incomes.map(i => ({
      id: `income-${i.id}`,
      type: "income",
      date: i.incomeDate,
      description: i.title,
      category: i.category,
      amount: parseNum(i.amount),
      taxAmount: parseNum(i.taxAmount),
      paymentMode: i.paymentMode,
      referenceNo: i.referenceNo,
      contactName: i.contactName,
    })),
    ...expenses.map(e => ({
      id: `expense-${e.id}`,
      type: "expense",
      date: e.expenseDate,
      description: e.description,
      category: e.category,
      amount: parseNum(e.amount),
      taxAmount: parseNum(e.gstAmount),
      paymentMode: e.paymentMode,
      referenceNo: e.reference,
      contactName: null,
    })),
    ...transfers.map(t => ({
      id: `transfer-${t.id}`,
      type: "transfer",
      date: t.transferDate,
      description: t.description || "Money Transfer",
      category: "transfer",
      amount: parseNum(t.amount),
      taxAmount: 0,
      paymentMode: "bank_transfer",
      referenceNo: t.referenceNo,
      contactName: null,
    })),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return res.json(transactions);
});

router.get("/companies/:companyId/reports/statement", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const { year } = req.query as { year?: string };

  const targetYear = year ? parseInt(year) : new Date().getFullYear();
  const startDate = new Date(`${targetYear}-01-01`);
  const endDate = new Date(`${targetYear}-12-31T23:59:59`);

  const [incomes, expenses] = await Promise.all([
    db.select().from(incomeTable).where(and(
      eq(incomeTable.companyId, companyId),
      gte(incomeTable.incomeDate, startDate),
      lte(incomeTable.incomeDate, endDate)
    )),
    db.select().from(expensesTable).where(and(
      eq(expensesTable.companyId, companyId),
      gte(expensesTable.expenseDate, startDate),
      lte(expensesTable.expenseDate, endDate)
    )),
  ]);

  const months: Record<string, { month: string; income: number; expense: number; net: number }> = {};
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  for (let m = 0; m < 12; m++) {
    const key = `${targetYear}-${String(m + 1).padStart(2, "0")}`;
    months[key] = { month: `${monthNames[m]} ${targetYear}`, income: 0, expense: 0, net: 0 };
  }

  incomes.forEach(i => {
    const d = new Date(i.incomeDate);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    if (months[key]) months[key].income += parseNum(i.amount);
  });

  expenses.forEach(e => {
    const d = new Date(e.expenseDate);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    if (months[key]) months[key].expense += parseNum(e.amount);
  });

  const statement = Object.values(months).map(m => ({
    ...m,
    net: m.income - m.expense,
  }));

  return res.json(statement);
});

router.get("/companies/:companyId/reports/profit-loss", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const { from, to } = req.query as { from?: string; to?: string };

  const incomeConditions: any[] = [eq(incomeTable.companyId, companyId)];
  const expenseConditions: any[] = [eq(expensesTable.companyId, companyId)];

  if (from) {
    incomeConditions.push(gte(incomeTable.incomeDate, new Date(from)));
    expenseConditions.push(gte(expensesTable.expenseDate, new Date(from)));
  }
  if (to) {
    incomeConditions.push(lte(incomeTable.incomeDate, new Date(to)));
    expenseConditions.push(lte(expensesTable.expenseDate, new Date(to)));
  }

  const [incomes, expenses] = await Promise.all([
    db.select().from(incomeTable).where(and(...incomeConditions)),
    db.select().from(expensesTable).where(and(...expenseConditions)),
  ]);

  const totalIncome = incomes.reduce((sum, i) => sum + parseNum(i.amount), 0);
  const totalTaxIncome = incomes.reduce((sum, i) => sum + parseNum(i.taxAmount), 0);
  const totalExpenses = expenses.reduce((sum, e) => sum + parseNum(e.amount), 0);
  const totalTaxExpenses = expenses.reduce((sum, e) => sum + parseNum(e.gstAmount), 0);
  const netProfit = totalIncome - totalExpenses;

  const monthlyMap: Record<string, { income: number; expense: number }> = {};
  incomes.forEach(i => {
    const d = new Date(i.incomeDate);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    if (!monthlyMap[key]) monthlyMap[key] = { income: 0, expense: 0 };
    monthlyMap[key].income += parseNum(i.amount);
  });
  expenses.forEach(e => {
    const d = new Date(e.expenseDate);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    if (!monthlyMap[key]) monthlyMap[key] = { income: 0, expense: 0 };
    monthlyMap[key].expense += parseNum(e.amount);
  });

  const monthly = Object.entries(monthlyMap).sort(([a], [b]) => a.localeCompare(b)).map(([key, v]) => ({
    period: key,
    income: v.income,
    expense: v.expense,
    net: v.income - v.expense,
  }));

  return res.json({
    totalIncome,
    totalTaxIncome,
    totalExpenses,
    totalTaxExpenses,
    grossProfit: netProfit,
    netProfit,
    monthly,
  });
});

router.get("/companies/:companyId/reports/account-balance", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const accounts = await db.select().from(bankAccountsTable)
    .where(eq(bankAccountsTable.companyId, companyId));

  return res.json(accounts.map(a => ({
    id: a.id,
    accountName: a.accountName,
    bankName: a.bankName,
    accountType: a.accountType,
    openingBalance: parseNum(a.openingBalance),
    currentBalance: parseNum(a.currentBalance),
    currency: a.currency,
    isActive: a.isActive,
  })));
});

router.get("/companies/:companyId/reports/income-by-customer", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const incomes = await db.select().from(incomeTable)
    .where(eq(incomeTable.companyId, companyId));

  const customerMap: Record<string, { contactId: number | null; contactName: string; totalIncome: number; count: number }> = {};

  incomes.forEach(i => {
    const key = i.contactId ? `contact-${i.contactId}` : `name-${i.contactName || "Unknown"}`;
    if (!customerMap[key]) {
      customerMap[key] = {
        contactId: i.contactId,
        contactName: i.contactName || "Unknown",
        totalIncome: 0,
        count: 0,
      };
    }
    customerMap[key].totalIncome += parseNum(i.amount);
    customerMap[key].count++;
  });

  const result = Object.values(customerMap).sort((a, b) => b.totalIncome - a.totalIncome);
  return res.json(result);
});

router.get("/companies/:companyId/reports/expense-by-supplier", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const purchases = await db.select().from(purchasesTable)
    .where(eq(purchasesTable.companyId, companyId));

  const supplierMap: Record<string, { contactId: number | null; contactName: string; totalSpend: number; count: number }> = {};

  purchases.forEach(p => {
    const key = p.contactId ? `contact-${p.contactId}` : `name-${p.contactName || "Unknown"}`;
    if (!supplierMap[key]) {
      supplierMap[key] = {
        contactId: p.contactId,
        contactName: p.contactName || "Unknown",
        totalSpend: 0,
        count: 0,
      };
    }
    supplierMap[key].totalSpend += parseNum(p.totalAmount);
    supplierMap[key].count++;
  });

  const result = Object.values(supplierMap).sort((a, b) => b.totalSpend - a.totalSpend);
  return res.json(result);
});

router.get("/companies/:companyId/reports/sales-tax", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const { year } = req.query as { year?: string };
  const targetYear = year ? parseInt(year) : new Date().getFullYear();

  const [incomes, expenses, sales, purchases] = await Promise.all([
    db.select().from(incomeTable).where(eq(incomeTable.companyId, companyId)),
    db.select().from(expensesTable).where(eq(expensesTable.companyId, companyId)),
    db.select().from(salesTable).where(eq(salesTable.companyId, companyId)),
    db.select().from(purchasesTable).where(eq(purchasesTable.companyId, companyId)),
  ]);

  const monthlyTax: Record<string, { period: string; taxCollected: number; taxPaid: number; netTax: number }> = {};

  const ensureMonth = (key: string, label: string) => {
    if (!monthlyTax[key]) monthlyTax[key] = { period: label, taxCollected: 0, taxPaid: 0, netTax: 0 };
  };

  sales.forEach(s => {
    const d = new Date(s.invoiceDate);
    if (d.getFullYear() !== targetYear) return;
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    ensureMonth(key, key);
    monthlyTax[key].taxCollected += parseNum(s.taxAmount);
  });

  incomes.forEach(i => {
    const d = new Date(i.incomeDate);
    if (d.getFullYear() !== targetYear) return;
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    ensureMonth(key, key);
    monthlyTax[key].taxCollected += parseNum(i.taxAmount);
  });

  purchases.forEach(p => {
    const d = new Date(p.purchaseDate);
    if (d.getFullYear() !== targetYear) return;
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    ensureMonth(key, key);
    monthlyTax[key].taxPaid += parseNum(p.taxAmount);
  });

  expenses.forEach(e => {
    const d = new Date(e.expenseDate);
    if (d.getFullYear() !== targetYear) return;
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    ensureMonth(key, key);
    monthlyTax[key].taxPaid += parseNum(e.gstAmount);
  });

  const result = Object.values(monthlyTax)
    .map(m => ({ ...m, netTax: m.taxCollected - m.taxPaid }))
    .sort((a, b) => a.period.localeCompare(b.period));

  return res.json(result);
});

export default router;

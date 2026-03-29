import { Router, type IRouter } from "express";
import { db, bankAccountsTable, incomeTable, chartOfAccountsTable, moneyTransfersTable, purchaseReturnsTable, productsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

router.post("/companies/:companyId/seed-demo-data", async (req, res) => {
  const companyId = parseInt(req.params.companyId);

  try {
    const existingAccounts = await db.select().from(bankAccountsTable)
      .where(eq(bankAccountsTable.companyId, companyId));

    if (existingAccounts.length > 0) {
      return res.json({ success: true, message: "Demo data already exists", skipped: true });
    }

    const [mainAccount, cashAccount, savingsAccount] = await db.insert(bankAccountsTable).values([
      {
        companyId,
        accountName: "Main Business Account",
        bankName: "Dutch Bangla Bank",
        accountNumber: "2081234567",
        accountType: "current",
        openingBalance: "500000.00",
        currentBalance: "500000.00",
        currency: "BDT",
      },
      {
        companyId,
        accountName: "Petty Cash",
        bankName: "Cash",
        accountNumber: null,
        accountType: "cash",
        openingBalance: "50000.00",
        currentBalance: "50000.00",
        currency: "BDT",
      },
      {
        companyId,
        accountName: "Savings Account",
        bankName: "Islami Bank",
        accountNumber: "2099876543",
        accountType: "savings",
        openingBalance: "1000000.00",
        currentBalance: "1000000.00",
        currency: "BDT",
      },
    ]).returning();

    await db.insert(incomeTable).values([
      {
        companyId,
        title: "Product Sales - January",
        category: "Sales",
        amount: "125000.00",
        taxAmount: "5000.00",
        incomeDate: new Date("2026-01-15"),
        paymentMode: "bank",
        referenceNo: "INV-001",
        notes: "Bulk order from customer",
      },
      {
        companyId,
        title: "Consulting Services",
        category: "Service",
        amount: "45000.00",
        taxAmount: "2000.00",
        incomeDate: new Date("2026-02-10"),
        paymentMode: "upi",
        referenceNo: "SRV-001",
      },
      {
        companyId,
        title: "Product Sales - March",
        category: "Sales",
        amount: "230000.00",
        taxAmount: "9200.00",
        incomeDate: new Date("2026-03-20"),
        paymentMode: "bank",
        referenceNo: "INV-002",
      },
      {
        companyId,
        title: "Commission Income",
        category: "Commission",
        amount: "18500.00",
        taxAmount: "0.00",
        incomeDate: new Date("2026-02-28"),
        paymentMode: "cash",
      },
      {
        companyId,
        title: "Rental Income - Equipment",
        category: "Rental",
        amount: "12000.00",
        taxAmount: "0.00",
        incomeDate: new Date("2026-03-01"),
        paymentMode: "bank",
        referenceNo: "RNT-001",
      },
    ]);

    await db.insert(chartOfAccountsTable).values([
      { companyId, accountCode: "1000", accountName: "Assets", accountType: "asset", description: "All company assets" },
      { companyId, accountCode: "1100", accountName: "Cash and Cash Equivalents", accountType: "asset", description: "Cash, bank balances" },
      { companyId, accountCode: "1200", accountName: "Accounts Receivable", accountType: "asset", description: "Money owed by customers" },
      { companyId, accountCode: "1300", accountName: "Inventory", accountType: "asset", description: "Stock in hand" },
      { companyId, accountCode: "1400", accountName: "Fixed Assets", accountType: "asset", description: "Equipment, vehicles, property" },
      { companyId, accountCode: "2000", accountName: "Liabilities", accountType: "liability", description: "All company liabilities" },
      { companyId, accountCode: "2100", accountName: "Accounts Payable", accountType: "liability", description: "Money owed to suppliers" },
      { companyId, accountCode: "2200", accountName: "Short-term Loans", accountType: "liability", description: "Bank loans due within 1 year" },
      { companyId, accountCode: "2300", accountName: "Tax Payable", accountType: "liability", description: "VAT/GST payable" },
      { companyId, accountCode: "3000", accountName: "Equity", accountType: "equity", description: "Owner equity" },
      { companyId, accountCode: "3100", accountName: "Owner Capital", accountType: "equity", description: "Initial investment" },
      { companyId, accountCode: "3200", accountName: "Retained Earnings", accountType: "equity", description: "Accumulated profits" },
      { companyId, accountCode: "4000", accountName: "Income", accountType: "income", description: "All revenue sources" },
      { companyId, accountCode: "4100", accountName: "Sales Revenue", accountType: "income", description: "Product sales" },
      { companyId, accountCode: "4200", accountName: "Service Revenue", accountType: "income", description: "Service fees" },
      { companyId, accountCode: "4300", accountName: "Other Income", accountType: "income", description: "Commission, rental etc." },
      { companyId, accountCode: "5000", accountName: "Expenses", accountType: "expense", description: "All business expenses" },
      { companyId, accountCode: "5100", accountName: "Cost of Goods Sold", accountType: "expense", description: "Direct cost of products" },
      { companyId, accountCode: "5200", accountName: "Operating Expenses", accountType: "expense", description: "Rent, utilities, salaries" },
      { companyId, accountCode: "5300", accountName: "Marketing & Sales", accountType: "expense", description: "Advertising, promotions" },
      { companyId, accountCode: "5400", accountName: "Administrative", accountType: "expense", description: "Office supplies, misc" },
      { companyId, accountCode: "5500", accountName: "Financial Charges", accountType: "expense", description: "Bank charges, interest" },
    ]);

    if (mainAccount && cashAccount) {
      await db.insert(moneyTransfersTable).values([
        {
          companyId,
          fromBankAccountId: savingsAccount.id,
          toBankAccountId: mainAccount.id,
          amount: "200000.00",
          transferDate: new Date("2026-01-10"),
          referenceNo: "TRF-001",
          description: "Transfer to operating account",
          status: "completed",
        },
        {
          companyId,
          fromBankAccountId: mainAccount.id,
          toBankAccountId: cashAccount.id,
          amount: "25000.00",
          transferDate: new Date("2026-02-01"),
          referenceNo: "TRF-002",
          description: "Petty cash replenishment",
          status: "completed",
        },
      ]);

      await db.update(bankAccountsTable).set({ currentBalance: (1000000 - 200000).toString() }).where(eq(bankAccountsTable.id, savingsAccount.id));
      await db.update(bankAccountsTable).set({ currentBalance: (500000 + 200000 - 25000).toString() }).where(eq(bankAccountsTable.id, mainAccount.id));
      await db.update(bankAccountsTable).set({ currentBalance: (50000 + 25000).toString() }).where(eq(bankAccountsTable.id, cashAccount.id));
    }

    await db.insert(purchaseReturnsTable).values([
      {
        companyId,
        returnNumber: "PR-2026-1001",
        returnDate: new Date("2026-01-25"),
        contactName: "ABC Supplier",
        items: [{ productName: "Widget A", quantity: 5, rate: 500, amount: 2500 }],
        totalAmount: "2500.00",
        reason: "Defective items received",
        status: "approved",
      },
    ]);

    await db.update(productsTable)
      .set({ reorderLevel: "5" } as any)
      .where(eq(productsTable.companyId, companyId));

    return res.json({ success: true, message: "Demo data seeded successfully" });
  } catch (error: any) {
    console.error("Seed error:", error);
    return res.status(500).json({ success: false, error: error.message });
  }
});

export default router;

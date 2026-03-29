import { Router, type IRouter } from "express";
import { db, bankAccountsTable, openingBalancesTable, moneyTransfersTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";

const router: IRouter = Router();

function parseBankAccount(a: any) {
  return {
    ...a,
    openingBalance: parseFloat(a.openingBalance) || 0,
    currentBalance: parseFloat(a.currentBalance) || 0,
  };
}

router.get("/companies/:companyId/bank-accounts", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const accounts = await db.select().from(bankAccountsTable)
    .where(eq(bankAccountsTable.companyId, companyId))
    .orderBy(desc(bankAccountsTable.createdAt));
  return res.json(accounts.map(parseBankAccount));
});

router.post("/companies/:companyId/bank-accounts", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const { accountName, bankName, accountNumber, accountType, openingBalance, currency } = req.body;
  if (!accountName || !bankName) return res.status(400).json({ error: "Account name and bank name required" });

  const ob = parseFloat(openingBalance) || 0;
  const [account] = await db.insert(bankAccountsTable).values({
    companyId,
    accountName,
    bankName,
    accountNumber: accountNumber || null,
    accountType: accountType || "current",
    openingBalance: ob.toString(),
    currentBalance: ob.toString(),
    currency: currency || "BDT",
  }).returning();

  return res.status(201).json(parseBankAccount(account));
});

router.get("/companies/:companyId/bank-accounts/:accountId", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const accountId = parseInt(req.params.accountId);
  const [account] = await db.select().from(bankAccountsTable)
    .where(and(eq(bankAccountsTable.id, accountId), eq(bankAccountsTable.companyId, companyId)));
  if (!account) return res.status(404).json({ error: "Not found" });
  return res.json(parseBankAccount(account));
});

router.patch("/companies/:companyId/bank-accounts/:accountId", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const accountId = parseInt(req.params.accountId);
  const { accountName, bankName, accountNumber, accountType, openingBalance, currency, isActive } = req.body;

  const updates: any = { updatedAt: new Date() };
  if (accountName !== undefined) updates.accountName = accountName;
  if (bankName !== undefined) updates.bankName = bankName;
  if (accountNumber !== undefined) updates.accountNumber = accountNumber;
  if (accountType !== undefined) updates.accountType = accountType;
  if (openingBalance !== undefined) updates.openingBalance = parseFloat(openingBalance).toString();
  if (currency !== undefined) updates.currency = currency;
  if (isActive !== undefined) updates.isActive = isActive;

  const [updated] = await db.update(bankAccountsTable).set(updates)
    .where(and(eq(bankAccountsTable.id, accountId), eq(bankAccountsTable.companyId, companyId)))
    .returning();
  if (!updated) return res.status(404).json({ error: "Not found" });
  return res.json(parseBankAccount(updated));
});

router.delete("/companies/:companyId/bank-accounts/:accountId", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const accountId = parseInt(req.params.accountId);
  await db.delete(bankAccountsTable)
    .where(and(eq(bankAccountsTable.id, accountId), eq(bankAccountsTable.companyId, companyId)));
  return res.json({ success: true, message: "Bank account deleted" });
});

export default router;

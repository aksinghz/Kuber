import { Router, type IRouter } from "express";
import { db, moneyTransfersTable, bankAccountsTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";

const router: IRouter = Router();

function parseTransfer(t: any) {
  return {
    ...t,
    amount: parseFloat(t.amount) || 0,
  };
}

async function updateBankBalance(accountId: number, delta: number) {
  const [account] = await db.select().from(bankAccountsTable).where(eq(bankAccountsTable.id, accountId));
  if (!account) return;
  const current = parseFloat(account.currentBalance as unknown as string) || 0;
  await db.update(bankAccountsTable).set({
    currentBalance: (current + delta).toString(),
    updatedAt: new Date(),
  }).where(eq(bankAccountsTable.id, accountId));
}

router.get("/companies/:companyId/money-transfers", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const transfers = await db.select({
    transfer: moneyTransfersTable,
    fromAccount: { accountName: bankAccountsTable.accountName, bankName: bankAccountsTable.bankName },
  }).from(moneyTransfersTable)
    .leftJoin(bankAccountsTable, eq(moneyTransfersTable.fromBankAccountId, bankAccountsTable.id))
    .where(eq(moneyTransfersTable.companyId, companyId))
    .orderBy(desc(moneyTransfersTable.createdAt));

  const allTransfers = await db.select().from(moneyTransfersTable)
    .where(eq(moneyTransfersTable.companyId, companyId))
    .orderBy(desc(moneyTransfersTable.createdAt));

  const allFromAccounts = await db.select().from(bankAccountsTable).where(eq(bankAccountsTable.companyId, companyId));
  const accountMap = new Map(allFromAccounts.map(a => [a.id, a]));

  return res.json(allTransfers.map(t => ({
    ...parseTransfer(t),
    fromAccountName: accountMap.get(t.fromBankAccountId)?.accountName || "Unknown",
    fromBankName: accountMap.get(t.fromBankAccountId)?.bankName || "",
    toAccountName: accountMap.get(t.toBankAccountId)?.accountName || "Unknown",
    toBankName: accountMap.get(t.toBankAccountId)?.bankName || "",
  })));
});

router.post("/companies/:companyId/money-transfers", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const { fromBankAccountId, toBankAccountId, amount, transferDate, referenceNo, description } = req.body;
  if (!fromBankAccountId || !toBankAccountId || !amount) {
    return res.status(400).json({ error: "From account, to account, and amount required" });
  }
  if (fromBankAccountId === toBankAccountId) {
    return res.status(400).json({ error: "Cannot transfer to same account" });
  }

  const transferAmount = parseFloat(amount);
  if (isNaN(transferAmount) || transferAmount <= 0) {
    return res.status(400).json({ error: "Invalid amount" });
  }

  const [transfer] = await db.insert(moneyTransfersTable).values({
    companyId,
    fromBankAccountId,
    toBankAccountId,
    amount: transferAmount.toString(),
    transferDate: transferDate ? new Date(transferDate) : new Date(),
    referenceNo: referenceNo || null,
    description: description || null,
    status: "completed",
  }).returning();

  await updateBankBalance(fromBankAccountId, -transferAmount);
  await updateBankBalance(toBankAccountId, transferAmount);

  return res.status(201).json(parseTransfer(transfer));
});

router.delete("/companies/:companyId/money-transfers/:transferId", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const transferId = parseInt(req.params.transferId);

  const [transfer] = await db.select().from(moneyTransfersTable)
    .where(and(eq(moneyTransfersTable.id, transferId), eq(moneyTransfersTable.companyId, companyId)));
  if (!transfer) return res.status(404).json({ error: "Not found" });

  const amount = parseFloat(transfer.amount as unknown as string);
  await db.delete(moneyTransfersTable)
    .where(and(eq(moneyTransfersTable.id, transferId), eq(moneyTransfersTable.companyId, companyId)));

  await updateBankBalance(transfer.fromBankAccountId, amount);
  await updateBankBalance(transfer.toBankAccountId, -amount);

  return res.json({ success: true, message: "Transfer deleted" });
});

export default router;

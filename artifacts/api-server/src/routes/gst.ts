import { Router } from "express";
import {
  db,
  gstLedgerEntriesTable, gstReturnsTable, itcEntriesTable,
  eWayBillsTable, tdsEntriesTable,
  insertGstLedgerEntrySchema, insertGstReturnSchema,
  insertItcEntrySchema, insertEWayBillSchema, insertTdsEntrySchema,
  salesTable, purchasesTable,
} from "@workspace/db";
import { eq, and, desc, sql } from "drizzle-orm";

const router = Router();
const BASE = "/companies/:companyId";

function cid(req: any) { return Number(req.params.companyId); }

// ── GST Compliance Dashboard ───────────────────────────────────────────────
router.get(`${BASE}/gst/dashboard`, async (req, res) => {
  const companyId = cid(req);
  const now = new Date();
  const currentPeriod = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const currentFY = now.getMonth() >= 3
    ? `${now.getFullYear()}-${String(now.getFullYear() + 1).slice(2)}`
    : `${now.getFullYear() - 1}-${String(now.getFullYear()).slice(2)}`;

  // Ledger balances
  const ledgerRows = await db.select({
    ledgerType: gstLedgerEntriesTable.ledgerType,
    taxType: gstLedgerEntriesTable.taxType,
    entryType: gstLedgerEntriesTable.entryType,
    total: sql<string>`COALESCE(SUM(${gstLedgerEntriesTable.amount}),0)`,
  }).from(gstLedgerEntriesTable)
    .where(eq(gstLedgerEntriesTable.companyId, companyId))
    .groupBy(gstLedgerEntriesTable.ledgerType, gstLedgerEntriesTable.taxType, gstLedgerEntriesTable.entryType);

  // Calculate net balances per ledger type
  const ledgerBalance: Record<string, number> = { cash: 0, credit: 0, liability: 0 };
  for (const row of ledgerRows) {
    const v = parseFloat(row.total);
    ledgerBalance[row.ledgerType] = (ledgerBalance[row.ledgerType] ?? 0) + (row.entryType === "credit" ? v : -v);
  }

  // ITC summary
  const [itcSummary] = await db.select({
    available: sql<string>`COALESCE(SUM(CASE WHEN status='available' THEN total_itc ELSE 0 END),0)`,
    utilized: sql<string>`COALESCE(SUM(CASE WHEN status='utilized' THEN total_itc ELSE 0 END),0)`,
    reversed: sql<string>`COALESCE(SUM(CASE WHEN status='reversed' THEN total_itc ELSE 0 END),0)`,
    mismatched: sql<string>`COALESCE(SUM(CASE WHEN match_status='unmatched' THEN 1 ELSE 0 END),0)`,
    total: sql<string>`COALESCE(COUNT(*),0)`,
  }).from(itcEntriesTable).where(eq(itcEntriesTable.companyId, companyId));

  // Pending returns
  const pendingReturns = await db.select().from(gstReturnsTable)
    .where(and(eq(gstReturnsTable.companyId, companyId), eq(gstReturnsTable.status, "pending")))
    .orderBy(gstReturnsTable.dueDate).limit(10);

  // Return filing history (last 6 months)
  const filedReturns = await db.select().from(gstReturnsTable)
    .where(and(eq(gstReturnsTable.companyId, companyId), eq(gstReturnsTable.status, "filed")))
    .orderBy(desc(gstReturnsTable.filedDate)).limit(10);

  // E-Way bill stats
  const [ewbStats] = await db.select({
    total: sql<string>`COALESCE(COUNT(*),0)`,
    active: sql<string>`COALESCE(SUM(CASE WHEN status='active' THEN 1 ELSE 0 END),0)`,
    expired: sql<string>`COALESCE(SUM(CASE WHEN status='expired' THEN 1 ELSE 0 END),0)`,
    cancelled: sql<string>`COALESCE(SUM(CASE WHEN status='cancelled' THEN 1 ELSE 0 END),0)`,
  }).from(eWayBillsTable).where(eq(eWayBillsTable.companyId, companyId));

  // TDS summary
  const [tdsSummary] = await db.select({
    totalDeducted: sql<string>`COALESCE(SUM(total_deduction),0)`,
    totalDeposited: sql<string>`COALESCE(SUM(CASE WHEN status='deposited' THEN total_deduction ELSE 0 END),0)`,
    pendingDeposit: sql<string>`COALESCE(SUM(CASE WHEN status='pending' THEN total_deduction ELSE 0 END),0)`,
    totalEntries: sql<string>`COALESCE(COUNT(*),0)`,
    pendingCertificates: sql<string>`COALESCE(SUM(CASE WHEN status='deposited' AND return_filed=false THEN 1 ELSE 0 END),0)`,
  }).from(tdsEntriesTable).where(
    and(eq(tdsEntriesTable.companyId, companyId), eq(tdsEntriesTable.financialYear, currentFY))
  );

  // Compliance score (simple heuristic)
  const totalPendingReturns = pendingReturns.length;
  const hasMismatches = Number(itcSummary?.mismatched ?? 0) > 0;
  const hasPendingTds = parseFloat(tdsSummary?.pendingDeposit ?? "0") > 0;
  let complianceScore = 100;
  complianceScore -= Math.min(totalPendingReturns * 10, 40);
  if (hasMismatches) complianceScore -= 15;
  if (hasPendingTds) complianceScore -= 10;
  complianceScore = Math.max(0, complianceScore);

  // GST output liability from sales (current period)
  const [salesGst] = await db.select({
    taxableValue: sql<string>`COALESCE(SUM(subtotal),0)`,
    taxAmount: sql<string>`COALESCE(SUM(tax_amount),0)`,
  }).from(salesTable).where(eq(salesTable.companyId, companyId));

  // GST input credit from purchases (current period)
  const [purchaseGst] = await db.select({
    taxableValue: sql<string>`COALESCE(SUM(subtotal),0)`,
    taxAmount: sql<string>`COALESCE(SUM(tax_amount),0)`,
  }).from(purchasesTable).where(eq(purchasesTable.companyId, companyId));

  const gstPayable = Math.max(0,
    parseFloat(salesGst?.taxAmount ?? "0") - parseFloat(purchaseGst?.taxAmount ?? "0")
  );

  res.json({
    currentPeriod,
    currentFY,
    complianceScore,
    ledgerBalance,
    gstPayable,
    outputTax: parseFloat(salesGst?.taxAmount ?? "0"),
    inputTax: parseFloat(purchaseGst?.taxAmount ?? "0"),
    itc: {
      available: parseFloat(itcSummary?.available ?? "0"),
      utilized: parseFloat(itcSummary?.utilized ?? "0"),
      reversed: parseFloat(itcSummary?.reversed ?? "0"),
      mismatchCount: Number(itcSummary?.mismatched ?? 0),
      totalEntries: Number(itcSummary?.total ?? 0),
    },
    returns: {
      pending: pendingReturns,
      filed: filedReturns,
      pendingCount: totalPendingReturns,
    },
    eWayBills: ewbStats,
    tds: {
      totalDeducted: parseFloat(tdsSummary?.totalDeducted ?? "0"),
      totalDeposited: parseFloat(tdsSummary?.totalDeposited ?? "0"),
      pendingDeposit: parseFloat(tdsSummary?.pendingDeposit ?? "0"),
      totalEntries: Number(tdsSummary?.totalEntries ?? 0),
      pendingCertificates: Number(tdsSummary?.pendingCertificates ?? 0),
    },
  });
});

// ── GST Ledger ─────────────────────────────────────────────────────────────
router.get(`${BASE}/gst/ledger`, async (req, res) => {
  const companyId = cid(req);
  const { ledgerType, period } = req.query as Record<string, string>;
  const conditions = [eq(gstLedgerEntriesTable.companyId, companyId)];
  if (ledgerType) conditions.push(eq(gstLedgerEntriesTable.ledgerType, ledgerType));
  if (period) conditions.push(eq(gstLedgerEntriesTable.period, period));
  const entries = await db.select().from(gstLedgerEntriesTable)
    .where(and(...conditions)).orderBy(desc(gstLedgerEntriesTable.entryDate));
  res.json(entries);
});

router.post(`${BASE}/gst/ledger`, async (req, res) => {
  const companyId = cid(req);
  const parsed = insertGstLedgerEntrySchema.safeParse({ ...req.body, companyId });
  if (!parsed.success) return res.status(400).json({ error: parsed.error.message });
  const [entry] = await db.insert(gstLedgerEntriesTable).values(parsed.data).returning();
  res.status(201).json(entry);
});

// ── GST Returns ───────────────────────────────────────────────────────────
router.get(`${BASE}/gst/returns`, async (req, res) => {
  const companyId = cid(req);
  const returns = await db.select().from(gstReturnsTable)
    .where(eq(gstReturnsTable.companyId, companyId))
    .orderBy(desc(gstReturnsTable.period));
  res.json(returns);
});

router.post(`${BASE}/gst/returns`, async (req, res) => {
  const companyId = cid(req);
  const parsed = insertGstReturnSchema.safeParse({ ...req.body, companyId });
  if (!parsed.success) return res.status(400).json({ error: parsed.error.message });
  const [r] = await db.insert(gstReturnsTable).values(parsed.data).returning();
  res.status(201).json(r);
});

router.patch(`${BASE}/gst/returns/:returnId`, async (req, res) => {
  const companyId = cid(req);
  const returnId = Number(req.params.returnId);
  const [updated] = await db.update(gstReturnsTable)
    .set({ ...req.body, updatedAt: new Date() })
    .where(and(eq(gstReturnsTable.id, returnId), eq(gstReturnsTable.companyId, companyId)))
    .returning();
  if (!updated) return res.status(404).json({ error: "Not found" });
  res.json(updated);
});

router.delete(`${BASE}/gst/returns/:returnId`, async (req, res) => {
  const companyId = cid(req);
  const returnId = Number(req.params.returnId);
  await db.delete(gstReturnsTable)
    .where(and(eq(gstReturnsTable.id, returnId), eq(gstReturnsTable.companyId, companyId)));
  res.status(204).send();
});

// ── ITC Entries ────────────────────────────────────────────────────────────
router.get(`${BASE}/gst/itc`, async (req, res) => {
  const companyId = cid(req);
  const { status, period } = req.query as Record<string, string>;
  const conditions = [eq(itcEntriesTable.companyId, companyId)];
  if (status) conditions.push(eq(itcEntriesTable.status, status));
  if (period) conditions.push(eq(itcEntriesTable.period, period));
  const entries = await db.select().from(itcEntriesTable)
    .where(and(...conditions)).orderBy(desc(itcEntriesTable.invoiceDate));
  res.json(entries);
});

router.post(`${BASE}/gst/itc`, async (req, res) => {
  const companyId = cid(req);
  const data = { ...req.body, companyId };
  if (data.cgst && data.sgst && data.igst) {
    data.totalItc = (parseFloat(data.cgst) + parseFloat(data.sgst) + parseFloat(data.igst) + parseFloat(data.cess ?? 0)).toString();
  }
  const parsed = insertItcEntrySchema.safeParse(data);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.message });
  const [entry] = await db.insert(itcEntriesTable).values(parsed.data).returning();
  res.status(201).json(entry);
});

router.patch(`${BASE}/gst/itc/:itcId`, async (req, res) => {
  const companyId = cid(req);
  const itcId = Number(req.params.itcId);
  const [updated] = await db.update(itcEntriesTable)
    .set({ ...req.body, updatedAt: new Date() })
    .where(and(eq(itcEntriesTable.id, itcId), eq(itcEntriesTable.companyId, companyId)))
    .returning();
  if (!updated) return res.status(404).json({ error: "Not found" });
  res.json(updated);
});

router.delete(`${BASE}/gst/itc/:itcId`, async (req, res) => {
  const companyId = cid(req);
  const itcId = Number(req.params.itcId);
  await db.delete(itcEntriesTable)
    .where(and(eq(itcEntriesTable.id, itcId), eq(itcEntriesTable.companyId, companyId)));
  res.status(204).send();
});

// ── E-Way Bills ────────────────────────────────────────────────────────────
router.get(`${BASE}/gst/eway-bills`, async (req, res) => {
  const companyId = cid(req);
  const { status } = req.query as Record<string, string>;
  const conditions = [eq(eWayBillsTable.companyId, companyId)];
  if (status) conditions.push(eq(eWayBillsTable.status, status));
  const bills = await db.select().from(eWayBillsTable)
    .where(and(...conditions)).orderBy(desc(eWayBillsTable.createdAt));
  res.json(bills);
});

router.post(`${BASE}/gst/eway-bills`, async (req, res) => {
  const companyId = cid(req);
  const data = { ...req.body, companyId };
  // Auto-calculate validity based on distance
  if (data.approximateDistance && !data.validUpto) {
    const days = Math.max(1, Math.ceil(data.approximateDistance / 200));
    const validUpto = new Date();
    validUpto.setDate(validUpto.getDate() + days);
    data.validUpto = validUpto;
  }
  if (!data.generatedAt) data.generatedAt = new Date();
  // Auto-generate EWB number (simulated)
  if (!data.ewbNumber) {
    data.ewbNumber = `EWB${Date.now()}`;
  }
  const parsed = insertEWayBillSchema.safeParse(data);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.message });
  const [bill] = await db.insert(eWayBillsTable).values(parsed.data).returning();
  res.status(201).json(bill);
});

router.patch(`${BASE}/gst/eway-bills/:ewbId`, async (req, res) => {
  const companyId = cid(req);
  const ewbId = Number(req.params.ewbId);
  const [updated] = await db.update(eWayBillsTable)
    .set({ ...req.body, updatedAt: new Date() })
    .where(and(eq(eWayBillsTable.id, ewbId), eq(eWayBillsTable.companyId, companyId)))
    .returning();
  if (!updated) return res.status(404).json({ error: "Not found" });
  res.json(updated);
});

// Cancel E-Way Bill
router.post(`${BASE}/gst/eway-bills/:ewbId/cancel`, async (req, res) => {
  const companyId = cid(req);
  const ewbId = Number(req.params.ewbId);
  const { reason } = req.body;
  const [updated] = await db.update(eWayBillsTable)
    .set({ status: "cancelled", cancelledAt: new Date(), cancelReason: reason, updatedAt: new Date() })
    .where(and(eq(eWayBillsTable.id, ewbId), eq(eWayBillsTable.companyId, companyId)))
    .returning();
  if (!updated) return res.status(404).json({ error: "Not found" });
  res.json(updated);
});

// ── TDS Entries ────────────────────────────────────────────────────────────
router.get(`${BASE}/tds`, async (req, res) => {
  const companyId = cid(req);
  const { status, quarter, financialYear } = req.query as Record<string, string>;
  const conditions = [eq(tdsEntriesTable.companyId, companyId)];
  if (status) conditions.push(eq(tdsEntriesTable.status, status));
  if (quarter) conditions.push(eq(tdsEntriesTable.quarter, quarter));
  if (financialYear) conditions.push(eq(tdsEntriesTable.financialYear, financialYear));
  const entries = await db.select().from(tdsEntriesTable)
    .where(and(...conditions)).orderBy(desc(tdsEntriesTable.paymentDate));
  res.json(entries);
});

router.post(`${BASE}/tds`, async (req, res) => {
  const companyId = cid(req);
  const data = { ...req.body, companyId };
  // Auto-calculate net payment
  if (data.paymentAmount && data.tdsAmount) {
    const surcharge = parseFloat(data.surcharge ?? 0);
    const cess = parseFloat(data.educationCess ?? 0);
    data.totalDeduction = (parseFloat(data.tdsAmount) + surcharge + cess).toString();
    data.netPayment = (parseFloat(data.paymentAmount) - parseFloat(data.totalDeduction)).toString();
  }
  // Auto-determine quarter from payment date
  if (data.paymentDate && !data.quarter) {
    const month = new Date(data.paymentDate).getMonth() + 1; // 1-12
    if (month >= 4 && month <= 6) data.quarter = "Q1";
    else if (month >= 7 && month <= 9) data.quarter = "Q2";
    else if (month >= 10 && month <= 12) data.quarter = "Q3";
    else data.quarter = "Q4";
  }
  // TDS due date: 7th of next month (simplified)
  if (data.paymentDate && !data.dueDate) {
    const pd = new Date(data.paymentDate);
    const dueDate = new Date(pd.getFullYear(), pd.getMonth() + 1, 7);
    data.dueDate = dueDate;
  }
  const parsed = insertTdsEntrySchema.safeParse(data);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.message });
  const [entry] = await db.insert(tdsEntriesTable).values(parsed.data).returning();
  res.status(201).json(entry);
});

router.patch(`${BASE}/tds/:tdsId`, async (req, res) => {
  const companyId = cid(req);
  const tdsId = Number(req.params.tdsId);
  const [updated] = await db.update(tdsEntriesTable)
    .set({ ...req.body, updatedAt: new Date() })
    .where(and(eq(tdsEntriesTable.id, tdsId), eq(tdsEntriesTable.companyId, companyId)))
    .returning();
  if (!updated) return res.status(404).json({ error: "Not found" });
  res.json(updated);
});

router.delete(`${BASE}/tds/:tdsId`, async (req, res) => {
  const companyId = cid(req);
  const tdsId = Number(req.params.tdsId);
  await db.delete(tdsEntriesTable)
    .where(and(eq(tdsEntriesTable.id, tdsId), eq(tdsEntriesTable.companyId, companyId)));
  res.status(204).send();
});

// Mark TDS as deposited
router.post(`${BASE}/tds/:tdsId/deposit`, async (req, res) => {
  const companyId = cid(req);
  const tdsId = Number(req.params.tdsId);
  const { challanNumber, bsrCode, depositedDate } = req.body;
  const [updated] = await db.update(tdsEntriesTable)
    .set({ status: "deposited", challanNumber, bsrCode, depositedDate: new Date(depositedDate), updatedAt: new Date() })
    .where(and(eq(tdsEntriesTable.id, tdsId), eq(tdsEntriesTable.companyId, companyId)))
    .returning();
  if (!updated) return res.status(404).json({ error: "Not found" });
  res.json(updated);
});

export default router;

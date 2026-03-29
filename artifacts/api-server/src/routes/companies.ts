import { Router, type IRouter } from "express";
import { db, companiesTable, userCompaniesTable, usersTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";

const router: IRouter = Router();

async function getUid(req: any): Promise<number | null> {
  const uid = req.cookies?.["bizos_uid"];
  return uid ? parseInt(uid) : null;
}

async function assertCompanyAccess(userId: number, companyId: number): Promise<boolean> {
  const access = await db.select().from(userCompaniesTable)
    .where(and(eq(userCompaniesTable.userId, userId), eq(userCompaniesTable.companyId, companyId)))
    .limit(1);
  return access.length > 0;
}

router.get("/companies", async (req, res) => {
  const uid = await getUid(req);
  if (!uid) return res.status(401).json({ error: "Not authenticated" });

  const rows = await db.select({ company: companiesTable })
    .from(userCompaniesTable)
    .innerJoin(companiesTable, eq(userCompaniesTable.companyId, companiesTable.id))
    .where(eq(userCompaniesTable.userId, uid));

  return res.json(rows.map(r => r.company));
});

router.post("/companies", async (req, res) => {
  const uid = await getUid(req);
  if (!uid) return res.status(401).json({ error: "Not authenticated" });

  const { name, legalName, gstin, pan, phone, email, address, city, state, pincode, country, currency, financialYearStart } = req.body;
  if (!name) return res.status(400).json({ error: "Company name required" });

  const [company] = await db.insert(companiesTable).values({
    name, legalName, gstin, pan, phone, email, address, city, state, pincode,
    country: country || "India",
    currency: currency || "INR",
    financialYearStart: financialYearStart || "04-01",
  }).returning();

  await db.insert(userCompaniesTable).values({ userId: uid, companyId: company.id, role: "admin" });

  return res.status(201).json(company);
});

router.get("/companies/:companyId", async (req, res) => {
  const uid = await getUid(req);
  if (!uid) return res.status(401).json({ error: "Not authenticated" });
  const companyId = parseInt(req.params.companyId);
  if (!await assertCompanyAccess(uid, companyId)) return res.status(403).json({ error: "Access denied" });

  const [company] = await db.select().from(companiesTable).where(eq(companiesTable.id, companyId));
  if (!company) return res.status(404).json({ error: "Company not found" });
  return res.json(company);
});

router.patch("/companies/:companyId", async (req, res) => {
  const uid = await getUid(req);
  if (!uid) return res.status(401).json({ error: "Not authenticated" });
  const companyId = parseInt(req.params.companyId);
  if (!await assertCompanyAccess(uid, companyId)) return res.status(403).json({ error: "Access denied" });

  const {
    name, legalName, gstin, pan, phone, email, website,
    address, city, state, pincode, country, currency, financialYearStart,
    bankName, bankAccountNumber, bankIfsc, bankAccountHolder, bankBranch, upiId,
    msmeNumber, cin, invoicePrefix, invoiceNotes, isActive
  } = req.body;
  const [updated] = await db.update(companiesTable).set({
    ...(name !== undefined && { name }),
    ...(legalName !== undefined && { legalName }),
    ...(gstin !== undefined && { gstin }),
    ...(pan !== undefined && { pan }),
    ...(phone !== undefined && { phone }),
    ...(email !== undefined && { email }),
    ...(website !== undefined && { website }),
    ...(address !== undefined && { address }),
    ...(city !== undefined && { city }),
    ...(state !== undefined && { state }),
    ...(pincode !== undefined && { pincode }),
    ...(country !== undefined && { country }),
    ...(currency !== undefined && { currency }),
    ...(financialYearStart !== undefined && { financialYearStart }),
    ...(bankName !== undefined && { bankName }),
    ...(bankAccountNumber !== undefined && { bankAccountNumber }),
    ...(bankIfsc !== undefined && { bankIfsc }),
    ...(bankAccountHolder !== undefined && { bankAccountHolder }),
    ...(bankBranch !== undefined && { bankBranch }),
    ...(upiId !== undefined && { upiId }),
    ...(msmeNumber !== undefined && { msmeNumber }),
    ...(cin !== undefined && { cin }),
    ...(invoicePrefix !== undefined && { invoicePrefix }),
    ...(invoiceNotes !== undefined && { invoiceNotes }),
    ...(isActive !== undefined && { isActive }),
    updatedAt: new Date(),
  }).where(eq(companiesTable.id, companyId)).returning();

  return res.json(updated);
});

router.delete("/companies/:companyId", async (req, res) => {
  const uid = await getUid(req);
  if (!uid) return res.status(401).json({ error: "Not authenticated" });
  const companyId = parseInt(req.params.companyId);
  if (!await assertCompanyAccess(uid, companyId)) return res.status(403).json({ error: "Access denied" });

  await db.delete(companiesTable).where(eq(companiesTable.id, companyId));
  return res.json({ success: true, message: "Company deleted" });
});

router.post("/companies/:companyId/switch", async (req, res) => {
  const uid = await getUid(req);
  if (!uid) return res.status(401).json({ error: "Not authenticated" });
  const companyId = parseInt(req.params.companyId);
  if (!await assertCompanyAccess(uid, companyId)) return res.status(403).json({ error: "Access denied" });

  await db.update(usersTable).set({ activeCompanyId: companyId }).where(eq(usersTable.id, uid));
  const [company] = await db.select().from(companiesTable).where(eq(companiesTable.id, companyId));
  return res.json(company);
});

export default router;

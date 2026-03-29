import { Router, type IRouter } from "express";
import { db, contactsTable } from "@workspace/db";
import { eq, and, ilike, sql } from "drizzle-orm";

const router: IRouter = Router();

router.get("/companies/:companyId/contacts", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const { search, type, branchId } = req.query as { search?: string; type?: string; branchId?: string };

  const conditions = [eq(contactsTable.companyId, companyId)];
  if (type) conditions.push(eq(contactsTable.type, type));
  if (search) conditions.push(ilike(contactsTable.name, `%${search}%`));
  if (branchId) conditions.push(eq(contactsTable.branchId, parseInt(branchId)));

  const contacts = await db.select().from(contactsTable).where(and(...conditions));
  return res.json(contacts.map(c => ({
    ...c,
    currentDue: parseFloat(c.currentDue as unknown as string) || 0,
    creditLimit: c.creditLimit ? parseFloat(c.creditLimit as unknown as string) : null,
  })));
});

router.post("/companies/:companyId/contacts", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const { type, name, phone, email, gstin, pan, address, city, state, creditLimit, branchId } = req.body;
  if (!name) return res.status(400).json({ error: "Name required" });

  const [contact] = await db.insert(contactsTable).values({
    companyId, type: type || "customer", name, phone, email, gstin, pan, address, city, state,
    branchId: branchId || null,
    creditLimit: creditLimit?.toString(),
  }).returning();

  return res.status(201).json({ ...contact, currentDue: 0, creditLimit: creditLimit || null });
});

router.get("/companies/:companyId/contacts/:contactId", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const contactId = parseInt(req.params.contactId);
  const [contact] = await db.select().from(contactsTable)
    .where(and(eq(contactsTable.id, contactId), eq(contactsTable.companyId, companyId)));
  if (!contact) return res.status(404).json({ error: "Not found" });
  return res.json({ ...contact, currentDue: parseFloat(contact.currentDue as unknown as string) || 0 });
});

router.patch("/companies/:companyId/contacts/:contactId", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const contactId = parseInt(req.params.contactId);
  const { type, name, phone, email, gstin, pan, address, city, state, creditLimit, branchId } = req.body;

  const [updated] = await db.update(contactsTable).set({
    ...(type && { type }),
    ...(name && { name }),
    ...(phone !== undefined && { phone }),
    ...(email !== undefined && { email }),
    ...(gstin !== undefined && { gstin }),
    ...(pan !== undefined && { pan }),
    ...(address !== undefined && { address }),
    ...(city !== undefined && { city }),
    ...(state !== undefined && { state }),
    ...(creditLimit !== undefined && { creditLimit: creditLimit?.toString() }),
    ...(branchId !== undefined && { branchId: branchId || null }),
    updatedAt: new Date(),
  }).where(and(eq(contactsTable.id, contactId), eq(contactsTable.companyId, companyId))).returning();

  return res.json({ ...updated, currentDue: parseFloat(updated.currentDue as unknown as string) || 0 });
});

router.delete("/companies/:companyId/contacts/:contactId", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const contactId = parseInt(req.params.contactId);
  await db.delete(contactsTable).where(and(eq(contactsTable.id, contactId), eq(contactsTable.companyId, companyId)));
  return res.json({ success: true, message: "Contact deleted" });
});

export default router;

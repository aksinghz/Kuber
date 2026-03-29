import { Router, type IRouter } from "express";
import { db, leadsTable, leadActivitiesTable, quotationsTable, quotationItemsTable } from "@workspace/db";
import { eq, and, desc, ilike, or } from "drizzle-orm";

const router: IRouter = Router();

function parseNum(v: any): number {
  return parseFloat(v as string) || 0;
}

function formatLead(lead: any) {
  return {
    ...lead,
    value: parseNum(lead.value),
    tags: Array.isArray(lead.tags) ? lead.tags : [],
  };
}

function formatActivity(a: any) {
  return { ...a };
}

function formatQuotation(q: any, items: any[] = []) {
  return {
    ...q,
    subtotal: parseNum(q.subtotal),
    totalDiscount: parseNum(q.totalDiscount),
    totalTax: parseNum(q.totalTax),
    total: parseNum(q.total),
    items: items.map(i => ({
      ...i,
      quantity: parseNum(i.quantity),
      rate: parseNum(i.rate),
      discount: parseNum(i.discount),
      gstRate: parseNum(i.gstRate),
      gstAmount: parseNum(i.gstAmount),
      amount: parseNum(i.amount),
    })),
  };
}

// ── List leads ──────────────────────────────────────────────────────────────
router.get("/companies/:companyId/leads", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const { status, assignedTo, search, branchId } = req.query as { status?: string; assignedTo?: string; search?: string; branchId?: string };

  const conditions: any[] = [eq(leadsTable.companyId, companyId)];
  if (status) conditions.push(eq(leadsTable.status, status));
  if (assignedTo) conditions.push(eq(leadsTable.assignedToId, parseInt(assignedTo)));
  if (branchId) conditions.push(eq(leadsTable.branchId, parseInt(branchId)));
  if (search) {
    conditions.push(
      or(
        ilike(leadsTable.title, `%${search}%`),
        ilike(leadsTable.contactName, `%${search}%`),
        ilike(leadsTable.contactCompany, `%${search}%`)
      )
    );
  }

  const leads = await db.select().from(leadsTable).where(and(...conditions)).orderBy(desc(leadsTable.updatedAt));
  return res.json(leads.map(formatLead));
});

// ── Create lead ─────────────────────────────────────────────────────────────
router.post("/companies/:companyId/leads", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const {
    title, contactName, contactEmail, contactPhone, contactCompany,
    source, status, priority, value, tags, notes, nextFollowupDate,
    assignedToId, assignedToName, createdById, createdByName, branchId,
  } = req.body;

  if (!title || !contactName) {
    return res.status(400).json({ error: "Title and contact name are required" });
  }

  const [lead] = await db.insert(leadsTable).values({
    companyId,
    branchId: branchId || null,
    title: title.trim(),
    contactName: contactName.trim(),
    contactEmail: contactEmail || null,
    contactPhone: contactPhone || null,
    contactCompany: contactCompany || null,
    source: source || "other",
    status: status || "new",
    priority: priority || "medium",
    value: value ? value.toString() : "0",
    tags: Array.isArray(tags) ? tags : [],
    notes: notes || null,
    nextFollowupDate: nextFollowupDate ? new Date(nextFollowupDate) : null,
    assignedToId: assignedToId || null,
    assignedToName: assignedToName || null,
    createdById: createdById || null,
    createdByName: createdByName || null,
  }).returning();

  return res.status(201).json(formatLead(lead));
});

// ── Get single lead ─────────────────────────────────────────────────────────
router.get("/companies/:companyId/leads/:leadId", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const leadId = parseInt(req.params.leadId);

  const [lead] = await db.select().from(leadsTable)
    .where(and(eq(leadsTable.id, leadId), eq(leadsTable.companyId, companyId)));
  if (!lead) return res.status(404).json({ error: "Lead not found" });

  return res.json(formatLead(lead));
});

// ── Update lead ─────────────────────────────────────────────────────────────
router.patch("/companies/:companyId/leads/:leadId", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const leadId = parseInt(req.params.leadId);

  const {
    title, contactName, contactEmail, contactPhone, contactCompany,
    source, status, priority, value, tags, notes, nextFollowupDate,
    assignedToId, assignedToName, lastFollowupById, lastFollowupByName,
    qualBudget, qualRequirement, qualDecisionMaker, qualTimeline,
    lostReason, contactId, branchId,
  } = req.body;

  const updates: Record<string, any> = { updatedAt: new Date() };
  if (branchId !== undefined) updates.branchId = branchId || null;
  if (title !== undefined) updates.title = title.trim();
  if (contactName !== undefined) updates.contactName = contactName.trim();
  if (contactEmail !== undefined) updates.contactEmail = contactEmail;
  if (contactPhone !== undefined) updates.contactPhone = contactPhone;
  if (contactCompany !== undefined) updates.contactCompany = contactCompany;
  if (source !== undefined) updates.source = source;
  if (priority !== undefined) updates.priority = priority;
  if (value !== undefined) updates.value = value.toString();
  if (tags !== undefined) updates.tags = tags;
  if (notes !== undefined) updates.notes = notes;
  if (nextFollowupDate !== undefined) updates.nextFollowupDate = nextFollowupDate ? new Date(nextFollowupDate) : null;
  if (assignedToId !== undefined) updates.assignedToId = assignedToId;
  if (assignedToName !== undefined) updates.assignedToName = assignedToName;
  if (lastFollowupById !== undefined) updates.lastFollowupById = lastFollowupById;
  if (lastFollowupByName !== undefined) updates.lastFollowupByName = lastFollowupByName;
  if (qualBudget !== undefined) updates.qualBudget = qualBudget;
  if (qualRequirement !== undefined) updates.qualRequirement = qualRequirement;
  if (qualDecisionMaker !== undefined) updates.qualDecisionMaker = qualDecisionMaker;
  if (qualTimeline !== undefined) updates.qualTimeline = qualTimeline;
  if (lostReason !== undefined) updates.lostReason = lostReason;
  if (contactId !== undefined) updates.contactId = contactId;

  // Handle status transitions
  if (status !== undefined) {
    updates.status = status;
    if (status === "won") updates.wonAt = new Date();
    if (status === "lost") updates.lostAt = new Date();
  }

  const [updated] = await db.update(leadsTable).set(updates)
    .where(and(eq(leadsTable.id, leadId), eq(leadsTable.companyId, companyId))).returning();
  if (!updated) return res.status(404).json({ error: "Lead not found" });

  return res.json(formatLead(updated));
});

// ── Delete lead ─────────────────────────────────────────────────────────────
router.delete("/companies/:companyId/leads/:leadId", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const leadId = parseInt(req.params.leadId);
  await db.delete(leadsTable).where(and(eq(leadsTable.id, leadId), eq(leadsTable.companyId, companyId)));
  return res.json({ success: true, message: "Lead deleted" });
});

// ── Lead Activities ─────────────────────────────────────────────────────────
router.get("/companies/:companyId/leads/:leadId/activities", async (req, res) => {
  const leadId = parseInt(req.params.leadId);
  const activities = await db.select().from(leadActivitiesTable)
    .where(eq(leadActivitiesTable.leadId, leadId))
    .orderBy(desc(leadActivitiesTable.createdAt));
  return res.json(activities.map(formatActivity));
});

router.post("/companies/:companyId/leads/:leadId/activities", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const leadId = parseInt(req.params.leadId);
  const { type, title, description, performedById, performedByName, nextFollowupDate } = req.body;

  if (!title) return res.status(400).json({ error: "Title is required" });

  const [activity] = await db.insert(leadActivitiesTable).values({
    leadId,
    companyId,
    type: type || "note",
    title: title.trim(),
    description: description || null,
    performedById: performedById || null,
    performedByName: performedByName || null,
    nextFollowupDate: nextFollowupDate ? new Date(nextFollowupDate) : null,
  }).returning();

  // Update lastFollowup on the lead
  if (performedById) {
    await db.update(leadsTable).set({
      lastFollowupById: performedById,
      lastFollowupByName: performedByName || null,
      ...(nextFollowupDate ? { nextFollowupDate: new Date(nextFollowupDate) } : {}),
      updatedAt: new Date(),
    }).where(eq(leadsTable.id, leadId));
  }

  return res.status(201).json(formatActivity(activity));
});

// ── Quotations ──────────────────────────────────────────────────────────────
router.get("/companies/:companyId/leads/:leadId/quotations", async (req, res) => {
  const leadId = parseInt(req.params.leadId);
  const quotations = await db.select().from(quotationsTable)
    .where(eq(quotationsTable.leadId, leadId))
    .orderBy(desc(quotationsTable.createdAt));

  const result = await Promise.all(quotations.map(async q => {
    const items = await db.select().from(quotationItemsTable).where(eq(quotationItemsTable.quotationId, q.id));
    return formatQuotation(q, items);
  }));
  return res.json(result);
});

router.post("/companies/:companyId/leads/:leadId/quotations", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const leadId = parseInt(req.params.leadId);
  const { contactName, contactEmail, contactPhone, contactCompany, validityDate, notes, terms, items = [] } = req.body;

  if (!contactName) return res.status(400).json({ error: "Contact name required" });

  // Generate quotation number
  const count = await db.select().from(quotationsTable).where(eq(quotationsTable.companyId, companyId));
  const qNum = `QT-${new Date().getFullYear()}-${String(count.length + 1).padStart(4, "0")}`;

  // Calculate totals
  let subtotal = 0, totalDiscount = 0, totalTax = 0;
  const calcItems = (items || []).map((item: any) => {
    const qty = parseFloat(item.quantity) || 1;
    const rate = parseFloat(item.rate) || 0;
    const disc = parseFloat(item.discount) || 0;
    const gstRate = parseFloat(item.gstRate) || 18;
    const lineBase = qty * rate;
    const lineDiscount = (lineBase * disc) / 100;
    const lineAfterDiscount = lineBase - lineDiscount;
    const gstAmt = (lineAfterDiscount * gstRate) / 100;
    const amount = lineAfterDiscount + gstAmt;
    subtotal += lineBase;
    totalDiscount += lineDiscount;
    totalTax += gstAmt;
    return { ...item, quantity: qty, rate, discount: disc, gstRate, gstAmount: gstAmt, amount };
  });
  const total = subtotal - totalDiscount + totalTax;

  const [quotation] = await db.insert(quotationsTable).values({
    companyId, leadId,
    quotationNumber: qNum,
    status: "draft",
    version: 1,
    contactName,
    contactEmail: contactEmail || null,
    contactPhone: contactPhone || null,
    contactCompany: contactCompany || null,
    validityDate: validityDate ? new Date(validityDate) : null,
    notes: notes || null,
    terms: terms || null,
    subtotal: subtotal.toString(),
    totalDiscount: totalDiscount.toString(),
    totalTax: totalTax.toString(),
    total: total.toString(),
  }).returning();

  const insertedItems = await Promise.all(calcItems.map((item: any) =>
    db.insert(quotationItemsTable).values({
      quotationId: quotation.id,
      productName: item.productName || "Item",
      description: item.description || null,
      quantity: item.quantity.toString(),
      unit: item.unit || "pcs",
      rate: item.rate.toString(),
      discount: item.discount.toString(),
      gstRate: item.gstRate.toString(),
      gstAmount: item.gstAmount.toString(),
      amount: item.amount.toString(),
    }).returning().then(r => r[0])
  ));

  // Update lead status to quotation_sent if draft
  await db.update(leadsTable).set({ status: "quotation_sent", updatedAt: new Date() })
    .where(and(eq(leadsTable.id, leadId), eq(leadsTable.companyId, companyId)));

  return res.status(201).json(formatQuotation(quotation, insertedItems));
});

router.patch("/companies/:companyId/quotations/:quotationId", async (req, res) => {
  const quotationId = parseInt(req.params.quotationId);
  const { status } = req.body;
  const updates: Record<string, any> = { updatedAt: new Date() };
  if (status) updates.status = status;

  const [updated] = await db.update(quotationsTable).set(updates)
    .where(eq(quotationsTable.id, quotationId)).returning();
  if (!updated) return res.status(404).json({ error: "Quotation not found" });

  const items = await db.select().from(quotationItemsTable).where(eq(quotationItemsTable.quotationId, quotationId));
  return res.json(formatQuotation(updated, items));
});

// ── Convert lead to customer (contact) ─────────────────────────────────────
router.post("/companies/:companyId/leads/:leadId/convert", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const leadId = parseInt(req.params.leadId);
  const { gstin, address, city, state } = req.body;

  const [lead] = await db.select().from(leadsTable)
    .where(and(eq(leadsTable.id, leadId), eq(leadsTable.companyId, companyId)));
  if (!lead) return res.status(404).json({ error: "Lead not found" });

  // Import contacts table inline
  const { contactsTable } = await import("@workspace/db");

  const [contact] = await db.insert(contactsTable).values({
    companyId,
    type: "customer",
    name: lead.contactName,
    phone: lead.contactPhone || null,
    email: lead.contactEmail || null,
    address: address || null,
    city: city || null,
    state: state || null,
    gstin: gstin || null,
  }).returning();

  await db.update(leadsTable).set({
    status: "won",
    wonAt: new Date(),
    contactId: contact.id,
    updatedAt: new Date(),
  }).where(eq(leadsTable.id, leadId));

  return res.status(201).json({ success: true, contactId: contact.id, message: "Lead converted to customer" });
});

export default router;

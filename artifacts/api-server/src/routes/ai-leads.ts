import { Router, type IRouter } from "express";
import { db, leadsTable, leadActivitiesTable } from "@workspace/db";
import { eq, and, lte, gte, desc, lt, isNull, or, ne } from "drizzle-orm";
import { openai } from "@workspace/integrations-openai-ai-server";

const router: IRouter = Router();

// ── AI Score a single lead ─────────────────────────────────────────────────
router.post("/companies/:companyId/leads/:leadId/score", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const leadId = parseInt(req.params.leadId);

  const [lead] = await db.select().from(leadsTable)
    .where(and(eq(leadsTable.id, leadId), eq(leadsTable.companyId, companyId)));
  if (!lead) return res.status(404).json({ error: "Lead not found" });

  const activities = await db.select().from(leadActivitiesTable)
    .where(eq(leadActivitiesTable.leadId, leadId))
    .orderBy(desc(leadActivitiesTable.createdAt))
    .limit(10);

  const daysSinceCreated = Math.floor((Date.now() - new Date(lead.createdAt).getTime()) / 86400000);
  const lastActivity = activities[0];
  const daysSinceLastActivity = lastActivity
    ? Math.floor((Date.now() - new Date(lastActivity.createdAt).getTime()) / 86400000)
    : daysSinceCreated;

  const bant = [
    lead.qualBudget ? "Budget confirmed" : null,
    lead.qualRequirement ? "Requirement is clear" : null,
    lead.qualDecisionMaker ? "Decision-maker identified" : null,
    lead.qualTimeline ? "Timeline defined" : null,
  ].filter(Boolean);

  const leadContext = {
    title: lead.title,
    status: lead.status,
    priority: lead.priority,
    source: lead.source,
    dealValue: parseFloat(lead.value as string) || 0,
    daysSinceCreated,
    daysSinceLastActivity,
    totalActivities: activities.length,
    bantScore: `${bant.length}/4 — ${bant.join(", ") || "none confirmed"}`,
    activityTypes: activities.map(a => a.type).join(", ") || "none",
    notes: lead.notes || "",
  };

  const prompt = `You are an expert Indian B2B sales analyst specializing in SME lead conversion.

Analyze this lead and provide a conversion probability score:

Lead Details:
- Title: ${leadContext.title}
- Pipeline Status: ${leadContext.status}
- Priority: ${leadContext.priority}
- Source: ${leadContext.source}
- Deal Value: ₹${leadContext.dealValue.toLocaleString("en-IN")}
- Days in Pipeline: ${leadContext.daysSinceCreated} days
- Days Since Last Activity: ${leadContext.daysSinceLastActivity} days
- Total Touchpoints: ${leadContext.totalActivities} activities
- BANT Qualification: ${leadContext.bantScore}
- Interaction Types: ${leadContext.activityTypes}
- Notes: ${leadContext.notes || "none"}

Respond with a valid JSON object (no markdown, no code blocks) with this structure:
{
  "score": <integer 0-100, conversion probability>,
  "category": <"hot" | "warm" | "cold">,
  "signals": [<3-5 specific key signals as short strings>],
  "recommendation": <1 clear actionable next step, max 15 words>
}

Scoring guidance:
- 70-100 (hot): Strong engagement, BANT qualified, active, high deal value
- 40-69 (warm): Some engagement, partially qualified, needs nurturing  
- 0-39 (cold): Low engagement, unqualified, dormant, at risk of losing`;

  const response = await openai.chat.completions.create({
    model: "gpt-5.2",
    max_completion_tokens: 500,
    messages: [{ role: "user", content: prompt }],
  });

  const raw = response.choices[0]?.message?.content ?? "{}";

  let parsed: any = {};
  try {
    parsed = JSON.parse(raw.replace(/```json|```/g, "").trim());
  } catch {
    parsed = { score: 50, category: "warm", signals: ["Could not parse AI response"], recommendation: "Review lead manually" };
  }

  const score = Math.max(0, Math.min(100, parseInt(parsed.score) || 50));
  const category = ["hot", "warm", "cold"].includes(parsed.category) ? parsed.category : (score >= 70 ? "hot" : score >= 40 ? "warm" : "cold");
  const signals = Array.isArray(parsed.signals) ? parsed.signals.slice(0, 5) : [];
  const recommendation = typeof parsed.recommendation === "string" ? parsed.recommendation : "Follow up with customer";

  await db.update(leadsTable)
    .set({
      aiScore: score,
      aiScoreCategory: category,
      aiScoreReason: JSON.stringify({ signals, recommendation }),
      aiScoredAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(leadsTable.id, leadId));

  return res.json({ score, category, signals, recommendation, scoredAt: new Date().toISOString() });
});

// ── Batch score all leads ──────────────────────────────────────────────────
router.post("/companies/:companyId/leads/score-all", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const leads = await db.select().from(leadsTable)
    .where(and(eq(leadsTable.companyId, companyId), ne(leadsTable.status, "lost")));

  res.json({ message: `Scoring ${leads.length} leads...`, total: leads.length });
  
  // Background scoring (non-blocking)
  (async () => {
    for (const lead of leads) {
      try {
        const activities = await db.select().from(leadActivitiesTable)
          .where(eq(leadActivitiesTable.leadId, lead.id))
          .orderBy(desc(leadActivitiesTable.createdAt))
          .limit(10);

        const daysSinceCreated = Math.floor((Date.now() - new Date(lead.createdAt).getTime()) / 86400000);
        const lastActivity = activities[0];
        const daysSinceLastActivity = lastActivity
          ? Math.floor((Date.now() - new Date(lastActivity.createdAt).getTime()) / 86400000)
          : daysSinceCreated;
        const bant = [lead.qualBudget, lead.qualRequirement, lead.qualDecisionMaker, lead.qualTimeline].filter(Boolean).length;

        const prompt = `Score this lead (JSON only, no markdown):
Title: ${lead.title}, Status: ${lead.status}, Priority: ${lead.priority}, Source: ${lead.source}, Value: ₹${parseFloat(lead.value as string || "0").toLocaleString()}, Days in pipeline: ${daysSinceCreated}, Days since last activity: ${daysSinceLastActivity}, Activities: ${activities.length}, BANT: ${bant}/4
Return: {"score":<0-100>,"category":"hot"|"warm"|"cold","signals":[<3 short strings>],"recommendation":"<max 15 words>"}`;

        const r = await openai.chat.completions.create({
          model: "gpt-5.2",
          max_completion_tokens: 200,
          messages: [{ role: "user", content: prompt }],
        });
        const raw = r.choices[0]?.message?.content ?? "{}";
        let p: any = {};
        try { p = JSON.parse(raw.replace(/```json|```/g, "").trim()); } catch { p = { score: 50, category: "warm", signals: [], recommendation: "" }; }
        const score = Math.max(0, Math.min(100, parseInt(p.score) || 50));
        const category = ["hot","warm","cold"].includes(p.category) ? p.category : (score >= 70 ? "hot" : score >= 40 ? "warm" : "cold");
        await db.update(leadsTable).set({
          aiScore: score, aiScoreCategory: category,
          aiScoreReason: JSON.stringify({ signals: p.signals || [], recommendation: p.recommendation || "" }),
          aiScoredAt: new Date(), updatedAt: new Date(),
        }).where(eq(leadsTable.id, lead.id));
        await new Promise(r => setTimeout(r, 500));
      } catch (err) {
        console.error(`Scoring failed for lead ${lead.id}`, err);
      }
    }
  })();
});

// ── Follow-up Queue ───────────────────────────────────────────────────────
router.get("/companies/:companyId/leads/followup-queue", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const now = new Date();
  const threeDaysAgo = new Date(now.getTime() - 3 * 86400000);
  const sevenDaysAgo = new Date(now.getTime() - 7 * 86400000);

  // Leads with past due follow-up dates
  const overdueLeads = await db.select().from(leadsTable)
    .where(and(
      eq(leadsTable.companyId, companyId),
      lte(leadsTable.nextFollowupDate, now),
      ne(leadsTable.status, "won"),
      ne(leadsTable.status, "lost"),
    ))
    .orderBy(leadsTable.nextFollowupDate);

  // Leads due today
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const dueTodayLeads = await db.select().from(leadsTable)
    .where(and(
      eq(leadsTable.companyId, companyId),
      gte(leadsTable.nextFollowupDate, now),
      lte(leadsTable.nextFollowupDate, tomorrow),
      ne(leadsTable.status, "won"),
      ne(leadsTable.status, "lost"),
    ));

  // All active leads to check for dormant ones (no recent activity)
  const activeLeads = await db.select().from(leadsTable)
    .where(and(
      eq(leadsTable.companyId, companyId),
      ne(leadsTable.status, "won"),
      ne(leadsTable.status, "lost"),
    ));

  const dormantLeads: any[] = [];
  for (const lead of activeLeads) {
    const recentActivities = await db.select().from(leadActivitiesTable)
      .where(and(
        eq(leadActivitiesTable.leadId, lead.id),
        gte(leadActivitiesTable.createdAt, sevenDaysAgo)
      ))
      .limit(1);
    if (recentActivities.length === 0) {
      const daysSinceCreated = Math.floor((Date.now() - new Date(lead.createdAt).getTime()) / 86400000);
      if (daysSinceCreated >= 3) {
        dormantLeads.push({ ...lead, dormancyDays: daysSinceCreated });
      }
    }
  }

  const overdueIds = new Set(overdueLeads.map(l => l.id));
  const dueTodayIds = new Set(dueTodayLeads.map(l => l.id));
  const uniqueDormant = dormantLeads.filter(l => !overdueIds.has(l.id) && !dueTodayIds.has(l.id));

  return res.json({
    overdue: overdueLeads.map(l => ({ ...l, urgency: "overdue", value: parseFloat(l.value as string) || 0 })),
    dueToday: dueTodayLeads.map(l => ({ ...l, urgency: "due_today", value: parseFloat(l.value as string) || 0 })),
    dormant: uniqueDormant.slice(0, 10).map(l => ({ ...l, urgency: "dormant", value: parseFloat(l.value as string) || 0 })),
    summary: {
      overdueCount: overdueLeads.length,
      dueTodayCount: dueTodayLeads.length,
      dormantCount: uniqueDormant.length,
    }
  });
});

// ── Toggle auto follow-up ─────────────────────────────────────────────────
router.patch("/companies/:companyId/leads/:leadId/auto-followup", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const leadId = parseInt(req.params.leadId);
  const { enabled, intervalDays } = req.body;

  const [lead] = await db.update(leadsTable)
    .set({
      autoFollowupEnabled: enabled ?? true,
      autoFollowupIntervalDays: intervalDays ?? 3,
      updatedAt: new Date(),
    })
    .where(and(eq(leadsTable.id, leadId), eq(leadsTable.companyId, companyId)))
    .returning();

  if (!lead) return res.status(404).json({ error: "Lead not found" });
  return res.json({ autoFollowupEnabled: lead.autoFollowupEnabled, autoFollowupIntervalDays: lead.autoFollowupIntervalDays });
});

// ── Behavior analytics for a lead ────────────────────────────────────────
router.get("/companies/:companyId/leads/:leadId/behavior", async (req, res) => {
  const companyId = parseInt(req.params.companyId);
  const leadId = parseInt(req.params.leadId);

  const [lead] = await db.select().from(leadsTable)
    .where(and(eq(leadsTable.id, leadId), eq(leadsTable.companyId, companyId)));
  if (!lead) return res.status(404).json({ error: "Lead not found" });

  const activities = await db.select().from(leadActivitiesTable)
    .where(eq(leadActivitiesTable.leadId, leadId))
    .orderBy(desc(leadActivitiesTable.createdAt));

  const now = Date.now();
  const daysSinceCreated = Math.floor((now - new Date(lead.createdAt).getTime()) / 86400000);
  const lastActivity = activities[0];
  const daysSinceLastActivity = lastActivity
    ? Math.floor((now - new Date(lastActivity.createdAt).getTime()) / 86400000)
    : null;

  const counts: Record<string, number> = { call: 0, meeting: 0, email: 0, whatsapp: 0, note: 0 };
  const weeklyBuckets: Record<string, number> = {};
  for (const a of activities) {
    counts[a.type] = (counts[a.type] || 0) + 1;
    const weekAgo = Math.floor((now - new Date(a.createdAt).getTime()) / (7 * 86400000));
    const wk = weekAgo <= 4 ? `W-${weekAgo}` : "older";
    weeklyBuckets[wk] = (weeklyBuckets[wk] || 0) + 1;
  }

  const totalActivities = activities.length;
  const bantScore = [lead.qualBudget, lead.qualRequirement, lead.qualDecisionMaker, lead.qualTimeline].filter(Boolean).length;
  
  // Engagement score (0-100): factors in activity frequency, recency, BANT, status
  let engagementScore = 0;
  engagementScore += Math.min(40, totalActivities * 5);
  if (daysSinceLastActivity !== null) {
    if (daysSinceLastActivity <= 1) engagementScore += 25;
    else if (daysSinceLastActivity <= 3) engagementScore += 20;
    else if (daysSinceLastActivity <= 7) engagementScore += 12;
    else if (daysSinceLastActivity <= 14) engagementScore += 5;
  }
  engagementScore += bantScore * 6;
  const advancedStatuses = ["qualified", "quotation_sent", "negotiation"];
  if (advancedStatuses.includes(lead.status)) engagementScore += 10;
  engagementScore = Math.min(100, engagementScore);

  const responseRate = totalActivities > 0
    ? Math.round(((counts.meeting + (counts.email || 0)) / totalActivities) * 100)
    : 0;

  const interactionTrend = Object.entries(weeklyBuckets)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([week, count]) => ({ week, count }));

  return res.json({
    totalActivities,
    byType: counts,
    daysSinceCreated,
    daysSinceLastActivity,
    engagementScore,
    responseRate,
    bantScore,
    interactionTrend,
    lastActivityType: lastActivity?.type || null,
    lastActivityTitle: lastActivity?.title || null,
    lastActivityDate: lastActivity?.createdAt || null,
  });
});

export default router;

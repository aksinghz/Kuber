import { Router, type IRouter, type Request, type Response, type NextFunction } from "express";
import { db, apiMetricsTable, moduleSettingsTable, usersTable } from "@workspace/db";
import { eq, sql, gte, lte, and, desc } from "drizzle-orm";
import { invalidateModuleCache } from "../middlewares/api-metrics.js";

const router: IRouter = Router();

const ALL_MODULES = [
  "auth", "companies", "branches", "contacts", "leads", "ai-leads",
  "products", "inventory", "sales", "purchases", "expenses", "employees",
  "dashboard", "users", "leave", "hr", "ai-hr", "gst", "income",
  "bank-accounts", "chart-of-accounts", "money-transfers", "purchase-returns",
  "financial-reports", "api-monitor", "backups", "seed",
];

const NON_DISABLEABLE_MODULES = new Set(["auth", "api-monitor", "backups"]);

async function requireSuperAdmin(req: Request, res: Response, next: NextFunction) {
  const uid = req.cookies?.["kuber_uid"];
  if (!uid) return void res.status(401).json({ error: "Not authenticated" });
  try {
    const users = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.id, parseInt(uid as string)))
      .limit(1);
    if (!users.length || users[0].role !== "super_admin") {
      return void res.status(403).json({ error: "Super Admin only" });
    }
    res.locals["currentUser"] = users[0];
    next();
  } catch {
    void res.status(500).json({ error: "Server error" });
  }
}

async function ensureModuleSettingsExist() {
  for (const moduleKey of ALL_MODULES) {
    await db
      .insert(moduleSettingsTable)
      .values({ moduleKey, isEnabled: true })
      .onConflictDoNothing()
      .catch(() => {});
  }
}

async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const uid = req.cookies?.["kuber_uid"];
  if (!uid) return void res.status(401).json({ error: "Not authenticated" });
  try {
    const users = await db
      .select({ id: usersTable.id })
      .from(usersTable)
      .where(eq(usersTable.id, parseInt(uid as string)))
      .limit(1);
    if (!users.length) {
      return void res.status(401).json({ error: "Not authenticated" });
    }
    next();
  } catch {
    void res.status(500).json({ error: "Server error" });
  }
}

router.get("/api-monitor/module-status", requireAuth, async (req, res) => {
  try {
    const settings = await db.select().from(moduleSettingsTable);
    const statusMap: Record<string, boolean> = {};
    for (const s of settings) {
      statusMap[s.moduleKey] = s.isEnabled;
    }
    return res.json(statusMap);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal server error";
    return res.status(500).json({ error: message });
  }
});

router.get("/api-monitor/stats", requireSuperAdmin, async (req, res) => {
  try {
    await ensureModuleSettingsExist();

    const { from, to } = req.query as Record<string, string>;

    const conditions: any[] = [];
    if (from) conditions.push(gte(apiMetricsTable.recordedAt, new Date(from)));
    if (to) conditions.push(lte(apiMetricsTable.recordedAt, new Date(to)));

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const rawStats = await db
      .select({
        moduleKey: apiMetricsTable.moduleKey,
        totalRequests: sql<number>`count(*)::int`,
        avgResponseTimeMs: sql<number>`avg(${apiMetricsTable.responseTimeMs})::real`,
        errorCount: sql<number>`count(*) filter (where ${apiMetricsTable.statusCode} >= 400)::int`,
        lastCalledAt: sql<string>`max(${apiMetricsTable.recordedAt})`,
      })
      .from(apiMetricsTable)
      .where(whereClause)
      .groupBy(apiMetricsTable.moduleKey);

    const settings = await db.select().from(moduleSettingsTable);
    const settingsMap = new Map(settings.map((s) => [s.moduleKey, s]));

    const statsMap = new Map(rawStats.map((s) => [s.moduleKey, s]));

    const result = ALL_MODULES.map((moduleKey) => {
      const stat = statsMap.get(moduleKey);
      const setting = settingsMap.get(moduleKey);
      const totalRequests = stat?.totalRequests ?? 0;
      const errorCount = stat?.errorCount ?? 0;
      return {
        moduleKey,
        isEnabled: setting?.isEnabled ?? true,
        canDisable: !NON_DISABLEABLE_MODULES.has(moduleKey),
        totalRequests,
        avgResponseTimeMs: stat?.avgResponseTimeMs
          ? Math.round(stat.avgResponseTimeMs * 100) / 100
          : null,
        errorRate: totalRequests > 0 ? Math.round((errorCount / totalRequests) * 10000) / 100 : 0,
        lastCalledAt: stat?.lastCalledAt ?? null,
      };
    });

    return res.json(result);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal server error";
    return res.status(500).json({ error: message });
  }
});

router.patch("/api-monitor/modules/:moduleKey", requireSuperAdmin, async (req, res) => {
  const moduleKey: string = String(req.params.moduleKey);
  const { isEnabled } = req.body as { isEnabled: unknown };

  if (typeof isEnabled !== "boolean") {
    return res.status(400).json({ error: "isEnabled must be a boolean" });
  }

  if (!ALL_MODULES.includes(moduleKey)) {
    return res.status(404).json({ error: "Module not found" });
  }

  if (NON_DISABLEABLE_MODULES.has(moduleKey) && !isEnabled) {
    return res.status(400).json({ error: `Module '${moduleKey}' cannot be disabled as it is a system module required for operation.` });
  }

  try {
    const existing = await db
      .select()
      .from(moduleSettingsTable)
      .where(eq(moduleSettingsTable.moduleKey, moduleKey))
      .limit(1);

    let updated;
    if (existing.length === 0) {
      [updated] = await db
        .insert(moduleSettingsTable)
        .values({ moduleKey, isEnabled })
        .returning();
    } else {
      [updated] = await db
        .update(moduleSettingsTable)
        .set({ isEnabled, updatedAt: new Date() })
        .where(eq(moduleSettingsTable.moduleKey, moduleKey))
        .returning();
    }

    invalidateModuleCache();

    return res.json({ moduleKey: updated.moduleKey, isEnabled: updated.isEnabled, updatedAt: updated.updatedAt });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal server error";
    return res.status(500).json({ error: message });
  }
});

router.get("/api-monitor/export", requireSuperAdmin, async (req, res) => {
  try {
    const { from, to } = req.query as Record<string, string>;

    const conditions: any[] = [];
    if (from) conditions.push(gte(apiMetricsTable.recordedAt, new Date(from)));
    if (to) conditions.push(lte(apiMetricsTable.recordedAt, new Date(to)));

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const rawStats = await db
      .select({
        moduleKey: apiMetricsTable.moduleKey,
        totalRequests: sql<number>`count(*)::int`,
        avgResponseTimeMs: sql<number>`avg(${apiMetricsTable.responseTimeMs})::real`,
        errorCount: sql<number>`count(*) filter (where ${apiMetricsTable.statusCode} >= 400)::int`,
        lastCalledAt: sql<string>`max(${apiMetricsTable.recordedAt})`,
      })
      .from(apiMetricsTable)
      .where(whereClause)
      .groupBy(apiMetricsTable.moduleKey);

    const settings = await db.select().from(moduleSettingsTable);
    const settingsMap = new Map(settings.map((s) => [s.moduleKey, s]));
    const statsMap = new Map(rawStats.map((s) => [s.moduleKey, s]));

    const rows = ALL_MODULES.map((moduleKey) => {
      const stat = statsMap.get(moduleKey);
      const setting = settingsMap.get(moduleKey);
      const totalRequests = stat?.totalRequests ?? 0;
      const errorCount = stat?.errorCount ?? 0;
      const errorRate = totalRequests > 0 ? ((errorCount / totalRequests) * 100).toFixed(2) + "%" : "0%";
      return [
        moduleKey,
        (setting?.isEnabled ?? true) ? "Enabled" : "Disabled",
        totalRequests,
        stat?.avgResponseTimeMs ? Math.round(stat.avgResponseTimeMs) + "ms" : "N/A",
        errorRate,
        stat?.lastCalledAt ?? "Never",
      ].join(",");
    });

    const csv = ["Module,Status,Total Requests,Avg Response Time,Error Rate,Last Called", ...rows].join("\n");

    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", `attachment; filename="api-stats-${new Date().toISOString().slice(0, 10)}.csv"`);
    return res.send(csv);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal server error";
    return res.status(500).json({ error: message });
  }
});

export default router;

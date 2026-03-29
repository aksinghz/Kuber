import { Router, type IRouter } from "express";
import { db, activityLogsTable, usersTable } from "@workspace/db";
import { eq, and, gte, lte, desc, sql } from "drizzle-orm";

const router: IRouter = Router();

function requireSuperAdmin(req: any, res: any, next: any) {
  const uid = req.cookies?.["kuber_uid"];
  if (!uid) return res.status(401).json({ error: "Not authenticated" });
  db.select().from(usersTable).where(eq(usersTable.id, parseInt(uid))).limit(1)
    .then(users => {
      if (!users.length || users[0].role !== "super_admin") {
        return res.status(403).json({ error: "Only Super Admin can view activity logs" });
      }
      (req as any).currentUser = users[0];
      next();
    })
    .catch(() => res.status(500).json({ error: "Server error" }));
}

router.get("/activity-logs", requireSuperAdmin, async (req, res) => {
  const { userId, module, action, dateFrom, dateTo, page, limit } = req.query as Record<string, string | undefined>;

  const pageNum = Math.max(1, isNaN(parseInt(page ?? "")) ? 1 : parseInt(page!));
  const limitNum = Math.min(100, Math.max(1, isNaN(parseInt(limit ?? "")) ? 50 : parseInt(limit!)));
  const offset = (pageNum - 1) * limitNum;

  const conditions: any[] = [];
  if (userId && !isNaN(parseInt(userId))) conditions.push(eq(activityLogsTable.userId, parseInt(userId)));
  if (module) conditions.push(eq(activityLogsTable.module, module));
  if (action) conditions.push(eq(activityLogsTable.action, action));
  if (dateFrom) {
    const fromDate = new Date(dateFrom);
    if (!isNaN(fromDate.getTime())) conditions.push(gte(activityLogsTable.createdAt, fromDate));
  }
  if (dateTo) {
    const toDate = new Date(dateTo);
    if (!isNaN(toDate.getTime())) {
      toDate.setHours(23, 59, 59, 999);
      conditions.push(lte(activityLogsTable.createdAt, toDate));
    }
  }

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const [logs, countResult] = await Promise.all([
    db.select({
      id: activityLogsTable.id,
      userId: activityLogsTable.userId,
      action: activityLogsTable.action,
      module: activityLogsTable.module,
      entityType: activityLogsTable.entityType,
      entityId: activityLogsTable.entityId,
      ipAddress: activityLogsTable.ipAddress,
      userAgent: activityLogsTable.userAgent,
      metadata: activityLogsTable.metadata,
      createdAt: activityLogsTable.createdAt,
      userName: usersTable.name,
      userEmail: usersTable.email,
    })
      .from(activityLogsTable)
      .leftJoin(usersTable, eq(activityLogsTable.userId, usersTable.id))
      .where(where)
      .orderBy(desc(activityLogsTable.createdAt))
      .limit(limitNum)
      .offset(offset),
    db.select({ count: sql<number>`cast(count(*) as int)` })
      .from(activityLogsTable)
      .where(where),
  ]);

  const total = countResult[0]?.count ?? 0;

  return res.json({
    data: logs,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    },
  });
});

export default router;

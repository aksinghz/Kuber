import { Router, type IRouter, type Request, type Response, type NextFunction } from "express";
import { db, backupLogsTable, usersTable } from "@workspace/db";
import { eq, desc, sql } from "drizzle-orm";
import fs from "fs";
import path from "path";
import { runBackup, restoreBackup } from "../lib/backup.js";

const router: IRouter = Router();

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
    next();
  } catch {
    void res.status(500).json({ error: "Server error" });
  }
}

router.post("/backups/now", requireSuperAdmin, async (req, res) => {
  try {
    const result = await runBackup("manual");
    if (result.success) {
      return res.json({ success: true, id: result.id, message: result.message });
    } else {
      return res.status(500).json({ success: false, id: result.id, message: result.message });
    }
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Internal server error";
    return res.status(500).json({ error: msg });
  }
});

router.get("/backups", requireSuperAdmin, async (req, res) => {
  try {
    const page = Math.max(1, parseInt((req.query.page as string) ?? "1"));
    const limit = Math.min(100, Math.max(1, parseInt((req.query.limit as string) ?? "20")));
    const offset = (page - 1) * limit;

    const [logs, countResult] = await Promise.all([
      db
        .select()
        .from(backupLogsTable)
        .orderBy(desc(backupLogsTable.createdAt))
        .limit(limit)
        .offset(offset),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(backupLogsTable),
    ]);

    return res.json({
      data: logs,
      pagination: {
        page,
        limit,
        total: countResult[0]?.count ?? 0,
        totalPages: Math.ceil((countResult[0]?.count ?? 0) / limit),
      },
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Internal server error";
    return res.status(500).json({ error: msg });
  }
});

router.get("/backups/:id/download", requireSuperAdmin, async (req, res): Promise<void> => {
  const backupId = parseInt(req.params.id as string);
  if (isNaN(backupId)) {
    res.status(400).json({ error: "Invalid backup ID" });
    return;
  }

  try {
    const [log] = await db
      .select()
      .from(backupLogsTable)
      .where(eq(backupLogsTable.id, backupId))
      .limit(1);

    if (!log) { res.status(404).json({ error: "Backup not found" }); return; }
    if (log.status !== "success" || !log.filePath) {
      res.status(400).json({ error: "Backup file is not available" });
      return;
    }
    if (!fs.existsSync(log.filePath)) {
      res.status(404).json({ error: "Backup file not found on disk" });
      return;
    }

    const fileName = path.basename(log.filePath);
    res.setHeader("Content-Disposition", `attachment; filename="${fileName}"`);
    res.setHeader("Content-Type", "application/gzip");
    if (log.fileSize) {
      res.setHeader("Content-Length", log.fileSize.toString());
    }

    const stream = fs.createReadStream(log.filePath);
    await new Promise<void>((resolve, reject) => {
      stream.on("end", resolve);
      stream.on("error", reject);
      stream.pipe(res);
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Internal server error";
    if (!res.headersSent) {
      res.status(500).json({ error: msg });
    }
  }
});

router.post("/backups/:id/restore", requireSuperAdmin, async (req, res) => {
  const backupId = parseInt(req.params.id as string);
  if (isNaN(backupId)) {
    return res.status(400).json({ error: "Invalid backup ID" });
  }

  try {
    const result = await restoreBackup(backupId);
    if (result.success) {
      return res.json({ success: true, message: result.message });
    } else {
      return res.status(400).json({ success: false, message: result.message });
    }
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Internal server error";
    return res.status(500).json({ error: msg });
  }
});

export default router;

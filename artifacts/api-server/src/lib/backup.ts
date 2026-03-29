import { execFile } from "child_process";
import fs from "fs";
import path from "path";
import zlib from "zlib";
import { db, backupLogsTable, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import nodemailer, { type SendMailOptions } from "nodemailer";

const BACKUPS_DIR = process.env.BACKUPS_DIR || "/home/runner/workspace/backups";

if (!fs.existsSync(BACKUPS_DIR)) {
  fs.mkdirSync(BACKUPS_DIR, { recursive: true });
}

function parseDatabaseUrl(url: string) {
  const parsed = new URL(url);
  return {
    host: parsed.hostname,
    port: parsed.port || "5432",
    database: parsed.pathname.replace(/^\//, ""),
    user: parsed.username,
    password: parsed.password,
  };
}

async function getSuperAdminEmail(): Promise<string | null> {
  try {
    const admins = await db
      .select({ email: usersTable.email })
      .from(usersTable)
      .where(eq(usersTable.role, "super_admin"))
      .limit(1);
    return admins[0]?.email ?? null;
  } catch {
    return null;
  }
}

function createTransporter() {
  const host = process.env.SMTP_HOST;
  const port = parseInt(process.env.SMTP_PORT ?? "587");
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) {
    return null;
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
}

function buildAppUrl(): string {
  if (process.env.APP_URL) {
    return process.env.APP_URL.replace(/\/+$/, "");
  }
  const replitDomain = process.env.REPLIT_DEV_DOMAIN;
  if (replitDomain) {
    return `https://${replitDomain}`;
  }
  return "http://localhost";
}

async function sendBackupEmail(filePath: string, fileSize: number, backupId: number) {
  const transporter = createTransporter();
  if (!transporter) return;

  const toEmail = await getSuperAdminEmail();
  if (!toEmail) return;

  const fileName = path.basename(filePath);
  const sizeMB = (fileSize / 1024 / 1024).toFixed(2);
  const MAX_ATTACHMENT_SIZE = 20 * 1024 * 1024;

  const downloadUrl = `${buildAppUrl()}/api/backups/${backupId}/download`;

  const textBody = fileSize > MAX_ATTACHMENT_SIZE
    ? `A new database backup has been created.\n\nFile: ${fileName}\nSize: ${sizeMB} MB\nCreated: ${new Date().toISOString()}\n\nThe backup file is too large to attach directly.\nDownload it from the admin panel: ${downloadUrl}`
    : `A new database backup has been created.\n\nFile: ${fileName}\nSize: ${sizeMB} MB\nCreated: ${new Date().toISOString()}\n\nThe backup is attached to this email.`;

  const mailOptions: SendMailOptions = {
    from: process.env.SMTP_USER,
    to: toEmail,
    subject: `[KUBER] Database Backup - ${new Date().toISOString().slice(0, 10)}`,
    text: textBody,
    attachments: fileSize <= MAX_ATTACHMENT_SIZE
      ? [{ filename: fileName, path: filePath }]
      : [],
  };

  await transporter.sendMail(mailOptions);
}

function runPgDump(args: string[], env: NodeJS.ProcessEnv, outputPath: string): Promise<void> {
  return new Promise((resolve, reject) => {
    let pgDumpError: Error | null = null;
    let pgDumpDone = false;
    let streamDone = false;

    const pgDump = execFile("pg_dump", args, { env, maxBuffer: 500 * 1024 * 1024 });

    pgDump.on("error", (err) => {
      if (!pgDumpError) {
        pgDumpError = err;
        reject(err);
      }
    });

    pgDump.on("close", (code) => {
      if (code !== 0 && !pgDumpError) {
        pgDumpError = new Error(`pg_dump exited with code ${code}`);
        reject(pgDumpError);
        return;
      }
      pgDumpDone = true;
      if (streamDone && !pgDumpError) resolve();
    });

    const gzip = zlib.createGzip();
    const output = fs.createWriteStream(outputPath);

    output.on("error", (err) => {
      if (!pgDumpError) {
        pgDumpError = err;
        reject(err);
      }
    });

    output.on("finish", () => {
      streamDone = true;
      if (pgDumpDone && !pgDumpError) resolve();
    });

    gzip.on("error", (err) => {
      if (!pgDumpError) {
        pgDumpError = err;
        reject(err);
      }
    });

    pgDump.stdout?.pipe(gzip).pipe(output);
  });
}

export async function runBackup(triggeredBy: "auto" | "manual" = "auto"): Promise<{ id: number; success: boolean; message: string }> {
  const [log] = await db
    .insert(backupLogsTable)
    .values({ triggeredBy, status: "in_progress" })
    .returning();

  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) {
    await db
      .update(backupLogsTable)
      .set({ status: "failed", errorMessage: "DATABASE_URL not configured" })
      .where(eq(backupLogsTable.id, log.id));
    return { id: log.id, success: false, message: "DATABASE_URL not configured" };
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const fileName = `backup-${timestamp}.sql.gz`;
  const filePath = path.join(BACKUPS_DIR, fileName);

  try {
    const dbInfo = parseDatabaseUrl(dbUrl);
    const env = { ...process.env, PGPASSWORD: dbInfo.password };

    await runPgDump(
      [
        "-h", dbInfo.host,
        "-p", dbInfo.port,
        "-U", dbInfo.user,
        "-d", dbInfo.database,
        "-F", "p",
        "--clean",
        "--if-exists",
      ],
      env,
      filePath,
    );

    const stats = fs.statSync(filePath);
    const fileSize = stats.size;

    await db
      .update(backupLogsTable)
      .set({ status: "success", filePath, fileSize })
      .where(eq(backupLogsTable.id, log.id));

    sendBackupEmail(filePath, fileSize, log.id).catch(() => {});

    return { id: log.id, success: true, message: `Backup created: ${fileName} (${(fileSize / 1024).toFixed(1)} KB)` };
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : "Unknown error";
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    await db
      .update(backupLogsTable)
      .set({ status: "failed", errorMessage: errMsg })
      .where(eq(backupLogsTable.id, log.id));
    return { id: log.id, success: false, message: errMsg };
  }
}

export async function restoreBackup(backupId: number): Promise<{ success: boolean; message: string }> {
  const [log] = await db
    .select()
    .from(backupLogsTable)
    .where(eq(backupLogsTable.id, backupId))
    .limit(1);

  if (!log) return { success: false, message: "Backup not found" };
  if (log.status !== "success" || !log.filePath) {
    return { success: false, message: "Backup is not in a restorable state" };
  }
  if (!fs.existsSync(log.filePath)) {
    return { success: false, message: "Backup file not found on disk" };
  }

  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) return { success: false, message: "DATABASE_URL not configured" };

  const dbInfo = parseDatabaseUrl(dbUrl);
  const env = { ...process.env, PGPASSWORD: dbInfo.password };

  return new Promise((resolve) => {
    const gunzip = zlib.createGunzip();
    const input = fs.createReadStream(log.filePath!);

    const psql = execFile(
      "psql",
      [
        "-h", dbInfo.host,
        "-p", dbInfo.port,
        "-U", dbInfo.user,
        "-d", dbInfo.database,
        "-v", "ON_ERROR_STOP=1",
      ],
      { env, maxBuffer: 500 * 1024 * 1024 },
      (err, _stdout, stderr) => {
        if (err) {
          resolve({ success: false, message: stderr?.trim() || err.message || "Restore failed" });
        } else {
          resolve({ success: true, message: "Database restored successfully" });
        }
      },
    );

    gunzip.on("error", (err) => {
      resolve({ success: false, message: `Decompression error: ${err.message}` });
    });

    input.on("error", (err) => {
      resolve({ success: false, message: `File read error: ${err.message}` });
    });

    input.pipe(gunzip).pipe(psql.stdin!);
  });
}

export function startBackupScheduler() {
  import("node-cron").then(({ default: cron }) => {
    cron.schedule("0 */3 * * *", () => {
      runBackup("auto").catch(() => {});
    });
  }).catch(() => {});
}

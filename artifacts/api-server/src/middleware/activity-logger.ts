import { Request, Response, NextFunction } from "express";
import { db, activityLogsTable } from "@workspace/db";

/**
 * Segments to skip when searching for the resource module name.
 * These are structural URL parts, not resource identifiers.
 */
const SKIP_SEGMENTS = new Set([
  "api", "companies", "auth", "healthz", "seed", "v1", "v2",
]);

/**
 * Known resource segments that map directly to named modules.
 * Used to prefer well-known names first.
 */
const KNOWN_MODULE_SEGMENTS = new Set([
  "leads", "contacts", "products", "inventory", "sales", "purchases",
  "expenses", "employees", "branches", "warehouses", "users", "gst",
  "leave", "payroll", "attendance", "bank-accounts", "income",
  "chart-of-accounts", "money-transfers", "purchase-returns", "hr",
  "leave-types", "leave-definitions", "leave-approvals", "holiday-calendar",
  "salary-components", "apply-leave", "leave-policy", "staff-workload",
  "ai-leads", "ai-hr", "financial-reports", "dashboard",
]);

/**
 * Parses the URL to find the resource module segment.
 * Strategy:
 *  1. After skipping SKIP_SEGMENTS and numeric segments, prefer known module names.
 *  2. Fall back to the first non-skip, non-numeric segment (catches unknown resources).
 * This ensures /companies/:id/leave-types → "leave-types" and /companies/:id/anything → "anything".
 */
function extractModule(url: string): string | undefined {
  const pathPart = url.split("?")[0];
  const parts = pathPart.split("/").filter(Boolean);
  let firstCandidate: string | undefined;
  for (const part of parts) {
    if (SKIP_SEGMENTS.has(part) || !isNaN(Number(part))) continue;
    if (KNOWN_MODULE_SEGMENTS.has(part)) return part;
    if (!firstCandidate) firstCandidate = part;
  }
  // Fall back to any non-skip, non-numeric segment to avoid returning null
  return firstCandidate;
}

/**
 * Extracts entity ID only for non-create operations (PUT/PATCH/DELETE).
 * For POST (create), returns undefined since the entity doesn't exist yet in the URL.
 */
function extractEntityId(method: string, url: string): string | undefined {
  if (method === "POST") return undefined;
  const pathPart = url.split("?")[0];
  const parts = pathPart.split("/").filter(Boolean);
  // The last numeric segment is the entity ID
  for (let i = parts.length - 1; i >= 0; i--) {
    if (!isNaN(Number(parts[i]))) {
      return parts[i];
    }
  }
  return undefined;
}

function methodToAction(method: string): string {
  switch (method.toUpperCase()) {
    case "POST": return "create";
    case "PUT":
    case "PATCH": return "update";
    case "DELETE": return "delete";
    default: return method.toLowerCase();
  }
}

export function activityLoggerMiddleware(req: Request, res: Response, next: NextFunction) {
  const method = req.method.toUpperCase();
  if (!["POST", "PUT", "PATCH", "DELETE"].includes(method)) return next();

  const url = req.originalUrl || req.url;
  if (url.includes("/auth/") || url.includes("/healthz") || url.includes("/seed")) return next();

  const originalEnd = res.end.bind(res);

  function patchedEnd(this: Response, chunk: unknown, encoding?: BufferEncoding | (() => void), cb?: () => void): Response {
    // Restore original end to prevent double-patching
    res.end = originalEnd;

    const status = res.statusCode;
    if (status >= 200 && status < 300) {
      const uid = req.cookies?.["kuber_uid"];
      const userId = uid ? parseInt(uid, 10) : null;
      const module = extractModule(url);
      const entityId = extractEntityId(method, url);
      const action = methodToAction(method);
      const ipAddress =
        (req.headers["x-forwarded-for"] as string | undefined)?.split(",")[0]?.trim() ||
        req.socket?.remoteAddress ||
        null;
      const userAgent = (req.headers["user-agent"] as string | undefined) || null;

      db.insert(activityLogsTable).values({
        userId: userId && !isNaN(userId) ? userId : null,
        action,
        module: module ?? null,
        entityType: module ?? null,
        entityId: entityId ?? null,
        ipAddress,
        userAgent,
        metadata: { method, path: url.split("?")[0] },
      }).catch(() => {
        // DB errors must not interrupt the response flow
      });
    }

    if (typeof encoding === "function") {
      return originalEnd(chunk, encoding);
    }
    return originalEnd(chunk, encoding as BufferEncoding, cb);
  }

  res.end = patchedEnd as typeof res.end;

  next();
}

export async function logActivity(opts: {
  userId: number | null;
  action: string;
  module?: string;
  entityType?: string;
  entityId?: string;
  ipAddress?: string | null;
  userAgent?: string | null;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  await db.insert(activityLogsTable).values({
    userId: opts.userId,
    action: opts.action,
    module: opts.module ?? null,
    entityType: opts.entityType ?? null,
    entityId: opts.entityId ?? null,
    ipAddress: opts.ipAddress ?? null,
    userAgent: opts.userAgent ?? null,
    metadata: opts.metadata ?? null,
  });
}

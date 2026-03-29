import { type Request, type Response, type NextFunction } from "express";
import { db, apiMetricsTable, moduleSettingsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const COMPANY_SCOPED_SEGMENT_TO_MODULE: Record<string, string> = {
  branches: "branches",
  contacts: "contacts",
  leads: "leads",
  products: "products",
  "product-categories": "products",
  "product-models": "products",
  "product-serials": "products",
  brands: "products",
  inventory: "inventory",
  "stock-alerts": "inventory",
  "stock-movements": "inventory",
  sales: "sales",
  quotations: "sales",
  purchases: "purchases",
  "purchase-returns": "purchase-returns",
  expenses: "expenses",
  employees: "employees",
  attendance: "hr",
  leave: "leave",
  holidays: "hr",
  payroll: "hr",
  "salary-components": "hr",
  workload: "hr",
  "carry-forward": "leave",
  hr: "hr",
  gst: "gst",
  income: "income",
  "bank-accounts": "bank-accounts",
  "chart-of-accounts": "chart-of-accounts",
  "money-transfers": "money-transfers",
  reports: "financial-reports",
  dashboard: "dashboard",
  users: "users",
  warehouses: "inventory",
  "seed-demo-data": "seed",
  switch: "companies",
};

const TOP_LEVEL_PREFIX_TO_MODULE: Array<[string, string]> = [
  ["/auth", "auth"],
  ["/api-monitor", "api-monitor"],
  ["/backups", "backups"],
  ["/health", "health"],
  ["/seed", "seed"],
  ["/ai-leads", "ai-leads"],
  ["/ai-hr", "ai-hr"],
  ["/ai/", "ai-hr"],
];

let disabledModulesCache: Set<string> = new Set();
let cacheLastRefreshed = 0;
const CACHE_TTL_MS = 30_000;

async function getDisabledModules(): Promise<Set<string>> {
  const now = Date.now();
  if (now - cacheLastRefreshed < CACHE_TTL_MS) {
    return disabledModulesCache;
  }
  try {
    const settings = await db
      .select()
      .from(moduleSettingsTable)
      .where(eq(moduleSettingsTable.isEnabled, false));
    disabledModulesCache = new Set(settings.map((s) => s.moduleKey));
    cacheLastRefreshed = now;
  } catch {
  }
  return disabledModulesCache;
}

export function invalidateModuleCache() {
  cacheLastRefreshed = 0;
}

function getModuleKey(reqPath: string): string {
  for (const [prefix, moduleKey] of TOP_LEVEL_PREFIX_TO_MODULE) {
    if (reqPath === prefix || reqPath.startsWith(prefix + "/") || reqPath.startsWith(prefix + "?")) {
      return moduleKey;
    }
  }

  if (reqPath.startsWith("/companies/")) {
    const withoutCompanies = reqPath.slice("/companies/".length);
    const slashIdx = withoutCompanies.indexOf("/");

    if (slashIdx === -1) {
      return "companies";
    }

    const afterCompanyId = withoutCompanies.slice(slashIdx + 1);
    const nextSlash = afterCompanyId.indexOf("/");
    const segment = nextSlash === -1 ? afterCompanyId : afterCompanyId.slice(0, nextSlash);
    const cleanSegment = segment.split("?")[0];

    const mapped = COMPANY_SCOPED_SEGMENT_TO_MODULE[cleanSegment];
    if (mapped) return mapped;

    return "companies";
  }

  return "unknown";
}

const NON_DISABLEABLE = new Set(["auth", "api-monitor", "backups", "health"]);

export function apiMetricsMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const start = Date.now();
  const reqPath = req.path;
  const moduleKey = getModuleKey(reqPath);

  void getDisabledModules().then((disabled) => {
    if (disabled.has(moduleKey) && !NON_DISABLEABLE.has(moduleKey)) {
      res.status(503).json({
        error: `Module '${moduleKey}' is currently disabled by the administrator.`,
      });
      return;
    }

    const originalEnd: (...args: unknown[]) => void = res.end.bind(res);
    res.end = function patchedEnd(...args: unknown[]) {
      const responseTimeMs = Date.now() - start;
      originalEnd(...args);
      db.insert(apiMetricsTable)
        .values({
          moduleKey,
          method: req.method,
          path: reqPath.split("?")[0],
          statusCode: res.statusCode,
          responseTimeMs,
        })
        .catch(() => {});
    } as typeof res.end;

    next();
  });
}

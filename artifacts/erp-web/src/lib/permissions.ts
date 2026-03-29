export const ROLE_LABELS: Record<string, string> = {
  super_admin: "Super Admin",
  admin: "Admin",
  project_manager: "Project Manager",
  account_manager: "Account Manager",
  contact_manager: "Contact Manager",
  product_manager: "Product Manager",
  inventory_manager: "Inventory Manager",
  purchase_manager: "Purchase Manager",
  ca: "CA / Accountant",
  hr_manager: "HR Manager",
};

export const ROLE_COLORS: Record<string, string> = {
  super_admin: "bg-purple-100 text-purple-800",
  admin: "bg-blue-100 text-blue-800",
  project_manager: "bg-cyan-100 text-cyan-800",
  account_manager: "bg-green-100 text-green-800",
  contact_manager: "bg-teal-100 text-teal-800",
  product_manager: "bg-orange-100 text-orange-800",
  inventory_manager: "bg-amber-100 text-amber-800",
  purchase_manager: "bg-rose-100 text-rose-800",
  ca: "bg-indigo-100 text-indigo-800",
  hr_manager: "bg-pink-100 text-pink-800",
};

/** Module keys that correspond to sidebar routes */
export type Module =
  | "dashboard"
  | "leads"
  | "contacts"
  | "products"
  | "inventory"
  | "sales"
  | "purchases"
  | "expenses"
  | "employees"
  | "gst"
  | "company-setup"
  | "users"
  | "branches"
  | "warehouses"
  | "project-management"
  | "api-monitor"
  | "db-backup"
  | "income"
  | "bank-accounts"
  | "chart-of-accounts"
  | "money-transfers"
  | "purchase-returns"
  | "financial-reports"
  | "leave"
  | "hr";

export const MODULE_LABELS: Record<Module, string> = {
  dashboard: "Dashboard",
  leads: "Lead Management",
  contacts: "Contacts / CRM",
  products: "Products",
  inventory: "Inventory",
  sales: "Sales / Invoices",
  purchases: "Purchases",
  expenses: "Expenses",
  employees: "Employees / HR",
  gst: "GST Compliance",
  "company-setup": "Company Setup",
  users: "User Management",
  branches: "Branch Management",
  warehouses: "Warehouse Management",
  "project-management": "Project Management",
  "api-monitor": "API Monitor",
  "db-backup": "Database Backup",
  income: "Income",
  "bank-accounts": "Bank Accounts",
  "chart-of-accounts": "Chart of Accounts",
  "money-transfers": "Money Transfers",
  "purchase-returns": "Purchase Returns",
  "financial-reports": "Financial Reports",
  leave: "Leave Management",
  hr: "HR Operations",
};

export const ALL_MODULES: Module[] = [
  "dashboard",
  "leads",
  "contacts",
  "products",
  "inventory",
  "sales",
  "purchases",
  "expenses",
  "employees",
  "gst",
  "branches",
  "warehouses",
  "company-setup",
  "users",
  "project-management",
  "income",
  "bank-accounts",
  "chart-of-accounts",
  "money-transfers",
  "purchase-returns",
  "financial-reports",
  "leave",
  "hr",
  "api-monitor",
  "db-backup",
];

/** Which modules each role can access by default */
const ROLE_MODULES: Record<string, Module[]> = {
  super_admin: ["dashboard", "leads", "contacts", "products", "inventory", "sales", "purchases", "expenses", "employees", "gst", "branches", "warehouses", "company-setup", "users", "project-management"],
  admin: ["dashboard", "leads", "contacts", "products", "inventory", "sales", "purchases", "expenses", "employees", "gst", "branches", "warehouses", "company-setup", "project-management"],
  project_manager: ["dashboard", "leads", "project-management"],
  account_manager: ["dashboard", "leads", "contacts", "sales"],
  contact_manager: ["dashboard", "leads", "contacts"],
  product_manager: ["dashboard", "products"],
  inventory_manager: ["dashboard", "products", "inventory"],
  purchase_manager: ["dashboard", "products", "inventory", "purchases"],
  ca: ["dashboard", "contacts", "sales", "purchases", "expenses", "gst"],
  hr_manager: ["dashboard", "employees"],
};

/**
 * Returns true if moduleAccess is an explicit override (non-null array, even if empty).
 * null/undefined means "use role defaults".
 */
export function hasExplicitModuleAccess(moduleAccess: string[] | null | undefined): boolean {
  return Array.isArray(moduleAccess);
}

/**
 * Checks whether a user can access a module.
 * - If moduleAccess is a non-null array (even empty), it is treated as an explicit override.
 * - null/undefined means "use role defaults".
 * - Super Admin always has access to everything.
 */
export function canAccess(
  role: string | undefined,
  module: Module,
  moduleAccess?: string[] | null
): boolean {
  if (!role) return false;
  if (role === "super_admin") return true;

  // Explicit override: any non-null array (including empty []) is authoritative
  if (hasExplicitModuleAccess(moduleAccess)) {
    return (moduleAccess as string[]).includes(module);
  }

  // Otherwise fall back to role defaults
  const allowed = ROLE_MODULES[role] ?? [];
  return allowed.includes(module);
}

/**
 * Returns the list of modules a user can access.
 * - If moduleAccess is a non-null array (even empty), it is treated as an explicit override.
 * - null/undefined means "use role defaults".
 */
export function getAllowedModules(
  role: string | undefined,
  moduleAccess?: string[] | null
): Module[] {
  if (!role) return ["dashboard"];
  if (role === "super_admin") return ALL_MODULES;

  if (hasExplicitModuleAccess(moduleAccess)) {
    return (moduleAccess as string[]).filter((m): m is Module => ALL_MODULES.includes(m as Module));
  }

  return ROLE_MODULES[role] ?? ["dashboard"];
}

/** Default modules for a given role (used to pre-fill checkboxes) */
export function getDefaultModulesForRole(role: string): Module[] {
  if (role === "super_admin") return ALL_MODULES;
  return ROLE_MODULES[role] ?? ["dashboard"];
}

export function isSuperAdmin(role: string | undefined): boolean {
  return role === "super_admin";
}

export function isAdminOrAbove(role: string | undefined): boolean {
  return role === "super_admin" || role === "admin";
}

export const ALL_ROLES = [
  "super_admin",
  "admin",
  "project_manager",
  "account_manager",
  "contact_manager",
  "product_manager",
  "inventory_manager",
  "purchase_manager",
  "ca",
  "hr_manager",
] as const;

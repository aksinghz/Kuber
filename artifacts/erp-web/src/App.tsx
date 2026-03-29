import { Switch, Route, Router as WouterRouter, useLocation, Link } from "wouter";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppProvider, useApp } from "@/context/AppContext";
import { ThemeProvider, useTheme } from "@/context/ThemeContext";
import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard, Users, Package, Warehouse, ShoppingCart,
  Truck, CreditCard, UserCheck, Settings2, LogOut, ChevronDown,
  Building2, Plus, Menu, X, AlertCircle, ShieldCheck, Target, GitBranch,
  CalendarDays, Calendar, Clock, DollarSign, Briefcase,
  Brain, TrendingUp, Zap, ClipboardList,
  Landmark, BookOpen, BarChart3, ArrowLeftRight,
  FileText, RotateCcw, AlertTriangle, Receipt, PieChart,
  Activity, Lock, Monitor, Database,
  FolderKanban, CheckSquare,
  Sun, Moon, SunMoon, ChevronLeft, ChevronRight, Star,
  Bell
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { useSwitchCompany, useCreateCompany, getGetCompaniesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { canAccess, type Module, ROLE_LABELS, ROLE_COLORS, isSuperAdmin } from "@/lib/permissions";
import { Sonner } from "@/components/ui/sonner";

import Login from "@/pages/login";
import Dashboard from "@/pages/dashboard";
import Leads from "@/pages/leads";
import Contacts from "@/pages/contacts";
import Products from "@/pages/products";
import Inventory from "@/pages/inventory";
import Sales from "@/pages/sales";
import Purchases from "@/pages/purchases";
import Expenses from "@/pages/expenses";
import Employees from "@/pages/employees";
import Branches from "@/pages/branches";
import Warehouses from "@/pages/warehouses";
import CompanySetup from "@/pages/company-setup";
import UsersPage from "@/pages/users";
import NotFound from "@/pages/not-found";
import LeaveTypes from "@/pages/leave-types";
import LeaveDefinitions from "@/pages/leave-definitions";
import ApplyLeave from "@/pages/apply-leave";
import LeaveApprovals from "@/pages/leave-approvals";
import HolidayCalendar from "@/pages/holiday-calendar";
import AttendancePage from "@/pages/attendance";
import PayrollPage from "@/pages/payroll";
import StaffWorkload from "@/pages/staff-workload";
import AIRecruitment from "@/pages/ai-recruitment";
import AIAttendance from "@/pages/ai-attendance";
import AILeave from "@/pages/ai-leave";
import AIPayroll from "@/pages/ai-payroll";
import AIProductivity from "@/pages/ai-productivity";
import GSTPage from "@/pages/gst";
import ActivityLogsPage from "@/pages/admin/activity-logs";
import ModuleAccessPage from "@/pages/admin/module-access";
import ApiMonitorPage from "@/pages/admin/api-monitor";
import DatabaseBackupPage from "@/pages/admin/database-backup";

import IncomePage from "@/pages/accounts/income";
import BankAccountsPage from "@/pages/accounts/bank-accounts";
import OpeningBalancePage from "@/pages/accounts/opening-balance";
import ChartOfAccountsPage from "@/pages/accounts/chart-of-accounts";

import TransactionsPage from "@/pages/reports/transactions";
import StatementPage from "@/pages/reports/statement";
import ProfitLossPage from "@/pages/reports/profit-loss";
import AccountBalancePage from "@/pages/reports/account-balance";
import IncomeByCustomerPage from "@/pages/reports/income-by-customer";
import ExpenseBySupplierPage from "@/pages/reports/expense-by-supplier";
import SalesTaxPage from "@/pages/reports/sales-tax";

import MoneyTransferPage from "@/pages/transfer/money-transfer";
import TransferredListPage from "@/pages/transfer/transferred-list";
import ProjectsPage from "@/pages/projects/index";
import ProjectDetailPage from "@/pages/projects/[id]";
import AllTasksPage from "@/pages/projects/tasks";
import TeamsPage from "@/pages/projects/teams";

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 30_000 } }
});

type NavItem = {
  path: string;
  label: string;
  icon: React.ElementType;
  module: Module;
  section?: string;
};

const NAV: NavItem[] = [
  { path: "/dashboard",    label: "Dashboard",     icon: LayoutDashboard, module: "dashboard" },
  { path: "/leads",        label: "Leads",         icon: Target,          module: "leads" },
  { path: "/contacts",     label: "Contacts CRM",  icon: Users,           module: "contacts" },
  { path: "/products",     label: "Products",      icon: Package,         module: "products" },
  { path: "/inventory",    label: "Inventory",     icon: Warehouse,       module: "inventory" },
  { path: "/sales",        label: "Sales",         icon: ShoppingCart,    module: "sales" },
  { path: "/purchases",    label: "Purchases",     icon: Truck,           module: "purchases" },
  { path: "/expenses",     label: "Expenses",      icon: CreditCard,      module: "expenses" },
  { path: "/employees",    label: "Employees",     icon: UserCheck,       module: "employees" },
  { path: "/gst",          label: "GST Compliance",icon: ClipboardList,   module: "gst" },
  { path: "/branches",     label: "Branches",      icon: GitBranch,       module: "branches", section: "admin" },
  { path: "/warehouses",   label: "Warehouses",    icon: Warehouse,       module: "warehouses", section: "admin" },
  { path: "/company-setup",label: "Company Setup", icon: Settings2,       module: "company-setup", section: "admin" },
  { path: "/users",        label: "User Management", icon: ShieldCheck,   module: "users", section: "admin" },
  { path: "/admin/module-access", label: "Module Access", icon: Lock,     module: "users", section: "admin" },
  { path: "/admin/activity-logs", label: "Activity Logs", icon: Activity, module: "users", section: "admin" },
  { path: "/admin/api-monitor",   label: "API Monitor",   icon: Monitor,  module: "api-monitor", section: "admin" },
  { path: "/admin/db-backup",     label: "DB Backup",     icon: Database, module: "db-backup", section: "admin" },
];

type NavGroupItem = { path: string; label: string; icon: React.ElementType; module?: Module };

type NavGroup = {
  label: string;
  icon: React.ElementType;
  module: Module;
  accessModule?: Module;
  items: NavGroupItem[];
};

const PM_GROUP: NavGroup = {
  label: "Project Management",
  icon: FolderKanban,
  module: "project-management",
  items: [
    { path: "/projects", label: "Projects", icon: FolderKanban },
    { path: "/projects/tasks", label: "All Tasks", icon: CheckSquare },
    { path: "/teams", label: "Teams", icon: Users },
  ],
};

const HR_GROUPS: NavGroup[] = [
  {
    label: "Leave Management",
    icon: CalendarDays,
    module: "employees",
    items: [
      { path: "/leave-types", label: "Leave Types", icon: Calendar },
      { path: "/leave-definitions", label: "Definitions", icon: ClipboardList },
      { path: "/apply-leave", label: "Apply Leave", icon: CalendarDays },
      { path: "/leave-approvals", label: "Approvals", icon: ShieldCheck },
      { path: "/holiday-calendar", label: "Holiday Calendar", icon: Calendar },
    ],
  },
  {
    label: "HR Operations",
    icon: UserCheck,
    module: "employees",
    items: [
      { path: "/attendance", label: "Attendance", icon: Clock },
      { path: "/payroll", label: "Payroll", icon: DollarSign },
      { path: "/staff-workload", label: "Staff Workload", icon: Briefcase },
    ],
  },
  {
    label: "AI Features",
    icon: Brain,
    module: "employees",
    items: [
      { path: "/ai-recruitment", label: "AI Recruitment", icon: Users },
      { path: "/ai-attendance", label: "AI Attendance", icon: TrendingUp },
      { path: "/ai-leave", label: "AI Leave", icon: Brain },
      { path: "/ai-payroll", label: "AI Payroll", icon: DollarSign },
      { path: "/ai-productivity", label: "AI Productivity", icon: Zap },
    ],
  },
];

const NAV_GROUPS: NavGroup[] = [
  {
    label: "Accounts",
    icon: Landmark,
    module: "expenses",
    items: [
      { path: "/expenses", label: "Expenses", icon: CreditCard, module: "expenses" },
      { path: "/accounts/income", label: "Income", icon: TrendingUp, module: "income" },
      { path: "/accounts/bank-accounts", label: "Bank Accounts", icon: Landmark, module: "bank-accounts" },
      { path: "/accounts/opening-balance", label: "Opening Balance", icon: DollarSign, module: "chart-of-accounts" },
      { path: "/accounts/chart-of-accounts", label: "Chart of Accounts", icon: BookOpen, module: "chart-of-accounts" },
    ],
  },
  {
    label: "Reports",
    icon: BarChart3,
    module: "financial-reports",
    accessModule: "expenses",
    items: [
      { path: "/reports/transactions", label: "Transactions", icon: Receipt, module: "financial-reports" },
      { path: "/reports/statement", label: "Statement", icon: FileText, module: "financial-reports" },
      { path: "/reports/profit-loss", label: "Profit & Loss", icon: TrendingUp, module: "financial-reports" },
      { path: "/reports/account-balance", label: "Account Balance", icon: Landmark, module: "financial-reports" },
      { path: "/reports/income-by-customer", label: "Income by Customer", icon: Users, module: "financial-reports" },
      { path: "/reports/expense-by-supplier", label: "Expense by Supplier", icon: Building2, module: "financial-reports" },
      { path: "/reports/sales-tax", label: "Sales Tax", icon: PieChart, module: "financial-reports" },
    ],
  },
  {
    label: "Transfer",
    icon: ArrowLeftRight,
    module: "money-transfers",
    accessModule: "expenses",
    items: [
      { path: "/transfer/new", label: "Money Transfer", icon: ArrowLeftRight, module: "money-transfers" },
      { path: "/transfer/list", label: "Transferred List", icon: FileText, module: "money-transfers" },
    ],
  },
];

const BOTTOM_NAV_ITEMS = [
  { path: "/dashboard", label: "Dashboard", icon: LayoutDashboard, module: "dashboard" as Module },
  { path: "/sales", label: "Sales", icon: ShoppingCart, module: "sales" as Module },
  { path: "/contacts", label: "Contacts", icon: Users, module: "contacts" as Module },
  { path: "/expenses", label: "Expenses", icon: CreditCard, module: "expenses" as Module },
  { path: "/employees", label: "Employees", icon: UserCheck, module: "employees" as Module },
];


function useFavorites() {
  const [favorites, setFavorites] = useState<{ path: string; label: string }[]>(() => {
    try { return JSON.parse(localStorage.getItem("kuber_favorites") ?? "[]"); } catch { return []; }
  });
  const toggleFavorite = (path: string, label: string) => {
    setFavorites(prev => {
      const exists = prev.some(f => f.path === path);
      const next = exists ? prev.filter(f => f.path !== path) : [...prev, { path, label }];
      localStorage.setItem("kuber_favorites", JSON.stringify(next));
      return next;
    });
  };
  const isFavorite = (path: string) => favorites.some(f => f.path === path);
  return { favorites, toggleFavorite, isFavorite };
}

function CompanySwitcher() {
  const { companies, activeCompanyId, activeCompany, setActiveCompanyId } = useApp();
  const qc = useQueryClient();
  const switchMutation = useSwitchCompany({
    mutation: {
      onSuccess: (company) => {
        setActiveCompanyId(company.id);
        qc.invalidateQueries();
      }
    }
  });
  const createMutation = useCreateCompany({
    mutation: {
      onSuccess: (company) => {
        qc.invalidateQueries({ queryKey: getGetCompaniesQueryKey() });
        setActiveCompanyId(company.id);
        switchMutation.mutate({ companyId: company.id });
      }
    }
  });

  const handleAddCompany = () => {
    const name = prompt("Enter new company name:");
    if (!name?.trim()) return;
    createMutation.mutate({ data: { name: name.trim() } });
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-sidebar-accent/50 hover:bg-sidebar-accent transition-colors text-left">
          <div className="w-7 h-7 rounded-md bg-primary/20 flex items-center justify-center flex-shrink-0">
            <Building2 className="w-4 h-4 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs text-sidebar-foreground/60 font-medium">Active Company</p>
            <p className="text-sm font-semibold text-sidebar-foreground truncate">
              {activeCompany?.name || "Select Company"}
            </p>
          </div>
          <ChevronDown className="w-4 h-4 text-sidebar-foreground/50 flex-shrink-0" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-60" align="start" side="right">
        {companies.map(c => (
          <DropdownMenuItem
            key={c.id}
            onClick={() => { setActiveCompanyId(c.id); switchMutation.mutate({ companyId: c.id }); }}
            className={cn("cursor-pointer", c.id === activeCompanyId && "bg-primary/10 text-primary font-medium")}
          >
            <Building2 className="w-4 h-4 mr-2" />
            {c.name}
            {c.gstin && <span className="ml-auto text-xs text-muted-foreground">{c.gstin.slice(0, 6)}...</span>}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={handleAddCompany} className="cursor-pointer text-primary">
          <Plus className="w-4 h-4 mr-2" /> Add New Company
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function CollapsibleNavGroup({
  group, onClose, compact, isFav, onFavToggle, isModuleEnabled = () => true
}: {
  group: NavGroup;
  onClose: () => void;
  compact?: boolean;
  isFav?: (path: string) => boolean;
  onFavToggle?: (path: string, label: string) => void;
  isModuleEnabled?: (mod: string) => boolean;
}) {
  const [location] = useLocation();
  const visibleItems = group.items.filter(item => !item.module || isModuleEnabled(item.module));
  const [open, setOpen] = useState(() => visibleItems.some(item => location.startsWith(item.path)));
  const Icon = group.icon;
  const isAnyActive = visibleItems.some(item => location.startsWith(item.path));

  if (visibleItems.length === 0) return null;

  useEffect(() => {
    if (compact) setOpen(false);
  }, [compact]);

  if (compact) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className={cn(
              "w-full flex items-center justify-center p-2.5 rounded-lg transition-all duration-150",
              isAnyActive
                ? "bg-primary text-white shadow-lg shadow-primary/25"
                : "text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-sidebar-foreground"
            )}
            title={group.label}
          >
            <Icon className="w-5 h-5" />
          </motion.button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" side="right" className="w-48">
          {group.items.map(item => {
            const active = location === item.path || (item.path !== "/" && location.startsWith(item.path));
            const ItemIcon = item.icon;
            return (
              <DropdownMenuItem key={item.path} asChild>
                <Link
                  href={item.path}
                  onClick={onClose}
                  className={cn("flex items-center gap-2 cursor-pointer", active && "text-primary font-medium")}
                >
                  <ItemIcon className="w-4 h-4" />
                  {item.label}
                </Link>
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  return (
    <div>
      <button
        onClick={() => setOpen(!open)}
        className={cn(
          "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 group/nav",
          isAnyActive
            ? "bg-primary/10 text-primary"
            : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground"
        )}
      >
        <Icon className="w-5 h-5 flex-shrink-0" />
        <span className="flex-1 text-left">{group.label}</span>
        <motion.div animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.2 }}>
          <ChevronDown className="w-3.5 h-3.5" />
        </motion.div>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeInOut" }}
            className="overflow-hidden"
          >
            <div className="mt-0.5 ml-3 pl-3 border-l border-sidebar-border space-y-0.5 pb-1">
              {visibleItems.map(item => {
                const active = location === item.path || (item.path !== "/" && location.startsWith(item.path));
                const ItemIcon = item.icon;
                return (
                  <Link
                    key={item.path}
                    href={item.path}
                    onClick={onClose}
                    className={cn(
                      "flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-all duration-150 group/item",
                      active
                        ? "bg-primary text-white shadow-sm shadow-primary/25"
                        : "text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-sidebar-foreground"
                    )}
                  >
                    <ItemIcon className="w-3.5 h-3.5 flex-shrink-0" />
                    <span className="flex-1">{item.label}</span>
                    {onFavToggle && (
                      <button
                        onClick={(e) => { e.preventDefault(); e.stopPropagation(); onFavToggle(item.path, item.label); }}
                        className={cn(
                          "opacity-0 group-hover/item:opacity-100 transition-opacity p-0.5 rounded",
                          isFav?.(item.path) ? "opacity-100 text-yellow-400" : "text-sidebar-foreground/30"
                        )}
                      >
                        <Star className="w-3 h-3" fill={isFav?.(item.path) ? "currentColor" : "none"} />
                      </button>
                    )}
                  </Link>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ThemeSwitcher() {
  const { mode, setMode } = useTheme();
  const options: { value: "light" | "dark" | "auto"; icon: React.ElementType; label: string }[] = [
    { value: "light", icon: Sun, label: "Light" },
    { value: "dark", icon: Moon, label: "Dark" },
    { value: "auto", icon: SunMoon, label: "Auto" },
  ];

  return (
    <div className="flex items-center gap-1 bg-muted/60 rounded-lg p-1">
      {options.map(({ value, icon: Icon, label }) => (
        <motion.button
          key={value}
          whileTap={{ scale: 0.9 }}
          onClick={() => setMode(value)}
          title={`${label} mode`}
          className={cn(
            "p-1.5 rounded-md transition-all duration-200",
            mode === value
              ? "bg-background shadow-sm text-foreground"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          <Icon className="w-4 h-4" />
        </motion.button>
      ))}
    </div>
  );
}

function Sidebar({
  open, onClose, favorites, isFavorite, toggleFavorite
}: {
  open: boolean;
  onClose: () => void;
  favorites: { path: string; label: string }[];
  isFavorite: (path: string) => boolean;
  toggleFavorite: (path: string, label: string) => void;
}) {
  const [location] = useLocation();
  const { logout, user } = useApp();
  const [compact, setCompact] = useState(() => localStorage.getItem("kuber_sidebar_compact") === "true");

  const role = user?.role;
  const moduleAccess = user?.moduleAccess ?? null;

  const { data: moduleStatusMap = {} } = useQuery<Record<string, boolean>>({
    queryKey: ["module-settings-sidebar"],
    queryFn: async () => {
      const res = await fetch("/api/api-monitor/module-status", { credentials: "include" });
      if (!res.ok) return {};
      return res.json();
    },
    enabled: !!user,
    staleTime: 60_000,
  });

  const moduleKeyForNavModule: Record<string, string> = {
    dashboard: "dashboard", leads: "leads", contacts: "contacts",
    products: "products", inventory: "inventory", sales: "sales",
    purchases: "purchases", expenses: "expenses", employees: "employees",
    gst: "gst", branches: "branches", warehouses: "inventory",
    "company-setup": "companies", users: "users",
    "api-monitor": "api-monitor", "db-backup": "backups",
    income: "income", "bank-accounts": "bank-accounts",
    "chart-of-accounts": "chart-of-accounts", "money-transfers": "money-transfers",
    "purchase-returns": "purchase-returns", "financial-reports": "financial-reports",
    leave: "leave", hr: "hr",
  };

  function isModuleEnabled(module: string): boolean {
    const key = moduleKeyForNavModule[module] ?? module;
    if (key in moduleStatusMap) return moduleStatusMap[key];
    return true;
  }

  const mainNav = NAV.filter(item => !item.section && canAccess(role, item.module, moduleAccess) && isModuleEnabled(item.module));
  const adminNav = NAV.filter(item => item.section === "admin" && canAccess(role, item.module, moduleAccess) && isModuleEnabled(item.module));

  const coreNav = mainNav.filter(item => item.path !== "/employees" && item.path !== "/expenses");
  const filteredFinanceGroups = NAV_GROUPS.filter(g => canAccess(role, g.accessModule ?? g.module, moduleAccess) && isModuleEnabled(g.module));
  const filteredHrGroups = HR_GROUPS.filter(g => canAccess(role, g.module, moduleAccess) && isModuleEnabled(g.module));
  const showPmGroup = canAccess(role, "project-management", moduleAccess);

  const toggleCompact = () => {
    setCompact(prev => {
      const next = !prev;
      localStorage.setItem("kuber_sidebar_compact", next.toString());
      return next;
    });
  };

  function navLink(item: NavItem) {
    const active = location === item.path || (item.path !== "/" && location.startsWith(item.path));
    const Icon = item.icon;

    if (compact) {
      return (
        <motion.div key={item.path} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
          <Link
            href={item.path}
            onClick={onClose}
            title={item.label}
            className={cn(
              "flex items-center justify-center p-2.5 rounded-lg transition-all duration-150",
              active
                ? "bg-primary text-white shadow-lg shadow-primary/25"
                : "text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-sidebar-foreground"
            )}
          >
            <Icon className="w-5 h-5" />
          </Link>
        </motion.div>
      );
    }

    return (
      <motion.div key={item.path} whileHover={{ x: 2 }} transition={{ duration: 0.15 }}>
        <Link
          href={item.path}
          onClick={onClose}
          className={cn(
            "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 group/nav",
            active
              ? "bg-primary text-white shadow-lg shadow-primary/25"
              : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground"
          )}
        >
          <Icon className="w-5 h-5 flex-shrink-0" />
          <motion.span
            animate={{ opacity: 1 }}
            className="flex-1"
          >
            {item.label}
          </motion.span>
          {!active && (
            <button
              onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggleFavorite(item.path, item.label); }}
              className={cn(
                "opacity-0 group-hover/nav:opacity-100 transition-opacity p-0.5 rounded",
                isFavorite(item.path) ? "opacity-100 text-yellow-400" : "text-sidebar-foreground/30"
              )}
            >
              <Star className="w-3.5 h-3.5" fill={isFavorite(item.path) ? "currentColor" : "none"} />
            </button>
          )}
        </Link>
      </motion.div>
    );
  }

  return (
    <>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/50 z-30 lg:hidden backdrop-blur-sm"
          onClick={onClose}
        />
      )}
      <motion.aside
        animate={{ width: compact ? 64 : 256 }}
        transition={{ duration: 0.25, ease: "easeInOut" }}
        className={cn(
          "fixed left-0 top-0 h-full bg-sidebar flex flex-col z-40",
          "border-r border-sidebar-border overflow-hidden",
          "transition-transform duration-300",
          open ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
      >
        <div className={cn("p-4 border-b border-sidebar-border flex items-center gap-3", compact && "px-3 justify-center")}>
          <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center flex-shrink-0 shadow-lg">
            <Building2 className="w-5 h-5 text-white" />
          </div>
          {!compact && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex-1 min-w-0"
            >
              <h1 className="text-base font-bold text-sidebar-foreground">KUBER</h1>
              <p className="text-xs text-sidebar-foreground/50">Business OS</p>
            </motion.div>
          )}
          {!compact && (
            <button onClick={onClose} className="lg:hidden text-sidebar-foreground/50">
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {!compact && (
          <div className="p-3 border-b border-sidebar-border">
            <CompanySwitcher />
          </div>
        )}

        <nav className="flex-1 overflow-y-auto p-2 space-y-1 custom-scrollbar">
          {!compact && favorites.length > 0 && (
            <div className="mb-2">
              <p className="text-xs font-semibold text-sidebar-foreground/40 uppercase tracking-wider px-3 py-2">
                Favorites
              </p>
              {favorites.map(fav => {
                const navItem = NAV.find(n => n.path === fav.path);
                if (!navItem) return null;
                return navLink(navItem);
              })}
              <div className="border-t border-sidebar-border mt-2 mb-1" />
            </div>
          )}

          {coreNav.map(item => navLink(item))}

          {canAccess(role, "employees", moduleAccess) && (
            <>
              {!compact && (
                <div className="pt-3 pb-1">
                  <p className="text-xs font-semibold text-sidebar-foreground/40 uppercase tracking-wider px-3">
                    HR Module
                  </p>
                </div>
              )}
              {navLink({ path: "/employees", label: "Employees", icon: UserCheck, module: "employees" })}
              {filteredHrGroups.map(group => (
                <CollapsibleNavGroup
                  key={group.label}
                  group={group}
                  onClose={onClose}
                  compact={compact}
                  isFav={isFavorite}
                  onFavToggle={toggleFavorite}
                  isModuleEnabled={isModuleEnabled}
                />
              ))}
            </>
          )}

          {showPmGroup && (
            <>
              <div className="pt-3 pb-1">
                <p className="text-xs font-semibold text-sidebar-foreground/40 uppercase tracking-wider px-3">
                  Project Management
                </p>
              </div>
              <CollapsibleNavGroup key={PM_GROUP.label} group={PM_GROUP} onClose={onClose} />
            </>
          )}

          {filteredFinanceGroups.map(group => (
            <CollapsibleNavGroup
              key={group.label}
              group={group}
              onClose={onClose}
              compact={compact}
              isFav={isFavorite}
              onFavToggle={toggleFavorite}
              isModuleEnabled={isModuleEnabled}
            />
          ))}

          {adminNav.length > 0 && (
            <>
              {!compact && (
                <div className="pt-3 pb-1">
                  <p className="text-xs font-semibold text-sidebar-foreground/40 uppercase tracking-wider px-3">
                    Administration
                  </p>
                </div>
              )}
              {adminNav.map(item => navLink(item))}
            </>
          )}

        </nav>

        <div className="p-2 border-t border-sidebar-border space-y-1">
          <button
            onClick={toggleCompact}
            className={cn(
              "w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs text-sidebar-foreground/50 hover:bg-sidebar-accent hover:text-sidebar-foreground transition-colors",
              compact && "justify-center"
            )}
            title={compact ? "Expand sidebar" : "Collapse sidebar"}
          >
            {compact ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            {!compact && <span>Collapse</span>}
          </button>

          {!compact && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg">
              <div className={cn(
                "w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0",
                role === "super_admin" ? "bg-purple-600" : "bg-primary"
              )}>
                {user?.name?.charAt(0).toUpperCase() || "U"}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-sidebar-foreground truncate">{user?.name}</p>
                <p className="text-xs text-sidebar-foreground/50 truncate">{ROLE_LABELS[role ?? ""] ?? role}</p>
              </div>
            </div>
          )}

          {compact && (
            <div className={cn(
              "w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white mx-auto",
              role === "super_admin" ? "bg-purple-600" : "bg-primary"
            )}>
              {user?.name?.charAt(0).toUpperCase() || "U"}
            </div>
          )}

          <button
            onClick={logout}
            className={cn(
              "w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-sidebar-foreground/60 hover:bg-destructive/10 hover:text-destructive transition-colors",
              compact && "justify-center"
            )}
            title="Sign Out"
          >
            <LogOut className="w-4 h-4" />
            {!compact && "Sign Out"}
          </button>
        </div>
      </motion.aside>
    </>
  );
}

function BottomNav() {
  const [location] = useLocation();
  const { user } = useApp();
  const role = user?.role;
  const moduleAccess = user?.moduleAccess ?? null;

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 flex md:hidden bg-card/95 backdrop-blur-md border-t border-border safe-area-inset-bottom">
      {BOTTOM_NAV_ITEMS.filter(item => canAccess(role, item.module, moduleAccess)).map(item => {
        const active = location === item.path || (item.path !== "/" && location.startsWith(item.path));
        const Icon = item.icon;
        return (
          <Link
            key={item.path}
            href={item.path}
            className={cn(
              "flex-1 flex flex-col items-center justify-center py-3 gap-1 transition-all duration-200 min-h-[56px]",
              active ? "text-primary" : "text-muted-foreground"
            )}
          >
            <Icon className={cn("w-5 h-5 transition-transform", active && "scale-110")} />
            <span className="text-[10px] font-medium">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function AppLayout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { activeCompanyId, companies, isLoading, user } = useApp();
  const { favorites, isFavorite, toggleFavorite } = useFavorites();
  const [location] = useLocation();

  const [compact] = useState(() => localStorage.getItem("kuber_sidebar_compact") === "true");

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <motion.div
            animate={{ scale: [1, 1.1, 1], opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 1.5, repeat: Infinity }}
            className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center"
          >
            <Building2 className="w-7 h-7 text-primary" />
          </motion.div>
          <p className="text-muted-foreground text-sm font-medium">Loading KUBER...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex">
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        favorites={favorites}
        isFavorite={isFavorite}
        toggleFavorite={toggleFavorite}
      />
      <div className={cn("flex-1 flex flex-col min-h-screen transition-all duration-300", compact ? "lg:ml-16" : "lg:ml-64")}>
        <header className="h-14 border-b border-border bg-card/80 backdrop-blur-md sticky top-0 z-20 flex items-center px-4 gap-4 lg:px-6 shadow-sm">
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-2 rounded-lg hover:bg-muted transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center"
          >
            <Menu className="w-5 h-5" />
          </button>

          {!activeCompanyId && companies.length === 0 && (
            <div className="flex items-center gap-2 text-yellow-600 text-sm">
              <AlertCircle className="w-4 h-4" /> No company set up yet
            </div>
          )}

          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            <ThemeSwitcher />
            {user?.role && (
              <span className={cn("text-xs font-semibold px-2.5 py-1 rounded-full hidden sm:block", ROLE_COLORS[user.role] ?? "bg-gray-100 text-gray-600")}>
                {ROLE_LABELS[user.role] ?? user.role}
              </span>
            )}
            <span className="text-xs text-muted-foreground hidden md:block">
              {new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-8 pb-20 md:pb-8 max-w-7xl w-full mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={location}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: "easeInOut" }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <BottomNav />
    </div>
  );
}

function AuthGuard({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { user, isLoading } = useApp();

  if (isLoading) return null;
  if (!user && location !== "/login") {
    window.location.replace(import.meta.env.BASE_URL + "login");
    return null;
  }

  return <>{children}</>;
}

function SuperAdminGuard({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useApp();

  if (isLoading) return null;

  if (!user) {
    window.location.replace(import.meta.env.BASE_URL + "login");
    return null;
  }

  if (!isSuperAdmin(user.role)) {
    window.location.replace(import.meta.env.BASE_URL + "dashboard");
    return null;
  }

  return <>{children}</>;
}

function Router() {
  return (
    <Switch>
      <Route path="/login" component={Login} />
      <Route>
        <AuthGuard>
          <AppLayout>
            <Switch>
              <Route path="/" component={Dashboard} />
              <Route path="/dashboard" component={Dashboard} />
              <Route path="/leads" component={Leads} />
              <Route path="/contacts" component={Contacts} />
              <Route path="/products" component={Products} />
              <Route path="/inventory" component={Inventory} />
              <Route path="/sales" component={Sales} />
              <Route path="/purchases" component={Purchases} />
              <Route path="/expenses" component={Expenses} />
              <Route path="/employees" component={Employees} />
              <Route path="/branches" component={Branches} />
              <Route path="/warehouses" component={Warehouses} />
              {/* HR Module */}
              <Route path="/leave-types" component={LeaveTypes} />
              <Route path="/leave-definitions" component={LeaveDefinitions} />
              <Route path="/apply-leave" component={ApplyLeave} />
              <Route path="/leave-approvals" component={LeaveApprovals} />
              <Route path="/holiday-calendar" component={HolidayCalendar} />
              <Route path="/attendance" component={AttendancePage} />
              <Route path="/payroll" component={PayrollPage} />
              <Route path="/staff-workload" component={StaffWorkload} />
              <Route path="/ai-recruitment" component={AIRecruitment} />
              <Route path="/ai-attendance" component={AIAttendance} />
              <Route path="/ai-leave" component={AILeave} />
              <Route path="/ai-payroll" component={AIPayroll} />
              <Route path="/ai-productivity" component={AIProductivity} />
              <Route path="/gst" component={GSTPage} />
              {/* Company / Admin */}
              <Route path="/company-setup" component={CompanySetup} />
              <Route path="/users">
                <SuperAdminGuard>
                  <UsersPage />
                </SuperAdminGuard>
              </Route>
              <Route path="/admin/module-access">
                <SuperAdminGuard>
                  <ModuleAccessPage />
                </SuperAdminGuard>
              </Route>
              <Route path="/admin/activity-logs">
                <SuperAdminGuard>
                  <ActivityLogsPage />
                </SuperAdminGuard>
              </Route>
              <Route path="/admin/api-monitor">
                <SuperAdminGuard>
                  <ApiMonitorPage />
                </SuperAdminGuard>
              </Route>
              <Route path="/admin/db-backup">
                <SuperAdminGuard>
                  <DatabaseBackupPage />
                </SuperAdminGuard>
              </Route>
              {/* Accounts */}
              <Route path="/accounts/income" component={IncomePage} />
              <Route path="/accounts/bank-accounts" component={BankAccountsPage} />
              <Route path="/accounts/opening-balance" component={OpeningBalancePage} />
              <Route path="/accounts/chart-of-accounts" component={ChartOfAccountsPage} />
              {/* Reports */}
              <Route path="/reports/transactions" component={TransactionsPage} />
              <Route path="/reports/statement" component={StatementPage} />
              <Route path="/reports/profit-loss" component={ProfitLossPage} />
              <Route path="/reports/account-balance" component={AccountBalancePage} />
              <Route path="/reports/income-by-customer" component={IncomeByCustomerPage} />
              <Route path="/reports/expense-by-supplier" component={ExpenseBySupplierPage} />
              <Route path="/reports/sales-tax" component={SalesTaxPage} />
              {/* Transfer */}
              <Route path="/transfer/new" component={MoneyTransferPage} />
              <Route path="/transfer/list" component={TransferredListPage} />
              {/* Project Management */}
              <Route path="/projects" component={ProjectsPage} />
              <Route path="/projects/tasks" component={AllTasksPage} />
              <Route path="/projects/:id" component={ProjectDetailPage} />
              <Route path="/teams" component={TeamsPage} />
              <Route component={NotFound} />
            </Switch>
          </AppLayout>
        </AuthGuard>
      </Route>
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <AppProvider>
              <Router />
            </AppProvider>
          </WouterRouter>
          <Toaster />
          <Sonner position="top-right" richColors closeButton />
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;

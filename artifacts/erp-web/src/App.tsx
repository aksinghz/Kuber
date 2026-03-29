import { Switch, Route, Router as WouterRouter, useLocation, Link } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppProvider, useApp } from "@/context/AppContext";
import { useState } from "react";
import {
  LayoutDashboard, Users, Package, Warehouse, ShoppingCart,
  Truck, CreditCard, UserCheck, Settings2, LogOut, ChevronDown,
  Building2, Plus, Menu, X, AlertCircle, ShieldCheck, Target, GitBranch,
  CalendarDays, Calendar, Clock, DollarSign, Briefcase,
  Brain, TrendingUp, Zap, ClipboardList,
  Landmark, BookOpen, BarChart3, ArrowLeftRight,
  FileText, RotateCcw, AlertTriangle, Receipt, PieChart,
  Activity, Lock,
  FolderKanban, CheckSquare,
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
];

type NavGroup = {
  label: string;
  icon: React.ElementType;
  module: Module;
  items: { path: string; label: string; icon: React.ElementType }[];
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
      { path: "/expenses", label: "Expenses", icon: CreditCard },
      { path: "/accounts/income", label: "Income", icon: TrendingUp },
      { path: "/accounts/bank-accounts", label: "Bank Accounts", icon: Landmark },
      { path: "/accounts/opening-balance", label: "Opening Balance", icon: DollarSign },
      { path: "/accounts/chart-of-accounts", label: "Chart of Accounts", icon: BookOpen },
    ],
  },
  {
    label: "Reports",
    icon: BarChart3,
    module: "expenses",
    items: [
      { path: "/reports/transactions", label: "Transactions", icon: Receipt },
      { path: "/reports/statement", label: "Statement", icon: FileText },
      { path: "/reports/profit-loss", label: "Profit & Loss", icon: TrendingUp },
      { path: "/reports/account-balance", label: "Account Balance", icon: Landmark },
      { path: "/reports/income-by-customer", label: "Income by Customer", icon: Users },
      { path: "/reports/expense-by-supplier", label: "Expense by Supplier", icon: Building2 },
      { path: "/reports/sales-tax", label: "Sales Tax", icon: PieChart },
    ],
  },
  {
    label: "Transfer",
    icon: ArrowLeftRight,
    module: "expenses",
    items: [
      { path: "/transfer/new", label: "Money Transfer", icon: ArrowLeftRight },
      { path: "/transfer/list", label: "Transferred List", icon: FileText },
    ],
  },
];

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

function CollapsibleNavGroup({ group, onClose }: { group: NavGroup; onClose: () => void }) {
  const [location] = useLocation();
  const [open, setOpen] = useState(() => group.items.some(item => location.startsWith(item.path)));
  const Icon = group.icon;
  const isAnyActive = group.items.some(item => location.startsWith(item.path));

  return (
    <div>
      <button
        onClick={() => setOpen(!open)}
        className={cn(
          "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150",
          isAnyActive
            ? "bg-primary/10 text-primary"
            : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground"
        )}
      >
        <Icon className="w-4 h-4 flex-shrink-0" />
        <span className="flex-1 text-left">{group.label}</span>
        <ChevronDown className={cn("w-3.5 h-3.5 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div className="mt-0.5 ml-3 pl-3 border-l border-sidebar-border space-y-0.5">
          {group.items.map(item => {
            const active = location === item.path || (item.path !== "/" && location.startsWith(item.path));
            const ItemIcon = item.icon;
            return (
              <Link
                key={item.path}
                href={item.path}
                onClick={onClose}
                className={cn(
                  "flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-all duration-150",
                  active
                    ? "bg-primary text-white shadow-sm shadow-primary/25"
                    : "text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-sidebar-foreground"
                )}
              >
                <ItemIcon className="w-3.5 h-3.5 flex-shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [location] = useLocation();
  const { logout, user } = useApp();

  const role = user?.role;
  const moduleAccess = user?.moduleAccess ?? null;

  const mainNav = NAV.filter(item => !item.section && canAccess(role, item.module, moduleAccess));
  const adminNav = NAV.filter(item => item.section === "admin" && canAccess(role, item.module, moduleAccess));

  // Core nav: exclude employees (shown under HR Module) and expenses (shown under Accounts group)
  const coreNav = mainNav.filter(item => item.path !== "/employees" && item.path !== "/expenses");
  const filteredFinanceGroups = NAV_GROUPS.filter(g => canAccess(role, g.module, moduleAccess));
  const filteredHrGroups = HR_GROUPS.filter(g => canAccess(role, g.module, moduleAccess));
  const showPmGroup = canAccess(role, "project-management", moduleAccess);

  function navLink(item: NavItem) {
    const active = location === item.path || (item.path !== "/" && location.startsWith(item.path));
    const Icon = item.icon;
    return (
      <Link
        key={item.path}
        href={item.path}
        onClick={onClose}
        className={cn(
          "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150",
          active
            ? "bg-primary text-white shadow-lg shadow-primary/25"
            : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground"
        )}
      >
        <Icon className="w-4 h-4 flex-shrink-0" />
        {item.label}
      </Link>
    );
  }

  return (
    <>
      {open && (
        <div className="fixed inset-0 bg-black/50 z-30 lg:hidden" onClick={onClose} />
      )}
      <aside className={cn(
        "fixed left-0 top-0 h-full w-64 bg-sidebar flex flex-col z-40 transition-transform duration-300",
        "border-r border-sidebar-border",
        open ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
      )}>
        <div className="p-4 border-b border-sidebar-border flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center flex-shrink-0 shadow-lg">
            <Building2 className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-base font-bold text-sidebar-foreground">KUBER</h1>
            <p className="text-xs text-sidebar-foreground/50">Business OS</p>
          </div>
          <button onClick={onClose} className="ml-auto lg:hidden text-sidebar-foreground/50">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-3 border-b border-sidebar-border">
          <CompanySwitcher />
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {coreNav.map(navLink)}

          {canAccess(role, "employees", moduleAccess) && (
            <>
              <div className="pt-3 pb-1">
                <p className="text-xs font-semibold text-sidebar-foreground/40 uppercase tracking-wider px-3">
                  HR Module
                </p>
              </div>
              {navLink({ path: "/employees", label: "Employees", icon: UserCheck, module: "employees" })}
              {filteredHrGroups.map(group => (
                <CollapsibleNavGroup key={group.label} group={group} onClose={onClose} />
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
            <CollapsibleNavGroup key={group.label} group={group} onClose={onClose} />
          ))}

          {adminNav.length > 0 && (
            <>
              <div className="pt-3 pb-1">
                <p className="text-xs font-semibold text-sidebar-foreground/40 uppercase tracking-wider px-3">
                  Administration
                </p>
              </div>
              {adminNav.map(navLink)}
            </>
          )}
        </nav>

        <div className="p-3 border-t border-sidebar-border space-y-2">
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
          <button
            onClick={logout}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-sidebar-foreground/60 hover:bg-destructive/10 hover:text-destructive transition-colors"
          >
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </div>
      </aside>
    </>
  );
}

function AppLayout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { activeCompanyId, companies, isLoading, user } = useApp();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center animate-pulse">
            <Building2 className="w-6 h-6 text-primary" />
          </div>
          <p className="text-muted-foreground text-sm">Loading KUBER...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex-1 lg:ml-64 flex flex-col min-h-screen">
        <header className="h-14 border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-20 flex items-center px-4 gap-4 lg:px-6">
          <button onClick={() => setSidebarOpen(true)} className="lg:hidden p-2 rounded-lg hover:bg-muted transition-colors">
            <Menu className="w-5 h-5" />
          </button>
          {!activeCompanyId && companies.length === 0 && (
            <div className="flex items-center gap-2 text-yellow-600 text-sm">
              <AlertCircle className="w-4 h-4" /> No company set up yet
            </div>
          )}
          <div className="ml-auto flex items-center gap-3">
            {user?.role && (
              <span className={cn("text-xs font-semibold px-2.5 py-1 rounded-full hidden sm:block", ROLE_COLORS[user.role] ?? "bg-gray-100 text-gray-600")}>
                {ROLE_LABELS[user.role] ?? user.role}
              </span>
            )}
            <span className="text-xs text-muted-foreground hidden sm:block">
              {new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
            </span>
          </div>
        </header>
        <main className="flex-1 p-4 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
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
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AppProvider>
            <Router />
          </AppProvider>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;

import { Switch, Route, Router as WouterRouter, useLocation, Link } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppProvider, useApp } from "@/context/AppContext";
import { useState } from "react";
import {
  LayoutDashboard, Users, Package, Warehouse, ShoppingCart,
  Truck, CreditCard, UserCheck, Settings2, LogOut, ChevronDown,
  Building2, Plus, Menu, X, AlertCircle
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { useSwitchCompany, useCreateCompany, getGetCompaniesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

import Login from "@/pages/login";
import Dashboard from "@/pages/dashboard";
import Contacts from "@/pages/contacts";
import Products from "@/pages/products";
import Inventory from "@/pages/inventory";
import Sales from "@/pages/sales";
import Purchases from "@/pages/purchases";
import Expenses from "@/pages/expenses";
import Employees from "@/pages/employees";
import CompanySetup from "@/pages/company-setup";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 30_000 } }
});

const NAV = [
  { path: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { path: "/contacts", label: "Contacts CRM", icon: Users },
  { path: "/products", label: "Products", icon: Package },
  { path: "/inventory", label: "Inventory", icon: Warehouse },
  { path: "/sales", label: "Sales", icon: ShoppingCart },
  { path: "/purchases", label: "Purchases", icon: Truck },
  { path: "/expenses", label: "Expenses", icon: CreditCard },
  { path: "/employees", label: "Employees", icon: UserCheck },
  { path: "/company-setup", label: "Company Setup", icon: Settings2 },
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

function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [location] = useLocation();
  const { logout, user } = useApp();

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
            <h1 className="text-base font-bold text-sidebar-foreground">BizOS</h1>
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
          {NAV.map(({ path, label, icon: Icon }) => {
            const active = location === path || (path !== "/" && location.startsWith(path));
            return (
              <Link
                key={path}
                href={path}
                onClick={onClose}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150",
                  active
                    ? "bg-primary text-white shadow-lg shadow-primary/25"
                    : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground"
                )}
              >
                <Icon className="w-4.5 h-4.5 flex-shrink-0" />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-sidebar-border space-y-1">
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg">
            <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center text-xs font-bold text-primary">
              {user?.name?.charAt(0).toUpperCase() || "U"}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-sidebar-foreground truncate">{user?.name}</p>
              <p className="text-xs text-sidebar-foreground/50 truncate">{user?.email}</p>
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
  const { activeCompanyId, companies, isLoading } = useApp();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center animate-pulse">
            <Building2 className="w-6 h-6 text-primary" />
          </div>
          <p className="text-muted-foreground text-sm">Loading BizOS...</p>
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
          <div className="ml-auto flex items-center gap-2">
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
              <Route path="/contacts" component={Contacts} />
              <Route path="/products" component={Products} />
              <Route path="/inventory" component={Inventory} />
              <Route path="/sales" component={Sales} />
              <Route path="/purchases" component={Purchases} />
              <Route path="/expenses" component={Expenses} />
              <Route path="/employees" component={Employees} />
              <Route path="/company-setup" component={CompanySetup} />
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

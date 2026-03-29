import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Activity, Download, RefreshCw, CheckCircle2, XCircle, Clock,
  AlertTriangle, BarChart3,
} from "lucide-react";
import { cn } from "@/lib/utils";

type ModuleStat = {
  moduleKey: string;
  isEnabled: boolean;
  canDisable: boolean;
  totalRequests: number;
  avgResponseTimeMs: number | null;
  errorRate: number;
  lastCalledAt: string | null;
};

const MODULE_LABELS: Record<string, string> = {
  auth: "Authentication",
  companies: "Companies",
  branches: "Branches",
  contacts: "Contacts / CRM",
  leads: "Leads",
  "ai-leads": "AI Leads",
  products: "Products",
  inventory: "Inventory",
  sales: "Sales / Invoices",
  purchases: "Purchases",
  expenses: "Expenses",
  employees: "Employees",
  dashboard: "Dashboard",
  users: "User Management",
  leave: "Leave Management",
  hr: "HR Operations",
  "ai-hr": "AI HR",
  gst: "GST Compliance",
  income: "Income",
  "bank-accounts": "Bank Accounts",
  "chart-of-accounts": "Chart of Accounts",
  "money-transfers": "Money Transfers",
  "purchase-returns": "Purchase Returns",
  "financial-reports": "Financial Reports",
  "api-monitor": "API Monitor",
  backups: "Database Backups",
  seed: "Seed Data",
};

function formatDate(iso: string | null) {
  if (!iso) return "Never";
  return new Date(iso).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function ErrorRateBadge({ rate }: { rate: number }) {
  if (rate === 0) {
    return <span className="text-xs font-semibold text-green-700 bg-green-50 border border-green-100 px-2 py-0.5 rounded-full">0%</span>;
  }
  if (rate < 5) {
    return <span className="text-xs font-semibold text-yellow-700 bg-yellow-50 border border-yellow-100 px-2 py-0.5 rounded-full">{rate.toFixed(1)}%</span>;
  }
  return <span className="text-xs font-semibold text-red-700 bg-red-50 border border-red-100 px-2 py-0.5 rounded-full">{rate.toFixed(1)}%</span>;
}

export default function ApiMonitorPage() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [search, setSearch] = useState("");

  const params = new URLSearchParams();
  if (from) params.set("from", new Date(from).toISOString());
  if (to) params.set("to", new Date(to + "T23:59:59").toISOString());

  const { data: stats = [], isLoading, refetch } = useQuery<ModuleStat[]>({
    queryKey: ["api-monitor-stats", from, to],
    queryFn: async () => {
      const url = `/api/api-monitor/stats${params.toString() ? "?" + params.toString() : ""}`;
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch stats");
      return res.json();
    },
    refetchInterval: 30_000,
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ moduleKey, isEnabled }: { moduleKey: string; isEnabled: boolean }) => {
      const res = await fetch(`/api/api-monitor/modules/${moduleKey}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isEnabled }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to update module");
      }
      return res.json();
    },
    onSuccess: (_, { moduleKey, isEnabled }) => {
      toast({
        title: isEnabled ? "Module Enabled" : "Module Disabled",
        description: `${MODULE_LABELS[moduleKey] ?? moduleKey} has been ${isEnabled ? "enabled" : "disabled"}.`,
      });
      qc.invalidateQueries({ queryKey: ["api-monitor-stats"] });
    },
    onError: (err: any) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  const handleExport = () => {
    const url = `/api/api-monitor/export${params.toString() ? "?" + params.toString() : ""}`;
    window.open(url, "_blank");
  };

  const filtered = stats.filter((s) =>
    !search || (MODULE_LABELS[s.moduleKey] ?? s.moduleKey).toLowerCase().includes(search.toLowerCase())
  );

  const totalRequests = stats.reduce((a, s) => a + s.totalRequests, 0);
  const enabledCount = stats.filter((s) => s.isEnabled).length;
  const avgErrorRate = stats.length > 0
    ? stats.reduce((a, s) => a + s.errorRate, 0) / stats.length
    : 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Activity className="w-6 h-6 text-primary" />
            API Monitor
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Monitor API usage, performance, and enable/disable modules.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => refetch()} className="gap-2">
            <RefreshCw className="w-4 h-4" /> Refresh
          </Button>
          <Button size="sm" onClick={handleExport} className="gap-2">
            <Download className="w-4 h-4" /> Export CSV
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-card border rounded-xl p-4">
          <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Total Modules</p>
          <p className="text-2xl font-bold text-foreground mt-1">{stats.length}</p>
        </div>
        <div className="bg-card border rounded-xl p-4">
          <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Enabled</p>
          <p className="text-2xl font-bold text-green-600 mt-1">{enabledCount}</p>
        </div>
        <div className="bg-card border rounded-xl p-4">
          <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Total Requests</p>
          <p className="text-2xl font-bold text-foreground mt-1">{totalRequests.toLocaleString()}</p>
        </div>
        <div className="bg-card border rounded-xl p-4">
          <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Avg Error Rate</p>
          <p className={cn("text-2xl font-bold mt-1", avgErrorRate > 5 ? "text-red-600" : "text-foreground")}>
            {avgErrorRate.toFixed(1)}%
          </p>
        </div>
      </div>

      <div className="bg-card border rounded-xl p-4">
        <div className="flex flex-wrap gap-3 items-end">
          <div>
            <label className="text-xs font-medium text-muted-foreground block mb-1">Search Module</label>
            <Input
              placeholder="Filter by module name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-48"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground block mb-1">From Date</label>
            <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="w-40" />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground block mb-1">To Date</label>
            <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="w-40" />
          </div>
          {(from || to) && (
            <Button variant="ghost" size="sm" onClick={() => { setFrom(""); setTo(""); }}>
              Clear
            </Button>
          )}
        </div>
      </div>

      <div className="bg-card border rounded-xl overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30">
              <TableHead className="font-semibold">Module</TableHead>
              <TableHead className="font-semibold text-center">Status</TableHead>
              <TableHead className="font-semibold text-right">Requests</TableHead>
              <TableHead className="font-semibold text-right">Avg Response</TableHead>
              <TableHead className="font-semibold text-right">Error Rate</TableHead>
              <TableHead className="font-semibold">Last Called</TableHead>
              <TableHead className="font-semibold text-center">Enable</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 8 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: 7 }).map((_, j) => (
                    <TableCell key={j}>
                      <div className="h-4 bg-muted animate-pulse rounded" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-muted-foreground py-12">
                  <BarChart3 className="w-8 h-8 mx-auto mb-2 opacity-30" />
                  No modules found
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((mod) => (
                <TableRow key={mod.moduleKey} className={cn(!mod.isEnabled && "opacity-50 bg-muted/20")}>
                  <TableCell>
                    <div>
                      <p className="font-medium text-sm">{MODULE_LABELS[mod.moduleKey] ?? mod.moduleKey}</p>
                      <p className="text-xs text-muted-foreground font-mono">{mod.moduleKey}</p>
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    {mod.isEnabled ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-green-700 bg-green-50 border border-green-100 px-2 py-0.5 rounded-full">
                        <CheckCircle2 className="w-3 h-3" /> Enabled
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 bg-red-50 border border-red-100 px-2 py-0.5 rounded-full">
                        <XCircle className="w-3 h-3" /> Disabled
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-right font-mono text-sm">
                    {mod.totalRequests.toLocaleString()}
                  </TableCell>
                  <TableCell className="text-right">
                    {mod.avgResponseTimeMs !== null ? (
                      <span className={cn(
                        "text-sm font-mono",
                        mod.avgResponseTimeMs > 1000 ? "text-red-600" :
                          mod.avgResponseTimeMs > 500 ? "text-yellow-600" : "text-green-600"
                      )}>
                        {Math.round(mod.avgResponseTimeMs)}ms
                      </span>
                    ) : (
                      <span className="text-xs text-muted-foreground">N/A</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <ErrorRateBadge rate={mod.errorRate} />
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3 flex-shrink-0" />
                      {formatDate(mod.lastCalledAt)}
                    </span>
                  </TableCell>
                  <TableCell className="text-center">
                    {mod.canDisable === false ? (
                      <span className="text-xs text-muted-foreground italic">System</span>
                    ) : (
                      <Switch
                        checked={mod.isEnabled}
                        onCheckedChange={(checked) =>
                          toggleMutation.mutate({ moduleKey: mod.moduleKey, isEnabled: checked })
                        }
                        disabled={toggleMutation.isPending}
                      />
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

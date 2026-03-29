import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useApp } from "@/context/AppContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  ShieldCheck, TrendingUp, TrendingDown, FileText, ReceiptText,
  Truck, AlertTriangle, CheckCircle2, Clock, Plus, Pencil, Trash2,
  Loader2, RefreshCw, IndianRupee, BookOpen, CircleCheck, XCircle,
  ChevronRight, ArrowUpRight, ArrowDownRight, FileBadge, FileCheck2,
  Ban, BadgeIndianRupee,
} from "lucide-react";

const API = (companyId: number, path: string) => `/api/companies/${companyId}${path}`;
const fetch$ = (url: string, opts?: RequestInit) =>
  fetch(url, { credentials: "include", headers: { "Content-Type": "application/json" }, ...opts });

type Tab = "dashboard" | "ledger" | "returns" | "itc" | "eway" | "tds";

const RETURN_TYPES = ["gstr1", "gstr3b", "gstr2b", "gstr9", "gstr9c"];
const RETURN_LABELS: Record<string, string> = {
  gstr1: "GSTR-1", gstr3b: "GSTR-3B", gstr2b: "GSTR-2B", gstr9: "GSTR-9", gstr9c: "GSTR-9C",
};
const RETURN_DESC: Record<string, string> = {
  gstr1: "Outward supplies (Sales)", gstr3b: "Summary + Tax Payment", gstr2b: "Auto ITC (Read-only)", gstr9: "Annual Return", gstr9c: "Annual Reconciliation",
};
const RETURN_DUE_DAY: Record<string, string> = {
  gstr1: "11th", gstr3b: "20th", gstr2b: "14th", gstr9: "31st Dec", gstr9c: "31st Dec",
};

const TDS_SECTIONS = ["192", "194A", "194C", "194H", "194I", "194J", "194N", "194Q"];
const TDS_SECTION_LABELS: Record<string, string> = {
  "192": "192 – Salary", "194A": "194A – Interest", "194C": "194C – Contractor",
  "194H": "194H – Commission", "194I": "194I – Rent", "194J": "194J – Professional",
  "194N": "194N – Cash Withdrawal", "194Q": "194Q – Purchase of Goods",
};

function fmtINR(v: number | string) {
  const n = typeof v === "string" ? parseFloat(v) : v;
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n || 0);
}
function fmtDate(d?: string | Date | null) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}
function getPeriodLabel(period: string) {
  if (/^\d{4}-\d{2}$/.test(period)) {
    const [y, m] = period.split("-");
    return new Date(Number(y), Number(m) - 1, 1).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
  }
  return period;
}
function currentPeriod() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}
function currentFY() {
  const now = new Date();
  return now.getMonth() >= 3
    ? `${now.getFullYear()}-${String(now.getFullYear() + 1).slice(2)}`
    : `${now.getFullYear() - 1}-${String(now.getFullYear()).slice(2)}`;
}

function StatCard({ label, value, sub, icon: Icon, color, trend }: {
  label: string; value: string; sub?: string; icon: any; color: string; trend?: "up" | "down" | "neutral";
}) {
  return (
    <div className="bg-white border rounded-2xl p-4 flex items-start gap-3">
      <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0", color)}>
        <Icon className="w-5 h-5 text-white" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs text-gray-500 font-medium">{label}</p>
        <p className="text-xl font-bold text-gray-900 mt-0.5">{value}</p>
        {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
      </div>
      {trend && (
        <div className={cn("text-xs font-semibold flex items-center gap-0.5", trend === "up" ? "text-green-600" : trend === "down" ? "text-red-500" : "text-gray-400")}>
          {trend === "up" ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const cfg: Record<string, string> = {
    pending: "bg-amber-100 text-amber-700", prepared: "bg-blue-100 text-blue-700",
    filed: "bg-green-100 text-green-700", accepted: "bg-emerald-100 text-emerald-700",
    rejected: "bg-red-100 text-red-700", active: "bg-green-100 text-green-700",
    cancelled: "bg-gray-100 text-gray-500", expired: "bg-red-100 text-red-600",
    available: "bg-green-100 text-green-700", utilized: "bg-blue-100 text-blue-700",
    reversed: "bg-red-100 text-red-700", mismatched: "bg-orange-100 text-orange-700",
    deposited: "bg-emerald-100 text-emerald-700", certificate_issued: "bg-purple-100 text-purple-700",
  };
  return (
    <span className={cn("text-xs font-semibold px-2 py-0.5 rounded-full capitalize", cfg[status] ?? "bg-gray-100 text-gray-600")}>
      {status.replace(/_/g, " ")}
    </span>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────
export default function GSTPage() {
  const { activeCompanyId } = useApp();
  const companyId = activeCompanyId!;
  const [activeTab, setActiveTab] = useState<Tab>("dashboard");

  const TABS: { key: Tab; label: string; icon: any }[] = [
    { key: "dashboard", label: "Dashboard", icon: ShieldCheck },
    { key: "returns",   label: "Returns",   icon: FileText },
    { key: "ledger",    label: "GST Ledger", icon: BookOpen },
    { key: "itc",       label: "ITC Tracker", icon: TrendingUp },
    { key: "eway",      label: "E-Way Bills", icon: Truck },
    { key: "tds",       label: "TDS",        icon: FileBadge },
  ];

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-emerald-600" />
            GST Compliance
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">GST ledger, returns, ITC, E-Way bills & TDS</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b flex gap-1 overflow-x-auto">
        {TABS.map(t => {
          const Icon = t.icon;
          return (
            <button key={t.key} onClick={() => setActiveTab(t.key)}
              className={cn(
                "flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors whitespace-nowrap",
                activeTab === t.key
                  ? "border-emerald-600 text-emerald-700"
                  : "border-transparent text-gray-500 hover:text-gray-700"
              )}>
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {activeTab === "dashboard" && <DashboardTab companyId={companyId} />}
      {activeTab === "returns"   && <ReturnsTab companyId={companyId} />}
      {activeTab === "ledger"    && <LedgerTab companyId={companyId} />}
      {activeTab === "itc"       && <ITCTab companyId={companyId} />}
      {activeTab === "eway"      && <EWayBillsTab companyId={companyId} />}
      {activeTab === "tds"       && <TDSTab companyId={companyId} />}
    </div>
  );
}

// ── Dashboard Tab ─────────────────────────────────────────────────────────
function DashboardTab({ companyId }: { companyId: number }) {
  const { data: dash, isLoading } = useQuery({
    queryKey: ["gst-dashboard", companyId],
    queryFn: async () => {
      const r = await fetch$(API(companyId, "/gst/dashboard"));
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
    staleTime: 30_000,
    refetchInterval: 60_000,
  });

  if (isLoading) return (
    <div className="flex items-center justify-center py-16">
      <Loader2 className="w-6 h-6 animate-spin text-gray-300" />
    </div>
  );

  const score = dash?.complianceScore ?? 0;
  const scoreColor = score >= 80 ? "text-green-600" : score >= 60 ? "text-amber-500" : "text-red-500";
  const scoreBarColor = score >= 80 ? "bg-green-500" : score >= 60 ? "bg-amber-400" : "bg-red-500";

  return (
    <div className="space-y-6">
      {/* Compliance Score */}
      <div className="bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-100 rounded-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-bold text-gray-800">GST Compliance Score</h2>
            <p className="text-sm text-gray-500">Based on pending returns, ITC mismatches & TDS status</p>
          </div>
          <div className={cn("text-5xl font-black", scoreColor)}>{score}<span className="text-lg">/100</span></div>
        </div>
        <div className="w-full bg-white/60 rounded-full h-3">
          <div className={cn("h-3 rounded-full transition-all", scoreBarColor)} style={{ width: `${score}%` }} />
        </div>
        <div className="mt-3 flex flex-wrap gap-2 text-xs">
          {score < 100 && dash?.returns?.pendingCount > 0 && (
            <span className="flex items-center gap-1 bg-amber-100 text-amber-700 px-2 py-1 rounded-full font-medium">
              <AlertTriangle className="w-3 h-3" /> {dash.returns.pendingCount} pending return{dash.returns.pendingCount > 1 ? "s" : ""}
            </span>
          )}
          {dash?.itc?.mismatchCount > 0 && (
            <span className="flex items-center gap-1 bg-orange-100 text-orange-700 px-2 py-1 rounded-full font-medium">
              <AlertTriangle className="w-3 h-3" /> {dash.itc.mismatchCount} ITC mismatch{dash.itc.mismatchCount > 1 ? "es" : ""}
            </span>
          )}
          {dash?.tds?.pendingDeposit > 0 && (
            <span className="flex items-center gap-1 bg-red-100 text-red-700 px-2 py-1 rounded-full font-medium">
              <AlertTriangle className="w-3 h-3" /> TDS deposit pending
            </span>
          )}
          {score === 100 && (
            <span className="flex items-center gap-1 bg-green-100 text-green-700 px-2 py-1 rounded-full font-medium">
              <CheckCircle2 className="w-3 h-3" /> Fully compliant
            </span>
          )}
        </div>
      </div>

      {/* GST Payable Summary */}
      <div>
        <h3 className="text-sm font-semibold text-gray-500 mb-3 uppercase tracking-wide">GST Position</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <StatCard label="Output Tax Liability" value={fmtINR(dash?.outputTax ?? 0)} sub="From all sales" icon={ArrowUpRight} color="bg-red-500" />
          <StatCard label="Input Tax Credit" value={fmtINR(dash?.inputTax ?? 0)} sub="From purchases" icon={ArrowDownRight} color="bg-green-600" />
          <StatCard label="Net GST Payable" value={fmtINR(dash?.gstPayable ?? 0)} sub="Output – ITC" icon={BadgeIndianRupee} color="bg-orange-500" />
          <StatCard label="ITC Available" value={fmtINR(dash?.itc?.available ?? 0)} sub={`${dash?.itc?.totalEntries ?? 0} entries`} icon={TrendingUp} color="bg-blue-600" />
        </div>
      </div>

      {/* Returns + E-Way + TDS summary */}
      <div className="grid md:grid-cols-3 gap-4">
        {/* Pending Returns */}
        <div className="bg-white border rounded-2xl p-4">
          <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
            <FileText className="w-4 h-4 text-blue-500" /> Pending Returns
          </h3>
          {dash?.returns?.pending?.length === 0 ? (
            <div className="text-center py-4">
              <CheckCircle2 className="w-8 h-8 mx-auto text-green-400 mb-1" />
              <p className="text-xs text-gray-400">All returns filed</p>
            </div>
          ) : (
            <div className="space-y-2">
              {(dash?.returns?.pending ?? []).slice(0, 4).map((r: any) => (
                <div key={r.id} className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-gray-700">{RETURN_LABELS[r.returnType] ?? r.returnType}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-gray-400">{getPeriodLabel(r.period)}</span>
                    {r.dueDate && (
                      <span className={cn("text-xs", new Date(r.dueDate) < new Date() ? "text-red-500 font-bold" : "text-gray-500")}>
                        Due {fmtDate(r.dueDate)}
                      </span>
                    )}
                  </div>
                </div>
              ))}
              {dash?.returns?.pendingCount > 4 && (
                <p className="text-xs text-gray-400 text-center">+{dash.returns.pendingCount - 4} more pending</p>
              )}
            </div>
          )}
        </div>

        {/* E-Way Bills */}
        <div className="bg-white border rounded-2xl p-4">
          <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
            <Truck className="w-4 h-4 text-purple-500" /> E-Way Bills
          </h3>
          <div className="space-y-2">
            {[
              { label: "Active", val: dash?.eWayBills?.active ?? 0, color: "text-green-600" },
              { label: "Expired", val: dash?.eWayBills?.expired ?? 0, color: "text-red-500" },
              { label: "Cancelled", val: dash?.eWayBills?.cancelled ?? 0, color: "text-gray-400" },
              { label: "Total", val: dash?.eWayBills?.total ?? 0, color: "text-gray-700 font-bold" },
            ].map(item => (
              <div key={item.label} className="flex items-center justify-between text-sm">
                <span className="text-gray-500">{item.label}</span>
                <span className={item.color}>{item.val}</span>
              </div>
            ))}
          </div>
        </div>

        {/* TDS Summary */}
        <div className="bg-white border rounded-2xl p-4">
          <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
            <FileBadge className="w-4 h-4 text-orange-500" /> TDS ({currentFY()})
          </h3>
          <div className="space-y-2">
            {[
              { label: "Total Deducted", val: fmtINR(dash?.tds?.totalDeducted ?? 0), color: "text-gray-700" },
              { label: "Deposited", val: fmtINR(dash?.tds?.totalDeposited ?? 0), color: "text-green-600" },
              { label: "Pending Deposit", val: fmtINR(dash?.tds?.pendingDeposit ?? 0), color: dash?.tds?.pendingDeposit > 0 ? "text-red-500 font-bold" : "text-gray-400" },
              { label: "Pending Certs", val: dash?.tds?.pendingCertificates ?? 0, color: "text-orange-500" },
            ].map(item => (
              <div key={item.label} className="flex items-center justify-between text-sm">
                <span className="text-gray-500">{item.label}</span>
                <span className={item.color}>{item.val}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Returns Tab ────────────────────────────────────────────────────────────
function ReturnsTab({ companyId }: { companyId: number }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [showDialog, setShowDialog] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState<any>({
    returnType: "gstr3b", period: currentPeriod(), periodType: "monthly",
    status: "pending", totalTaxableValue: "", totalCgst: "", totalSgst: "", totalIgst: "",
    itcClaimed: "", taxPaid: "", lateFee: "", interest: "", arn: "", notes: "",
  });

  const { data: returns = [], isLoading } = useQuery({
    queryKey: ["gst-returns", companyId],
    queryFn: async () => {
      const r = await fetch$(API(companyId, "/gst/returns"));
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (data: any) => {
      const url = editing ? API(companyId, `/gst/returns/${editing.id}`) : API(companyId, "/gst/returns");
      const r = await fetch$(url, { method: editing ? "PATCH" : "POST", body: JSON.stringify(data) });
      if (!r.ok) throw new Error(await r.text());
      return r.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["gst-returns", companyId] });
      qc.invalidateQueries({ queryKey: ["gst-dashboard", companyId] });
      setShowDialog(false); setEditing(null);
      toast({ title: editing ? "Return updated" : "Return added" });
    },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await fetch$(API(companyId, `/gst/returns/${id}`), { method: "DELETE" });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["gst-returns", companyId] });
      toast({ title: "Return deleted" });
    },
  });

  const markFiled = useMutation({
    mutationFn: async ({ id, arn }: { id: number; arn: string }) => {
      const r = await fetch$(API(companyId, `/gst/returns/${id}`), {
        method: "PATCH", body: JSON.stringify({ status: "filed", filedDate: new Date().toISOString(), arn }),
      });
      if (!r.ok) throw new Error(await r.text());
      return r.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["gst-returns", companyId] });
      qc.invalidateQueries({ queryKey: ["gst-dashboard", companyId] });
      toast({ title: "Return marked as filed" });
    },
  });

  function openCreate() {
    setEditing(null);
    setForm({ returnType: "gstr3b", period: currentPeriod(), periodType: "monthly", status: "pending", totalTaxableValue: "", totalCgst: "", totalSgst: "", totalIgst: "", itcClaimed: "", taxPaid: "", lateFee: "", interest: "", arn: "", notes: "" });
    setShowDialog(true);
  }

  function openEdit(r: any) {
    setEditing(r);
    setForm({ ...r });
    setShowDialog(true);
  }

  // Group by return type
  const byType = RETURN_TYPES.reduce((acc, t) => {
    acc[t] = returns.filter((r: any) => r.returnType === t);
    return acc;
  }, {} as Record<string, any[]>);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-800">GST Returns</h2>
        <Button onClick={openCreate} size="sm" className="bg-emerald-600 hover:bg-emerald-700">
          <Plus className="w-4 h-4 mr-1" /> Add Return
        </Button>
      </div>

      {/* Return type cards */}
      <div className="grid md:grid-cols-2 gap-4">
        {RETURN_TYPES.map(rt => {
          const rows = byType[rt] ?? [];
          const pending = rows.filter((r: any) => r.status === "pending");
          const filed = rows.filter((r: any) => r.status === "filed" || r.status === "accepted");
          return (
            <div key={rt} className="bg-white border rounded-2xl overflow-hidden">
              <div className="px-4 py-3 border-b bg-gray-50 flex items-center justify-between">
                <div>
                  <p className="font-bold text-sm text-gray-800">{RETURN_LABELS[rt]}</p>
                  <p className="text-xs text-gray-500">{RETURN_DESC[rt]} · Due: {RETURN_DUE_DAY[rt]}</p>
                </div>
                <div className="flex gap-2 text-xs">
                  {pending.length > 0 && <span className="bg-amber-100 text-amber-700 font-semibold px-2 py-0.5 rounded-full">{pending.length} pending</span>}
                  <span className="bg-green-100 text-green-700 font-semibold px-2 py-0.5 rounded-full">{filed.length} filed</span>
                </div>
              </div>
              <div className="divide-y">
                {rows.length === 0 ? (
                  <p className="text-xs text-center text-gray-300 py-4">No records</p>
                ) : rows.slice(0, 3).map((r: any) => (
                  <div key={r.id} className="px-4 py-2.5 flex items-center justify-between hover:bg-gray-50 group">
                    <div className="flex items-center gap-3">
                      <StatusBadge status={r.status} />
                      <div>
                        <p className="text-xs font-medium text-gray-700">{getPeriodLabel(r.period)}</p>
                        {r.arn && <p className="text-[10px] text-gray-400">ARN: {r.arn}</p>}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {parseFloat(r.taxPaid) > 0 && <span className="text-xs text-gray-600 font-medium">{fmtINR(r.taxPaid)}</span>}
                      {r.status === "pending" && (
                        <Button size="sm" variant="outline" className="h-6 text-[10px] px-2"
                          onClick={() => {
                            const arn = prompt("Enter ARN (Acknowledgement Reference Number):");
                            if (arn) markFiled.mutate({ id: r.id, arn });
                          }}>
                          Mark Filed
                        </Button>
                      )}
                      <Button size="sm" variant="ghost" className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100" onClick={() => openEdit(r)}>
                        <Pencil className="w-3 h-3" />
                      </Button>
                      <Button size="sm" variant="ghost" className="h-6 w-6 p-0 text-red-400 opacity-0 group-hover:opacity-100" onClick={() => deleteMutation.mutate(r.id)}>
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Add/Edit Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Return" : "Add GST Return"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Return Type</Label>
                <Select value={form.returnType} onValueChange={v => setForm({ ...form, returnType: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {RETURN_TYPES.map(t => <SelectItem key={t} value={t}>{RETURN_LABELS[t]}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Period (YYYY-MM)</Label>
                <Input value={form.period} onChange={e => setForm({ ...form, period: e.target.value })} placeholder="2025-03" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Status</Label>
                <Select value={form.status} onValueChange={v => setForm({ ...form, status: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {["pending", "prepared", "filed", "accepted", "rejected"].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Due Date</Label>
                <Input type="date" value={form.dueDate ? form.dueDate.slice(0, 10) : ""} onChange={e => setForm({ ...form, dueDate: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Total Taxable Value (₹)</Label>
                <Input type="number" value={form.totalTaxableValue} onChange={e => setForm({ ...form, totalTaxableValue: e.target.value })} />
              </div>
              <div>
                <Label>Tax Paid (₹)</Label>
                <Input type="number" value={form.taxPaid} onChange={e => setForm({ ...form, taxPaid: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <Label>CGST (₹)</Label>
                <Input type="number" value={form.totalCgst} onChange={e => setForm({ ...form, totalCgst: e.target.value })} />
              </div>
              <div>
                <Label>SGST (₹)</Label>
                <Input type="number" value={form.totalSgst} onChange={e => setForm({ ...form, totalSgst: e.target.value })} />
              </div>
              <div>
                <Label>IGST (₹)</Label>
                <Input type="number" value={form.totalIgst} onChange={e => setForm({ ...form, totalIgst: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <Label>ITC Claimed (₹)</Label>
                <Input type="number" value={form.itcClaimed} onChange={e => setForm({ ...form, itcClaimed: e.target.value })} />
              </div>
              <div>
                <Label>Late Fee (₹)</Label>
                <Input type="number" value={form.lateFee} onChange={e => setForm({ ...form, lateFee: e.target.value })} />
              </div>
              <div>
                <Label>Interest (₹)</Label>
                <Input type="number" value={form.interest} onChange={e => setForm({ ...form, interest: e.target.value })} />
              </div>
            </div>
            <div>
              <Label>ARN (if filed)</Label>
              <Input value={form.arn ?? ""} onChange={e => setForm({ ...form, arn: e.target.value })} placeholder="Acknowledgement Reference Number" />
            </div>
            <div>
              <Label>Notes</Label>
              <Input value={form.notes ?? ""} onChange={e => setForm({ ...form, notes: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)}>Cancel</Button>
            <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={() => saveMutation.mutate(form)} disabled={saveMutation.isPending}>
              {saveMutation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
              {editing ? "Update" : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ── GST Ledger Tab ────────────────────────────────────────────────────────
function LedgerTab({ companyId }: { companyId: number }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [showDialog, setShowDialog] = useState(false);
  const [form, setForm] = useState<any>({ ledgerType: "credit", taxType: "cgst", entryType: "credit", amount: "", period: currentPeriod(), description: "" });

  const { data: entries = [], isLoading } = useQuery({
    queryKey: ["gst-ledger", companyId],
    queryFn: async () => {
      const r = await fetch$(API(companyId, "/gst/ledger"));
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (data: any) => {
      const r = await fetch$(API(companyId, "/gst/ledger"), { method: "POST", body: JSON.stringify(data) });
      if (!r.ok) throw new Error(await r.text());
      return r.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["gst-ledger", companyId] });
      qc.invalidateQueries({ queryKey: ["gst-dashboard", companyId] });
      setShowDialog(false);
      toast({ title: "Entry added" });
    },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  // Summary by ledger type
  const summary = entries.reduce((acc: any, e: any) => {
    const key = e.ledgerType;
    if (!acc[key]) acc[key] = 0;
    acc[key] += e.entryType === "credit" ? parseFloat(e.amount) : -parseFloat(e.amount);
    return acc;
  }, {});

  const LEDGER_COLORS: Record<string, string> = { cash: "bg-blue-100 text-blue-700", credit: "bg-green-100 text-green-700", liability: "bg-red-100 text-red-700" };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-800">Electronic GST Ledger</h2>
        <Button onClick={() => setShowDialog(true)} size="sm" className="bg-emerald-600 hover:bg-emerald-700">
          <Plus className="w-4 h-4 mr-1" /> Add Entry
        </Button>
      </div>

      {/* Ledger summary */}
      <div className="grid grid-cols-3 gap-3">
        {["cash", "credit", "liability"].map(lt => (
          <div key={lt} className={cn("rounded-2xl p-4 text-center capitalize font-semibold", LEDGER_COLORS[lt] + " bg-opacity-30 border")}>
            <p className="text-xs mb-1 capitalize">{lt} Ledger</p>
            <p className="text-2xl font-black">{fmtINR(summary[lt] ?? 0)}</p>
          </div>
        ))}
      </div>

      {/* Entries table */}
      <div className="bg-white border rounded-2xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              {["Date", "Ledger", "Tax Type", "Type", "Reference", "Period", "Amount"].map(h => (
                <th key={h} className="p-3 text-left text-xs font-semibold text-gray-500">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {entries.length === 0 ? (
              <tr><td colSpan={7} className="text-center py-10 text-gray-300 text-sm">No ledger entries yet</td></tr>
            ) : entries.map((e: any) => (
              <tr key={e.id} className="border-t hover:bg-gray-50">
                <td className="p-3 text-xs text-gray-500">{fmtDate(e.entryDate)}</td>
                <td className="p-3"><span className={cn("text-xs font-semibold px-2 py-0.5 rounded-full capitalize", LEDGER_COLORS[e.ledgerType])}>{e.ledgerType}</span></td>
                <td className="p-3 text-xs font-semibold uppercase text-gray-600">{e.taxType}</td>
                <td className="p-3"><StatusBadge status={e.entryType} /></td>
                <td className="p-3 text-xs text-gray-500">{e.referenceNumber ?? "—"}</td>
                <td className="p-3 text-xs text-gray-500">{e.period}</td>
                <td className="p-3 text-xs font-bold text-gray-800">{fmtINR(e.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Add Ledger Entry</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-2">
              <div>
                <Label>Ledger Type</Label>
                <Select value={form.ledgerType} onValueChange={v => setForm({ ...form, ledgerType: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {["cash", "credit", "liability"].map(t => <SelectItem key={t} value={t} className="capitalize">{t}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Tax Type</Label>
                <Select value={form.taxType} onValueChange={v => setForm({ ...form, taxType: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {["cgst", "sgst", "igst", "cess"].map(t => <SelectItem key={t} value={t} className="uppercase">{t.toUpperCase()}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Entry Type</Label>
                <Select value={form.entryType} onValueChange={v => setForm({ ...form, entryType: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="credit">Credit</SelectItem>
                    <SelectItem value="debit">Debit</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label>Amount (₹)</Label>
                <Input type="number" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} />
              </div>
              <div>
                <Label>Period (YYYY-MM)</Label>
                <Input value={form.period} onChange={e => setForm({ ...form, period: e.target.value })} />
              </div>
            </div>
            <div>
              <Label>Reference Number</Label>
              <Input value={form.referenceNumber ?? ""} onChange={e => setForm({ ...form, referenceNumber: e.target.value })} placeholder="Invoice / Payment ref" />
            </div>
            <div>
              <Label>Description</Label>
              <Input value={form.description ?? ""} onChange={e => setForm({ ...form, description: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)}>Cancel</Button>
            <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={() => saveMutation.mutate(form)} disabled={saveMutation.isPending}>
              {saveMutation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null} Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ── ITC Tracker Tab ───────────────────────────────────────────────────────
function ITCTab({ companyId }: { companyId: number }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [showDialog, setShowDialog] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState<any>({
    supplierName: "", supplierGstin: "", invoiceNumber: "", invoiceDate: "", period: currentPeriod(),
    taxableAmount: "", cgst: "", sgst: "", igst: "", cess: "0", status: "pending", notes: "",
  });

  const { data: entries = [], isLoading } = useQuery({
    queryKey: ["gst-itc", companyId],
    queryFn: async () => {
      const r = await fetch$(API(companyId, "/gst/itc"));
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (data: any) => {
      const url = editing ? API(companyId, `/gst/itc/${editing.id}`) : API(companyId, "/gst/itc");
      const r = await fetch$(url, { method: editing ? "PATCH" : "POST", body: JSON.stringify(data) });
      if (!r.ok) throw new Error(await r.text());
      return r.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["gst-itc", companyId] });
      qc.invalidateQueries({ queryKey: ["gst-dashboard", companyId] });
      setShowDialog(false); setEditing(null);
      toast({ title: editing ? "ITC entry updated" : "ITC entry added" });
    },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await fetch$(API(companyId, `/gst/itc/${id}`), { method: "DELETE" });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["gst-itc", companyId] });
      toast({ title: "ITC entry deleted" });
    },
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: number; status: string }) => {
      const r = await fetch$(API(companyId, `/gst/itc/${id}`), { method: "PATCH", body: JSON.stringify({ status }) });
      if (!r.ok) throw new Error(await r.text());
      return r.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["gst-itc", companyId] }),
  });

  // Summary
  const summary = entries.reduce((acc: any, e: any) => {
    acc.total += parseFloat(e.totalItc || 0);
    acc[e.status] = (acc[e.status] ?? 0) + parseFloat(e.totalItc || 0);
    acc.mismatched += e.matchStatus === "unmatched" ? 1 : 0;
    return acc;
  }, { total: 0, available: 0, utilized: 0, reversed: 0, mismatched: 0 });

  function openEdit(e: any) { setEditing(e); setForm({ ...e }); setShowDialog(true); }
  function openCreate() { setEditing(null); setForm({ supplierName: "", supplierGstin: "", invoiceNumber: "", invoiceDate: "", period: currentPeriod(), taxableAmount: "", cgst: "", sgst: "", igst: "", cess: "0", status: "pending", notes: "" }); setShowDialog(true); }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-800">Input Tax Credit Tracker</h2>
        <Button onClick={openCreate} size="sm" className="bg-emerald-600 hover:bg-emerald-700">
          <Plus className="w-4 h-4 mr-1" /> Add ITC Entry
        </Button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard label="Total ITC" value={fmtINR(summary.total)} icon={TrendingUp} color="bg-blue-600" />
        <StatCard label="Available" value={fmtINR(summary.available)} icon={CheckCircle2} color="bg-green-600" />
        <StatCard label="Utilized" value={fmtINR(summary.utilized)} icon={ArrowUpRight} color="bg-indigo-600" />
        <StatCard label="Reversed/Mismatched" value={fmtINR(summary.reversed)} sub={`${summary.mismatched} unmatched`} icon={AlertTriangle} color="bg-orange-500" />
      </div>

      <div className="bg-white border rounded-2xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              {["Invoice", "Supplier", "Period", "Taxable", "CGST", "SGST", "IGST", "Total ITC", "Status", ""].map(h => (
                <th key={h} className="p-3 text-left text-xs font-semibold text-gray-500">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {entries.length === 0 ? (
              <tr><td colSpan={10} className="text-center py-10 text-gray-300 text-sm">No ITC entries yet</td></tr>
            ) : entries.map((e: any) => (
              <tr key={e.id} className={cn("border-t hover:bg-gray-50", e.matchStatus === "unmatched" && "bg-orange-50/30")}>
                <td className="p-3">
                  <p className="text-xs font-medium text-gray-800">{e.invoiceNumber}</p>
                  <p className="text-[10px] text-gray-400">{fmtDate(e.invoiceDate)}</p>
                </td>
                <td className="p-3">
                  <p className="text-xs font-medium text-gray-700">{e.supplierName}</p>
                  {e.supplierGstin && <p className="text-[10px] text-gray-400">{e.supplierGstin}</p>}
                </td>
                <td className="p-3 text-xs text-gray-500">{e.period}</td>
                <td className="p-3 text-xs font-medium text-gray-700">{fmtINR(e.taxableAmount)}</td>
                <td className="p-3 text-xs text-gray-600">{fmtINR(e.cgst)}</td>
                <td className="p-3 text-xs text-gray-600">{fmtINR(e.sgst)}</td>
                <td className="p-3 text-xs text-gray-600">{fmtINR(e.igst)}</td>
                <td className="p-3 text-xs font-bold text-blue-700">{fmtINR(e.totalItc)}</td>
                <td className="p-3">
                  <Select value={e.status} onValueChange={v => updateStatus.mutate({ id: e.id, status: v })}>
                    <SelectTrigger className="h-6 text-xs w-28"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {["pending", "available", "utilized", "reversed"].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </td>
                <td className="p-3">
                  <div className="flex gap-1">
                    <Button size="sm" variant="ghost" className="h-6 w-6 p-0" onClick={() => openEdit(e)}><Pencil className="w-3 h-3" /></Button>
                    <Button size="sm" variant="ghost" className="h-6 w-6 p-0 text-red-400" onClick={() => deleteMutation.mutate(e.id)}><Trash2 className="w-3 h-3" /></Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing ? "Edit ITC Entry" : "Add ITC Entry"}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Supplier Name *</Label>
                <Input value={form.supplierName} onChange={e => setForm({ ...form, supplierName: e.target.value })} />
              </div>
              <div>
                <Label>Supplier GSTIN</Label>
                <Input value={form.supplierGstin ?? ""} onChange={e => setForm({ ...form, supplierGstin: e.target.value })} placeholder="15-char GSTIN" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Invoice Number *</Label>
                <Input value={form.invoiceNumber} onChange={e => setForm({ ...form, invoiceNumber: e.target.value })} />
              </div>
              <div>
                <Label>Invoice Date *</Label>
                <Input type="date" value={form.invoiceDate ? form.invoiceDate.slice(0, 10) : ""} onChange={e => setForm({ ...form, invoiceDate: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Period (YYYY-MM)</Label>
                <Input value={form.period} onChange={e => setForm({ ...form, period: e.target.value })} />
              </div>
              <div>
                <Label>Taxable Amount (₹) *</Label>
                <Input type="number" value={form.taxableAmount} onChange={e => setForm({ ...form, taxableAmount: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {["cgst", "sgst", "igst", "cess"].map(t => (
                <div key={t}>
                  <Label className="uppercase">{t} (₹)</Label>
                  <Input type="number" value={form[t] ?? ""} onChange={e => setForm({ ...form, [t]: e.target.value })} />
                </div>
              ))}
            </div>
            <div>
              <Label>Status</Label>
              <Select value={form.status} onValueChange={v => setForm({ ...form, status: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["pending", "available", "utilized", "reversed"].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Notes</Label>
              <Input value={form.notes ?? ""} onChange={e => setForm({ ...form, notes: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)}>Cancel</Button>
            <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={() => saveMutation.mutate(form)} disabled={saveMutation.isPending}>
              {saveMutation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
              {editing ? "Update" : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ── E-Way Bills Tab ────────────────────────────────────────────────────────
function EWayBillsTab({ companyId }: { companyId: number }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [showDialog, setShowDialog] = useState(false);
  const [form, setForm] = useState<any>({
    invoiceNumber: "", invoiceDate: "", invoiceValue: "", supplyType: "outward",
    toName: "", toGstin: "", toAddress: "", toState: "", toPincode: "",
    fromName: "", fromState: "",
    transportMode: "road", vehicleNumber: "", approximateDistance: "",
    hsnCode: "", goodsDescription: "", taxableValue: "", cgstRate: "9", sgstRate: "9", igstRate: "0",
  });

  const { data: bills = [], isLoading } = useQuery({
    queryKey: ["gst-eway-bills", companyId],
    queryFn: async () => {
      const r = await fetch$(API(companyId, "/gst/eway-bills"));
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (data: any) => {
      const r = await fetch$(API(companyId, "/gst/eway-bills"), { method: "POST", body: JSON.stringify(data) });
      if (!r.ok) throw new Error(await r.text());
      return r.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["gst-eway-bills", companyId] });
      qc.invalidateQueries({ queryKey: ["gst-dashboard", companyId] });
      setShowDialog(false);
      toast({ title: "E-Way Bill generated" });
    },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const cancelMutation = useMutation({
    mutationFn: async ({ id, reason }: { id: number; reason: string }) => {
      const r = await fetch$(API(companyId, `/gst/eway-bills/${id}/cancel`), { method: "POST", body: JSON.stringify({ reason }) });
      if (!r.ok) throw new Error(await r.text());
      return r.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["gst-eway-bills", companyId] });
      toast({ title: "E-Way Bill cancelled" });
    },
  });

  const summary = bills.reduce((acc: any, b: any) => {
    acc[b.status] = (acc[b.status] ?? 0) + 1;
    acc.total++;
    return acc;
  }, { total: 0 });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-800">E-Way Bills</h2>
        <Button onClick={() => setShowDialog(true)} size="sm" className="bg-emerald-600 hover:bg-emerald-700">
          <Plus className="w-4 h-4 mr-1" /> Generate E-Way Bill
        </Button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard label="Total" value={String(summary.total ?? 0)} icon={Truck} color="bg-indigo-600" />
        <StatCard label="Active" value={String(summary.active ?? 0)} icon={CheckCircle2} color="bg-green-600" />
        <StatCard label="Expired" value={String(summary.expired ?? 0)} icon={Clock} color="bg-red-500" />
        <StatCard label="Cancelled" value={String(summary.cancelled ?? 0)} icon={Ban} color="bg-gray-500" />
      </div>

      <div className="bg-white border rounded-2xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              {["EWB No.", "Invoice", "To Party", "Mode", "Distance", "Valid Till", "Value", "Status", ""].map(h => (
                <th key={h} className="p-3 text-left text-xs font-semibold text-gray-500">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {bills.length === 0 ? (
              <tr><td colSpan={9} className="text-center py-10 text-gray-300 text-sm">No E-Way Bills generated yet</td></tr>
            ) : bills.map((b: any) => (
              <tr key={b.id} className="border-t hover:bg-gray-50">
                <td className="p-3 text-xs font-mono text-gray-700">{b.ewbNumber ?? "—"}</td>
                <td className="p-3">
                  <p className="text-xs font-medium text-gray-800">{b.invoiceNumber}</p>
                  <p className="text-[10px] text-gray-400">{fmtDate(b.invoiceDate)}</p>
                </td>
                <td className="p-3">
                  <p className="text-xs font-medium text-gray-700">{b.toName}</p>
                  {b.toState && <p className="text-[10px] text-gray-400">{b.toState}</p>}
                </td>
                <td className="p-3 text-xs capitalize text-gray-600">{b.transportMode}</td>
                <td className="p-3 text-xs text-gray-600">{b.approximateDistance ? `${b.approximateDistance} km` : "—"}</td>
                <td className="p-3 text-xs text-gray-500">{b.validUpto ? fmtDate(b.validUpto) : "—"}</td>
                <td className="p-3 text-xs font-semibold text-gray-700">{fmtINR(b.invoiceValue)}</td>
                <td className="p-3"><StatusBadge status={b.status} /></td>
                <td className="p-3">
                  {b.status === "active" && (
                    <Button size="sm" variant="outline" className="h-6 text-[10px] px-2 text-red-500 border-red-200"
                      onClick={() => {
                        const reason = prompt("Cancellation reason:");
                        if (reason) cancelMutation.mutate({ id: b.id, reason });
                      }}>
                      Cancel
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Generate E-Way Bill</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Invoice Number *</Label>
                <Input value={form.invoiceNumber} onChange={e => setForm({ ...form, invoiceNumber: e.target.value })} />
              </div>
              <div>
                <Label>Invoice Date *</Label>
                <Input type="date" value={form.invoiceDate} onChange={e => setForm({ ...form, invoiceDate: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Invoice Value (₹) *</Label>
                <Input type="number" value={form.invoiceValue} onChange={e => setForm({ ...form, invoiceValue: e.target.value })} />
              </div>
              <div>
                <Label>Supply Type</Label>
                <Select value={form.supplyType} onValueChange={v => setForm({ ...form, supplyType: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="outward">Outward (Sales)</SelectItem>
                    <SelectItem value="inward">Inward (Purchase)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <p className="text-xs font-semibold text-gray-500 uppercase">To Party</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Name *</Label>
                <Input value={form.toName} onChange={e => setForm({ ...form, toName: e.target.value })} />
              </div>
              <div>
                <Label>GSTIN</Label>
                <Input value={form.toGstin ?? ""} onChange={e => setForm({ ...form, toGstin: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <Label>State</Label>
                <Input value={form.toState ?? ""} onChange={e => setForm({ ...form, toState: e.target.value })} placeholder="Maharashtra" />
              </div>
              <div>
                <Label>Pincode</Label>
                <Input value={form.toPincode ?? ""} onChange={e => setForm({ ...form, toPincode: e.target.value })} />
              </div>
              <div>
                <Label>Address</Label>
                <Input value={form.toAddress ?? ""} onChange={e => setForm({ ...form, toAddress: e.target.value })} />
              </div>
            </div>
            <p className="text-xs font-semibold text-gray-500 uppercase">Transport Details</p>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <Label>Mode</Label>
                <Select value={form.transportMode} onValueChange={v => setForm({ ...form, transportMode: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {["road", "rail", "air", "ship"].map(m => <SelectItem key={m} value={m} className="capitalize">{m}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Vehicle No.</Label>
                <Input value={form.vehicleNumber ?? ""} onChange={e => setForm({ ...form, vehicleNumber: e.target.value })} placeholder="MH01AB1234" />
              </div>
              <div>
                <Label>Distance (km)</Label>
                <Input type="number" value={form.approximateDistance ?? ""} onChange={e => setForm({ ...form, approximateDistance: e.target.value })} />
              </div>
            </div>
            <p className="text-xs font-semibold text-gray-500 uppercase">Goods</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>HSN/SAC Code</Label>
                <Input value={form.hsnCode ?? ""} onChange={e => setForm({ ...form, hsnCode: e.target.value })} />
              </div>
              <div>
                <Label>Description</Label>
                <Input value={form.goodsDescription ?? ""} onChange={e => setForm({ ...form, goodsDescription: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-cols-4 gap-2">
              <div>
                <Label>Taxable Value (₹)</Label>
                <Input type="number" value={form.taxableValue ?? ""} onChange={e => setForm({ ...form, taxableValue: e.target.value })} />
              </div>
              <div>
                <Label>CGST %</Label>
                <Input type="number" value={form.cgstRate} onChange={e => setForm({ ...form, cgstRate: e.target.value })} />
              </div>
              <div>
                <Label>SGST %</Label>
                <Input type="number" value={form.sgstRate} onChange={e => setForm({ ...form, sgstRate: e.target.value })} />
              </div>
              <div>
                <Label>IGST %</Label>
                <Input type="number" value={form.igstRate} onChange={e => setForm({ ...form, igstRate: e.target.value })} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)}>Cancel</Button>
            <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={() => saveMutation.mutate(form)} disabled={saveMutation.isPending}>
              {saveMutation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
              Generate E-Way Bill
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ── TDS Tab ────────────────────────────────────────────────────────────────
function TDSTab({ companyId }: { companyId: number }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [showDialog, setShowDialog] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [showDepositDialog, setShowDepositDialog] = useState<any>(null);
  const [depositForm, setDepositForm] = useState({ challanNumber: "", bsrCode: "", depositedDate: "" });
  const [form, setForm] = useState<any>({
    deducteeName: "", deducteePan: "", deducteeType: "individual",
    section: "194C", paymentNature: "contractor",
    paymentAmount: "", tdsRate: "1", tdsAmount: "",
    surcharge: "0", educationCess: "0", totalDeduction: "", netPayment: "",
    paymentDate: "", financialYear: currentFY(), quarter: "", notes: "",
  });

  const { data: entries = [], isLoading } = useQuery({
    queryKey: ["tds", companyId],
    queryFn: async () => {
      const r = await fetch$(API(companyId, "/tds"));
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (data: any) => {
      const url = editing ? API(companyId, `/tds/${editing.id}`) : API(companyId, "/tds");
      const r = await fetch$(url, { method: editing ? "PATCH" : "POST", body: JSON.stringify(data) });
      if (!r.ok) throw new Error(await r.text());
      return r.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tds", companyId] });
      qc.invalidateQueries({ queryKey: ["gst-dashboard", companyId] });
      setShowDialog(false); setEditing(null);
      toast({ title: editing ? "TDS entry updated" : "TDS entry added" });
    },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await fetch$(API(companyId, `/tds/${id}`), { method: "DELETE" });
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["tds", companyId] }); toast({ title: "TDS entry deleted" }); },
  });

  const depositMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: any }) => {
      const r = await fetch$(API(companyId, `/tds/${id}/deposit`), { method: "POST", body: JSON.stringify(data) });
      if (!r.ok) throw new Error(await r.text());
      return r.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tds", companyId] });
      qc.invalidateQueries({ queryKey: ["gst-dashboard", companyId] });
      setShowDepositDialog(null);
      toast({ title: "TDS deposit recorded" });
    },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  // Auto-calc TDS amount
  function calcTds(pa: string, rate: string) {
    const tds = (parseFloat(pa || "0") * parseFloat(rate || "0") / 100);
    setForm((f: any) => ({ ...f, tdsAmount: tds.toFixed(2), netPayment: (parseFloat(pa || "0") - tds).toFixed(2) }));
  }

  const summary = entries.reduce((acc: any, e: any) => {
    acc.total += parseFloat(e.totalDeduction || 0);
    acc.deposited += e.status === "deposited" || e.status === "certificate_issued" ? parseFloat(e.totalDeduction || 0) : 0;
    acc.pending += e.status === "pending" ? parseFloat(e.totalDeduction || 0) : 0;
    return acc;
  }, { total: 0, deposited: 0, pending: 0 });

  function openCreate() { setEditing(null); setForm({ deducteeName: "", deducteePan: "", deducteeType: "individual", section: "194C", paymentNature: "contractor", paymentAmount: "", tdsRate: "1", tdsAmount: "", surcharge: "0", educationCess: "0", totalDeduction: "", netPayment: "", paymentDate: "", financialYear: currentFY(), quarter: "", notes: "" }); setShowDialog(true); }
  function openEdit(e: any) { setEditing(e); setForm({ ...e }); setShowDialog(true); }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-800">TDS Management</h2>
        <Button onClick={openCreate} size="sm" className="bg-emerald-600 hover:bg-emerald-700">
          <Plus className="w-4 h-4 mr-1" /> Add TDS Entry
        </Button>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <StatCard label="Total Deducted" value={fmtINR(summary.total)} icon={FileBadge} color="bg-indigo-600" />
        <StatCard label="Deposited" value={fmtINR(summary.deposited)} icon={FileCheck2} color="bg-green-600" />
        <StatCard label="Pending Deposit" value={fmtINR(summary.pending)} icon={AlertTriangle} color={summary.pending > 0 ? "bg-red-500" : "bg-gray-400"} />
      </div>

      <div className="bg-white border rounded-2xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              {["Deductee", "Section", "Payment", "TDS Rate", "TDS Amount", "Net Payment", "Due Date", "Status", ""].map(h => (
                <th key={h} className="p-3 text-left text-xs font-semibold text-gray-500">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {entries.length === 0 ? (
              <tr><td colSpan={9} className="text-center py-10 text-gray-300 text-sm">No TDS entries yet</td></tr>
            ) : entries.map((e: any) => (
              <tr key={e.id} className={cn("border-t hover:bg-gray-50", e.status === "pending" && parseFloat(e.totalDeduction) > 0 && "bg-red-50/20")}>
                <td className="p-3">
                  <p className="text-xs font-medium text-gray-800">{e.deducteeName}</p>
                  {e.deducteePan && <p className="text-[10px] text-gray-400 font-mono">{e.deducteePan}</p>}
                </td>
                <td className="p-3">
                  <p className="text-xs font-semibold text-gray-700">Sec {e.section}</p>
                  <p className="text-[10px] text-gray-400 capitalize">{e.paymentNature}</p>
                </td>
                <td className="p-3 text-xs text-gray-700 font-medium">{fmtINR(e.paymentAmount)}</td>
                <td className="p-3 text-xs text-gray-600">{e.tdsRate}%</td>
                <td className="p-3 text-xs font-bold text-red-700">{fmtINR(e.tdsAmount)}</td>
                <td className="p-3 text-xs font-medium text-green-700">{fmtINR(e.netPayment)}</td>
                <td className="p-3 text-xs text-gray-500">{e.dueDate ? fmtDate(e.dueDate) : "—"}</td>
                <td className="p-3"><StatusBadge status={e.status} /></td>
                <td className="p-3">
                  <div className="flex gap-1">
                    {e.status === "pending" && (
                      <Button size="sm" variant="outline" className="h-6 text-[10px] px-2"
                        onClick={() => { setShowDepositDialog(e); setDepositForm({ challanNumber: "", bsrCode: "", depositedDate: "" }); }}>
                        Deposit
                      </Button>
                    )}
                    <Button size="sm" variant="ghost" className="h-6 w-6 p-0" onClick={() => openEdit(e)}><Pencil className="w-3 h-3" /></Button>
                    <Button size="sm" variant="ghost" className="h-6 w-6 p-0 text-red-400" onClick={() => deleteMutation.mutate(e.id)}><Trash2 className="w-3 h-3" /></Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add/Edit Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing ? "Edit TDS Entry" : "Add TDS Entry"}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Deductee Name *</Label>
                <Input value={form.deducteeName} onChange={e => setForm({ ...form, deducteeName: e.target.value })} />
              </div>
              <div>
                <Label>PAN</Label>
                <Input value={form.deducteePan ?? ""} onChange={e => setForm({ ...form, deducteePan: e.target.value.toUpperCase() })} placeholder="ABCDE1234F" maxLength={10} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>TDS Section</Label>
                <Select value={form.section} onValueChange={v => setForm({ ...form, section: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {TDS_SECTIONS.map(s => <SelectItem key={s} value={s}>{TDS_SECTION_LABELS[s] ?? s}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Payment Nature</Label>
                <Input value={form.paymentNature} onChange={e => setForm({ ...form, paymentNature: e.target.value })} placeholder="contractor, salary, rent..." />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Payment Amount (₹) *</Label>
                <Input type="number" value={form.paymentAmount}
                  onChange={e => { setForm({ ...form, paymentAmount: e.target.value }); calcTds(e.target.value, form.tdsRate); }} />
              </div>
              <div>
                <Label>TDS Rate (%)</Label>
                <Input type="number" step="0.01" value={form.tdsRate}
                  onChange={e => { setForm({ ...form, tdsRate: e.target.value }); calcTds(form.paymentAmount, e.target.value); }} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>TDS Amount (₹)</Label>
                <Input type="number" value={form.tdsAmount} onChange={e => setForm({ ...form, tdsAmount: e.target.value })} className="bg-gray-50" />
              </div>
              <div>
                <Label>Net Payment (₹)</Label>
                <Input type="number" value={form.netPayment} onChange={e => setForm({ ...form, netPayment: e.target.value })} className="bg-gray-50" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Payment Date *</Label>
                <Input type="date" value={form.paymentDate ? form.paymentDate.slice(0, 10) : ""} onChange={e => setForm({ ...form, paymentDate: e.target.value })} />
              </div>
              <div>
                <Label>Financial Year</Label>
                <Input value={form.financialYear} onChange={e => setForm({ ...form, financialYear: e.target.value })} placeholder="2024-25" />
              </div>
            </div>
            <div>
              <Label>Notes</Label>
              <Input value={form.notes ?? ""} onChange={e => setForm({ ...form, notes: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)}>Cancel</Button>
            <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={() => saveMutation.mutate(form)} disabled={saveMutation.isPending}>
              {saveMutation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
              {editing ? "Update" : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Deposit Dialog */}
      <Dialog open={!!showDepositDialog} onOpenChange={() => setShowDepositDialog(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Record TDS Deposit</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Challan Number (ITNS 281)</Label>
              <Input value={depositForm.challanNumber} onChange={e => setDepositForm({ ...depositForm, challanNumber: e.target.value })} />
            </div>
            <div>
              <Label>BSR Code</Label>
              <Input value={depositForm.bsrCode} onChange={e => setDepositForm({ ...depositForm, bsrCode: e.target.value })} placeholder="7-digit bank code" />
            </div>
            <div>
              <Label>Deposit Date</Label>
              <Input type="date" value={depositForm.depositedDate} onChange={e => setDepositForm({ ...depositForm, depositedDate: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDepositDialog(null)}>Cancel</Button>
            <Button className="bg-emerald-600 hover:bg-emerald-700"
              onClick={() => depositMutation.mutate({ id: showDepositDialog.id, data: depositForm })}
              disabled={depositMutation.isPending}>
              {depositMutation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
              Record Deposit
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

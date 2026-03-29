import { useState } from "react";
import { useApp } from "@/context/AppContext";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatCurrency } from "@/lib/utils";
import { TrendingUp, TrendingDown, DollarSign, BarChart3 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useQuery } from "@tanstack/react-query";

function useProfitLoss(companyId: number | null, from?: string, to?: string) {
  return useQuery({
    queryKey: ["profit-loss", companyId, from, to],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (from) params.set("from", from);
      if (to) params.set("to", to);
      const res = await fetch(`/api/companies/${companyId}/reports/profit-loss?${params}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch P&L");
      return res.json();
    },
    enabled: !!companyId,
  });
}

function SimpleBarChart({ data }: { data: any[] }) {
  const maxVal = Math.max(...data.map(m => Math.max(m.income, m.expense)), 1);
  return (
    <div className="space-y-2">
      {data.map(m => (
        <div key={m.period} className="space-y-1">
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>{m.period}</span>
            <span className={m.net >= 0 ? "text-green-600" : "text-red-600"}>{formatCurrency(m.net)}</span>
          </div>
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <span className="text-xs text-green-600 w-14">Income</span>
              <div className="flex-1 bg-secondary rounded-full h-1.5">
                <div className="h-1.5 rounded-full bg-green-500" style={{ width: `${(m.income / maxVal) * 100}%` }} />
              </div>
              <span className="text-xs w-20 text-right">{formatCurrency(m.income)}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-red-600 w-14">Expense</span>
              <div className="flex-1 bg-secondary rounded-full h-1.5">
                <div className="h-1.5 rounded-full bg-red-500" style={{ width: `${(m.expense / maxVal) * 100}%` }} />
              </div>
              <span className="text-xs w-20 text-right">{formatCurrency(m.expense)}</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function ProfitLossPage() {
  const { activeCompanyId } = useApp();
  const [from, setFrom] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-01-01`;
  });
  const [to, setTo] = useState(() => new Date().toISOString().split("T")[0]);

  const { data: pl, isLoading } = useProfitLoss(activeCompanyId, from, to);

  return (
    <div className="space-y-6">
      <PageHeader title="Profit & Loss" description="Detailed P&L analysis for your business." />

      <div className="bg-card rounded-2xl border border-border/50 shadow-sm p-4">
        <div className="flex flex-wrap gap-3 items-end">
          <div>
            <Label className="text-xs text-muted-foreground mb-1 block">From</Label>
            <Input type="date" className="h-10 rounded-xl w-36" value={from} onChange={(e) => setFrom(e.target.value)} />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground mb-1 block">To</Label>
            <Input type="date" className="h-10 rounded-xl w-36" value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
        </div>
      </div>

      {isLoading ? (
        <Skeleton className="h-64 w-full rounded-2xl" />
      ) : pl ? (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-green-50 rounded-2xl border border-green-100 p-5">
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp className="w-4 h-4 text-green-600" />
                <p className="text-xs font-semibold text-green-600 uppercase tracking-wider">Total Income</p>
              </div>
              <p className="text-2xl font-bold text-green-700">{formatCurrency(pl.totalIncome)}</p>
            </div>
            <div className="bg-red-50 rounded-2xl border border-red-100 p-5">
              <div className="flex items-center gap-2 mb-2">
                <TrendingDown className="w-4 h-4 text-red-600" />
                <p className="text-xs font-semibold text-red-600 uppercase tracking-wider">Total Expenses</p>
              </div>
              <p className="text-2xl font-bold text-red-700">{formatCurrency(pl.totalExpenses)}</p>
            </div>
            <div className={`rounded-2xl border p-5 ${pl.grossProfit >= 0 ? "bg-blue-50 border-blue-100" : "bg-orange-50 border-orange-100"}`}>
              <div className="flex items-center gap-2 mb-2">
                <DollarSign className="w-4 h-4 text-blue-600" />
                <p className="text-xs font-semibold text-blue-600 uppercase tracking-wider">Gross Profit</p>
              </div>
              <p className={`text-2xl font-bold ${pl.grossProfit >= 0 ? "text-blue-700" : "text-orange-700"}`}>
                {formatCurrency(pl.grossProfit)}
              </p>
            </div>
            <div className="bg-purple-50 rounded-2xl border border-purple-100 p-5">
              <div className="flex items-center gap-2 mb-2">
                <BarChart3 className="w-4 h-4 text-purple-600" />
                <p className="text-xs font-semibold text-purple-600 uppercase tracking-wider">Profit Margin</p>
              </div>
              <p className="text-2xl font-bold text-purple-700">
                {pl.totalIncome > 0 ? `${Math.round((pl.grossProfit / pl.totalIncome) * 100)}%` : "N/A"}
              </p>
            </div>
          </div>

          {pl.monthly?.length > 0 && (
            <div className="bg-card rounded-2xl border border-border/50 shadow-sm p-6">
              <h3 className="font-semibold text-base mb-4">Monthly Breakdown</h3>
              <SimpleBarChart data={pl.monthly} />
            </div>
          )}
        </>
      ) : null}
    </div>
  );
}

import { useState } from "react";
import { useApp } from "@/context/AppContext";
import { PageHeader } from "@/components/PageHeader";
import { formatCurrency } from "@/lib/utils";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useQuery } from "@tanstack/react-query";

function useStatement(companyId: number | null, year: string) {
  return useQuery({
    queryKey: ["statement", companyId, year],
    queryFn: async () => {
      const params = new URLSearchParams({ year });
      const res = await fetch(`/api/companies/${companyId}/reports/statement?${params}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch statement");
      return res.json();
    },
    enabled: !!companyId,
  });
}

export default function StatementPage() {
  const { activeCompanyId } = useApp();
  const [year, setYear] = useState(String(new Date().getFullYear()));

  const { data: statement, isLoading } = useStatement(activeCompanyId, year);

  const totalIncome = statement?.reduce((sum: number, m: any) => sum + m.income, 0) || 0;
  const totalExpense = statement?.reduce((sum: number, m: any) => sum + m.expense, 0) || 0;
  const totalNet = totalIncome - totalExpense;

  return (
    <div className="space-y-6">
      <PageHeader title="Monthly Statement" description="Monthly income, expense and net summary." />

      <div className="flex items-center gap-4">
        <label className="text-sm font-medium text-muted-foreground">Year:</label>
        <select
          value={year}
          onChange={(e) => setYear(e.target.value)}
          className="h-10 rounded-xl border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {[2022, 2023, 2024, 2025, 2026].map(y => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="bg-green-50 rounded-2xl border border-green-100 p-4">
          <div className="flex items-center gap-2 mb-1">
            <TrendingUp className="w-4 h-4 text-green-600" />
            <p className="text-xs font-medium text-green-600 uppercase tracking-wider">Total Income</p>
          </div>
          <p className="text-2xl font-bold text-green-700">{formatCurrency(totalIncome)}</p>
        </div>
        <div className="bg-red-50 rounded-2xl border border-red-100 p-4">
          <div className="flex items-center gap-2 mb-1">
            <TrendingDown className="w-4 h-4 text-red-600" />
            <p className="text-xs font-medium text-red-600 uppercase tracking-wider">Total Expenses</p>
          </div>
          <p className="text-2xl font-bold text-red-700">{formatCurrency(totalExpense)}</p>
        </div>
        <div className={`rounded-2xl border p-4 ${totalNet >= 0 ? "bg-blue-50 border-blue-100" : "bg-orange-50 border-orange-100"}`}>
          <div className="flex items-center gap-2 mb-1">
            <Minus className="w-4 h-4 text-blue-600" />
            <p className="text-xs font-medium text-blue-600 uppercase tracking-wider">Net Profit/Loss</p>
          </div>
          <p className={`text-2xl font-bold ${totalNet >= 0 ? "text-blue-700" : "text-orange-700"}`}>{formatCurrency(totalNet)}</p>
        </div>
      </div>

      <div className="bg-card rounded-2xl shadow-sm border border-border/50 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-muted-foreground uppercase bg-secondary/50">
              <tr>
                <th className="px-6 py-4 font-semibold">Month</th>
                <th className="px-6 py-4 font-semibold text-right">Income</th>
                <th className="px-6 py-4 font-semibold text-right">Expenses</th>
                <th className="px-6 py-4 font-semibold text-right">Net</th>
                <th className="px-6 py-4 font-semibold">Performance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                Array.from({ length: 12 }).map((_, i) => (
                  <tr key={i}><td colSpan={5} className="p-4"><Skeleton className="h-8 w-full rounded-lg" /></td></tr>
                ))
              ) : statement?.map((m: any) => (
                <tr key={m.month} className="hover:bg-muted/50 transition-colors">
                  <td className="px-6 py-4 font-medium">{m.month}</td>
                  <td className="px-6 py-4 text-right text-green-600 font-medium">{formatCurrency(m.income)}</td>
                  <td className="px-6 py-4 text-right text-red-600 font-medium">{formatCurrency(m.expense)}</td>
                  <td className={`px-6 py-4 text-right font-bold ${m.net >= 0 ? "text-blue-600" : "text-orange-600"}`}>
                    {formatCurrency(m.net)}
                  </td>
                  <td className="px-6 py-4">
                    {m.income > 0 && (
                      <div className="w-full bg-secondary rounded-full h-2 max-w-[120px]">
                        <div
                          className={`h-2 rounded-full ${m.net >= 0 ? "bg-green-500" : "bg-red-500"}`}
                          style={{ width: `${Math.min(100, m.income > 0 ? ((m.income - m.expense) / m.income) * 100 + 50 : 0)}%` }}
                        />
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-secondary/30">
              <tr className="font-bold">
                <td className="px-6 py-4">Total</td>
                <td className="px-6 py-4 text-right text-green-600">{formatCurrency(totalIncome)}</td>
                <td className="px-6 py-4 text-right text-red-600">{formatCurrency(totalExpense)}</td>
                <td className={`px-6 py-4 text-right ${totalNet >= 0 ? "text-blue-600" : "text-orange-600"}`}>{formatCurrency(totalNet)}</td>
                <td className="px-6 py-4" />
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}

import { useApp } from "@/context/AppContext";
import { PageHeader } from "@/components/PageHeader";
import { formatCurrency } from "@/lib/utils";
import { Building2, TrendingDown } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useQuery } from "@tanstack/react-query";

function useExpenseBySupplier(companyId: number | null) {
  return useQuery({
    queryKey: ["expense-by-supplier", companyId],
    queryFn: async () => {
      const res = await fetch(`/api/companies/${companyId}/reports/expense-by-supplier`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch expense by supplier");
      return res.json();
    },
    enabled: !!companyId,
  });
}

export default function ExpenseBySupplierPage() {
  const { activeCompanyId } = useApp();
  const { data: suppliers, isLoading } = useExpenseBySupplier(activeCompanyId);

  const totalSpend = suppliers?.reduce((sum: number, s: any) => sum + s.totalSpend, 0) || 0;

  return (
    <div className="space-y-6">
      <PageHeader title="Expense by Supplier" description="Total purchase spend by supplier." />

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-red-50 rounded-2xl border border-red-100 p-4">
          <p className="text-xs font-medium text-red-600 uppercase tracking-wider mb-1">Total Spend</p>
          <p className="text-2xl font-bold text-red-700">{formatCurrency(totalSpend)}</p>
        </div>
        <div className="bg-orange-50 rounded-2xl border border-orange-100 p-4">
          <p className="text-xs font-medium text-orange-600 uppercase tracking-wider mb-1">Total Suppliers</p>
          <p className="text-2xl font-bold text-orange-700">{suppliers?.length || 0}</p>
        </div>
      </div>

      <div className="bg-card rounded-2xl shadow-sm border border-border/50 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-muted-foreground uppercase bg-secondary/50">
              <tr>
                <th className="px-6 py-4 font-semibold">Rank</th>
                <th className="px-6 py-4 font-semibold">Supplier</th>
                <th className="px-6 py-4 font-semibold">Purchases</th>
                <th className="px-6 py-4 font-semibold text-right">Total Spend</th>
                <th className="px-6 py-4 font-semibold">Share</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}><td colSpan={5} className="p-4"><Skeleton className="h-10 w-full rounded-lg" /></td></tr>
                ))
              ) : !suppliers?.length ? (
                <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">No supplier data available.</td></tr>
              ) : suppliers?.map((s: any, i: number) => {
                const share = totalSpend > 0 ? (s.totalSpend / totalSpend) * 100 : 0;
                return (
                  <tr key={s.contactId || s.contactName} className="hover:bg-muted/50 transition-colors">
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center justify-center w-7 h-7 rounded-full text-xs font-bold
                        ${i === 0 ? "bg-yellow-100 text-yellow-700" : i === 1 ? "bg-gray-100 text-gray-600" : i === 2 ? "bg-orange-100 text-orange-700" : "bg-secondary text-muted-foreground"}`}>
                        {i + 1}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-orange-100 rounded-lg">
                          <Building2 className="w-4 h-4 text-orange-600" />
                        </div>
                        <span className="font-medium">{s.contactName}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-muted-foreground">{s.count} order{s.count !== 1 ? "s" : ""}</td>
                    <td className="px-6 py-4 text-right font-bold text-red-600">{formatCurrency(s.totalSpend)}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <div className="w-16 bg-secondary rounded-full h-1.5">
                          <div className="h-1.5 rounded-full bg-red-500" style={{ width: `${share}%` }} />
                        </div>
                        <span className="text-xs text-muted-foreground">{share.toFixed(1)}%</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

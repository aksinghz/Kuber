import { useApp } from "@/context/AppContext";
import { PageHeader } from "@/components/PageHeader";
import { formatCurrency } from "@/lib/utils";
import { Users, TrendingUp } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useQuery } from "@tanstack/react-query";

function useIncomeByCustomer(companyId: number | null) {
  return useQuery({
    queryKey: ["income-by-customer", companyId],
    queryFn: async () => {
      const res = await fetch(`/api/companies/${companyId}/reports/income-by-customer`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch income by customer");
      return res.json();
    },
    enabled: !!companyId,
  });
}

export default function IncomeByCustomerPage() {
  const { activeCompanyId } = useApp();
  const { data: customers, isLoading } = useIncomeByCustomer(activeCompanyId);

  const totalIncome = customers?.reduce((sum: number, c: any) => sum + c.totalIncome, 0) || 0;

  return (
    <div className="space-y-6">
      <PageHeader title="Income by Customer" description="Total income received from each customer." />

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-green-50 rounded-2xl border border-green-100 p-4">
          <p className="text-xs font-medium text-green-600 uppercase tracking-wider mb-1">Total Income</p>
          <p className="text-2xl font-bold text-green-700">{formatCurrency(totalIncome)}</p>
        </div>
        <div className="bg-blue-50 rounded-2xl border border-blue-100 p-4">
          <p className="text-xs font-medium text-blue-600 uppercase tracking-wider mb-1">Total Customers</p>
          <p className="text-2xl font-bold text-blue-700">{customers?.length || 0}</p>
        </div>
      </div>

      <div className="bg-card rounded-2xl shadow-sm border border-border/50 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-muted-foreground uppercase bg-secondary/50">
              <tr>
                <th className="px-6 py-4 font-semibold">Rank</th>
                <th className="px-6 py-4 font-semibold">Customer</th>
                <th className="px-6 py-4 font-semibold">Transactions</th>
                <th className="px-6 py-4 font-semibold text-right">Total Income</th>
                <th className="px-6 py-4 font-semibold">Share</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}><td colSpan={5} className="p-4"><Skeleton className="h-10 w-full rounded-lg" /></td></tr>
                ))
              ) : !customers?.length ? (
                <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">No customer income data available.</td></tr>
              ) : customers?.map((c: any, i: number) => {
                const share = totalIncome > 0 ? (c.totalIncome / totalIncome) * 100 : 0;
                return (
                  <tr key={c.contactId || c.contactName} className="hover:bg-muted/50 transition-colors">
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center justify-center w-7 h-7 rounded-full text-xs font-bold
                        ${i === 0 ? "bg-yellow-100 text-yellow-700" : i === 1 ? "bg-gray-100 text-gray-600" : i === 2 ? "bg-orange-100 text-orange-700" : "bg-secondary text-muted-foreground"}`}>
                        {i + 1}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-primary/10 rounded-lg">
                          <Users className="w-4 h-4 text-primary" />
                        </div>
                        <span className="font-medium">{c.contactName}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-muted-foreground">{c.count} txn{c.count !== 1 ? "s" : ""}</td>
                    <td className="px-6 py-4 text-right font-bold text-green-600">{formatCurrency(c.totalIncome)}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <div className="w-16 bg-secondary rounded-full h-1.5">
                          <div className="h-1.5 rounded-full bg-primary" style={{ width: `${share}%` }} />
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

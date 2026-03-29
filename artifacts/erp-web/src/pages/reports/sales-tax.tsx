import { useState } from "react";
import { useApp } from "@/context/AppContext";
import { PageHeader } from "@/components/PageHeader";
import { formatCurrency } from "@/lib/utils";
import { Receipt } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useQuery } from "@tanstack/react-query";

function useSalesTax(companyId: number | null, year: string) {
  return useQuery({
    queryKey: ["sales-tax", companyId, year],
    queryFn: async () => {
      const params = new URLSearchParams({ year });
      const res = await fetch(`/api/companies/${companyId}/reports/sales-tax?${params}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch sales tax");
      return res.json();
    },
    enabled: !!companyId,
  });
}

export default function SalesTaxPage() {
  const { activeCompanyId } = useApp();
  const [year, setYear] = useState(String(new Date().getFullYear()));

  const { data: taxData, isLoading } = useSalesTax(activeCompanyId, year);

  const totalCollected = taxData?.reduce((sum: number, m: any) => sum + m.taxCollected, 0) || 0;
  const totalPaid = taxData?.reduce((sum: number, m: any) => sum + m.taxPaid, 0) || 0;
  const netTax = totalCollected - totalPaid;

  return (
    <div className="space-y-6">
      <PageHeader title="Sales Tax" description="Tax collected from sales vs tax paid on purchases." />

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
            <Receipt className="w-4 h-4 text-green-600" />
            <p className="text-xs font-medium text-green-600 uppercase tracking-wider">Tax Collected</p>
          </div>
          <p className="text-2xl font-bold text-green-700">{formatCurrency(totalCollected)}</p>
          <p className="text-xs text-green-600/70 mt-0.5">From sales & income</p>
        </div>
        <div className="bg-red-50 rounded-2xl border border-red-100 p-4">
          <div className="flex items-center gap-2 mb-1">
            <Receipt className="w-4 h-4 text-red-600" />
            <p className="text-xs font-medium text-red-600 uppercase tracking-wider">Tax Paid</p>
          </div>
          <p className="text-2xl font-bold text-red-700">{formatCurrency(totalPaid)}</p>
          <p className="text-xs text-red-600/70 mt-0.5">On purchases & expenses</p>
        </div>
        <div className={`rounded-2xl border p-4 ${netTax >= 0 ? "bg-orange-50 border-orange-100" : "bg-blue-50 border-blue-100"}`}>
          <div className="flex items-center gap-2 mb-1">
            <Receipt className="w-4 h-4 text-orange-600" />
            <p className="text-xs font-medium text-orange-600 uppercase tracking-wider">Net Tax Payable</p>
          </div>
          <p className={`text-2xl font-bold ${netTax >= 0 ? "text-orange-700" : "text-blue-700"}`}>{formatCurrency(netTax)}</p>
          <p className="text-xs text-orange-600/70 mt-0.5">{netTax >= 0 ? "Payable to govt." : "Refundable"}</p>
        </div>
      </div>

      <div className="bg-card rounded-2xl shadow-sm border border-border/50 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-muted-foreground uppercase bg-secondary/50">
              <tr>
                <th className="px-6 py-4 font-semibold">Period</th>
                <th className="px-6 py-4 font-semibold text-right">Tax Collected</th>
                <th className="px-6 py-4 font-semibold text-right">Tax Paid</th>
                <th className="px-6 py-4 font-semibold text-right">Net Payable</th>
                <th className="px-6 py-4 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i}><td colSpan={5} className="p-4"><Skeleton className="h-8 w-full rounded-lg" /></td></tr>
                ))
              ) : !taxData?.length ? (
                <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">No tax data for {year}.</td></tr>
              ) : taxData?.map((m: any) => (
                <tr key={m.period} className="hover:bg-muted/50 transition-colors">
                  <td className="px-6 py-4 font-medium">{m.period}</td>
                  <td className="px-6 py-4 text-right text-green-600 font-medium">{formatCurrency(m.taxCollected)}</td>
                  <td className="px-6 py-4 text-right text-red-600 font-medium">{formatCurrency(m.taxPaid)}</td>
                  <td className={`px-6 py-4 text-right font-bold ${m.netTax >= 0 ? "text-orange-600" : "text-blue-600"}`}>
                    {formatCurrency(m.netTax)}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${m.netTax >= 0 ? "bg-orange-50 text-orange-700" : "bg-blue-50 text-blue-700"}`}>
                      {m.netTax >= 0 ? "Payable" : "Refund"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

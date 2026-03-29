import { useState } from "react";
import { useApp } from "@/context/AppContext";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatCurrency, formatDate } from "@/lib/utils";
import { TrendingUp, TrendingDown, ArrowLeftRight, Search } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useQuery } from "@tanstack/react-query";

function useTransactions(companyId: number | null, from?: string, to?: string) {
  return useQuery({
    queryKey: ["transactions", companyId, from, to],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (from) params.set("from", from);
      if (to) params.set("to", to);
      const res = await fetch(`/api/companies/${companyId}/reports/transactions?${params}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch transactions");
      return res.json();
    },
    enabled: !!companyId,
  });
}

const TYPE_CONFIG: Record<string, { label: string; icon: any; color: string; amountColor: string }> = {
  income: { label: "Income", icon: TrendingUp, color: "bg-green-50 text-green-700", amountColor: "text-green-600" },
  expense: { label: "Expense", icon: TrendingDown, color: "bg-red-50 text-red-700", amountColor: "text-red-600" },
  transfer: { label: "Transfer", icon: ArrowLeftRight, color: "bg-blue-50 text-blue-700", amountColor: "text-blue-600" },
};

export default function TransactionsPage() {
  const { activeCompanyId } = useApp();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const { data: transactions, isLoading } = useTransactions(activeCompanyId, from || undefined, to || undefined);

  const filtered = searchQuery
    ? transactions?.filter((t: any) =>
        t.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.category?.toLowerCase().includes(searchQuery.toLowerCase()))
    : transactions;

  const totalIncome = filtered?.filter((t: any) => t.type === "income").reduce((sum: number, t: any) => sum + t.amount, 0) || 0;
  const totalExpense = filtered?.filter((t: any) => t.type === "expense").reduce((sum: number, t: any) => sum + t.amount, 0) || 0;

  return (
    <div className="space-y-6">
      <PageHeader title="Transactions" description="View all financial transactions in one place." />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-green-50 rounded-2xl border border-green-100 p-4">
          <p className="text-xs font-medium text-green-600 uppercase tracking-wider">Total Income</p>
          <p className="text-2xl font-bold text-green-700 mt-1">{formatCurrency(totalIncome)}</p>
        </div>
        <div className="bg-red-50 rounded-2xl border border-red-100 p-4">
          <p className="text-xs font-medium text-red-600 uppercase tracking-wider">Total Expenses</p>
          <p className="text-2xl font-bold text-red-700 mt-1">{formatCurrency(totalExpense)}</p>
        </div>
        <div className={`rounded-2xl border p-4 ${totalIncome - totalExpense >= 0 ? "bg-blue-50 border-blue-100" : "bg-orange-50 border-orange-100"}`}>
          <p className="text-xs font-medium text-blue-600 uppercase tracking-wider">Net</p>
          <p className={`text-2xl font-bold mt-1 ${totalIncome - totalExpense >= 0 ? "text-blue-700" : "text-orange-700"}`}>
            {formatCurrency(totalIncome - totalExpense)}
          </p>
        </div>
      </div>

      <div className="bg-card rounded-2xl border border-border/50 shadow-sm p-4">
        <div className="flex flex-wrap gap-3 items-end">
          <div className="flex-1 min-w-[200px]">
            <Label className="text-xs text-muted-foreground mb-1 block">Search</Label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input className="pl-9 h-10 rounded-xl" placeholder="Search transactions..."
                value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
            </div>
          </div>
          <div>
            <Label className="text-xs text-muted-foreground mb-1 block">From</Label>
            <Input type="date" className="h-10 rounded-xl w-36" value={from} onChange={(e) => setFrom(e.target.value)} />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground mb-1 block">To</Label>
            <Input type="date" className="h-10 rounded-xl w-36" value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
          <Button variant="outline" size="sm" className="rounded-xl h-10" onClick={() => { setFrom(""); setTo(""); setSearchQuery(""); }}>
            Clear
          </Button>
        </div>
      </div>

      <div className="bg-card rounded-2xl shadow-sm border border-border/50 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-muted-foreground uppercase bg-secondary/50">
              <tr>
                <th className="px-6 py-4 font-semibold">Type</th>
                <th className="px-6 py-4 font-semibold">Date</th>
                <th className="px-6 py-4 font-semibold">Description</th>
                <th className="px-6 py-4 font-semibold">Category</th>
                <th className="px-6 py-4 font-semibold">Mode</th>
                <th className="px-6 py-4 font-semibold text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}><td colSpan={6} className="p-4"><Skeleton className="h-10 w-full rounded-lg" /></td></tr>
                ))
              ) : !filtered?.length ? (
                <tr><td colSpan={6} className="p-8 text-center text-muted-foreground">No transactions found for the selected period.</td></tr>
              ) : filtered?.map((t: any) => {
                const config = TYPE_CONFIG[t.type] || TYPE_CONFIG.income;
                const Icon = config.icon;
                return (
                  <tr key={t.id} className="hover:bg-muted/50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <div className={`p-1.5 rounded-lg ${config.color.split(" ")[0]}`}>
                          <Icon className={`w-3.5 h-3.5 ${config.color.split(" ")[1]}`} />
                        </div>
                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${config.color}`}>
                          {config.label}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-muted-foreground">{formatDate(t.date)}</td>
                    <td className="px-6 py-4 font-medium max-w-xs truncate">{t.description}</td>
                    <td className="px-6 py-4 capitalize text-muted-foreground text-xs">{t.category}</td>
                    <td className="px-6 py-4 capitalize text-muted-foreground text-xs">{t.paymentMode?.replace("_", " ") || "-"}</td>
                    <td className={`px-6 py-4 text-right font-bold ${config.amountColor}`}>
                      {t.type === "expense" ? "-" : ""}{formatCurrency(t.amount)}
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

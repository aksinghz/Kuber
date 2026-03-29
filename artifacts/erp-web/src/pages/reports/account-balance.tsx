import { useApp } from "@/context/AppContext";
import { PageHeader } from "@/components/PageHeader";
import { formatCurrency } from "@/lib/utils";
import { Landmark, TrendingUp } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useQuery } from "@tanstack/react-query";

function useAccountBalance(companyId: number | null) {
  return useQuery({
    queryKey: ["account-balance", companyId],
    queryFn: async () => {
      const res = await fetch(`/api/companies/${companyId}/reports/account-balance`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch account balance");
      return res.json();
    },
    enabled: !!companyId,
  });
}

const TYPE_COLORS: Record<string, string> = {
  savings: "from-blue-500 to-blue-600",
  current: "from-purple-500 to-purple-600",
  cash: "from-green-500 to-green-600",
  fixed_deposit: "from-orange-500 to-orange-600",
  credit: "from-red-500 to-red-600",
};

export default function AccountBalancePage() {
  const { activeCompanyId } = useApp();
  const { data: accounts, isLoading } = useAccountBalance(activeCompanyId);

  const totalBalance = accounts?.reduce((sum: number, a: any) => sum + a.currentBalance, 0) || 0;

  return (
    <div className="space-y-6">
      <PageHeader title="Account Balance" description="Current balance across all your bank accounts." />

      <div className="bg-gradient-to-br from-primary to-primary/80 rounded-2xl p-6 text-white shadow-xl shadow-primary/20">
        <div className="flex items-center gap-3 mb-2">
          <TrendingUp className="w-5 h-5 opacity-80" />
          <span className="text-sm font-medium opacity-80">Total Balance (All Accounts)</span>
        </div>
        <p className="text-4xl font-bold">{formatCurrency(totalBalance)}</p>
        <p className="text-sm opacity-70 mt-1">{accounts?.length || 0} account{accounts?.length !== 1 ? "s" : ""}</p>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-40 w-full rounded-2xl" />)}
        </div>
      ) : !accounts?.length ? (
        <div className="p-12 text-center text-muted-foreground bg-card rounded-2xl border border-border/50">
          No bank accounts found. Add accounts in the Bank Accounts section.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {accounts.map((acc: any) => (
            <div key={acc.id} className="bg-card rounded-2xl border border-border/50 shadow-sm hover:shadow-md transition-shadow overflow-hidden">
              <div className={`h-2 bg-gradient-to-r ${TYPE_COLORS[acc.accountType] || "from-gray-400 to-gray-500"}`} />
              <div className="p-5">
                <div className="flex items-start gap-3 mb-4">
                  <div className="p-2.5 bg-primary/10 rounded-xl">
                    <Landmark className="w-5 h-5 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-base truncate">{acc.accountName}</h3>
                    <p className="text-sm text-muted-foreground">{acc.bankName}</p>
                    <span className="text-xs capitalize text-muted-foreground">{acc.accountType.replace("_", " ")}</span>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-muted-foreground">Current Balance</span>
                    <span className={`text-lg font-bold ${acc.currentBalance >= 0 ? "text-green-600" : "text-red-600"}`}>
                      {formatCurrency(acc.currentBalance)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-muted-foreground">Opening Balance</span>
                    <span className="text-sm font-medium text-muted-foreground">
                      {formatCurrency(acc.openingBalance)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center pt-2 border-t border-border">
                    <span className="text-xs text-muted-foreground">Change</span>
                    <span className={`text-sm font-semibold ${acc.currentBalance - acc.openingBalance >= 0 ? "text-green-600" : "text-red-600"}`}>
                      {acc.currentBalance - acc.openingBalance >= 0 ? "+" : ""}{formatCurrency(acc.currentBalance - acc.openingBalance)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

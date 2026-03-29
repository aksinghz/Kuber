import { useState } from "react";
import { useApp } from "@/context/AppContext";
import { useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatCurrency } from "@/lib/utils";
import { Save, Landmark } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation } from "@tanstack/react-query";

function useBankAccounts(companyId: number | null) {
  return useQuery({
    queryKey: ["bank-accounts", companyId],
    queryFn: async () => {
      const res = await fetch(`/api/companies/${companyId}/bank-accounts`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch bank accounts");
      return res.json();
    },
    enabled: !!companyId,
  });
}

function useSetOpeningBalance(companyId: number | null, onSuccess: () => void) {
  return useMutation({
    mutationFn: async (data: any) => {
      const res = await fetch(`/api/companies/${companyId}/bank-accounts/${data.bankAccountId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ openingBalance: data.amount }),
      });
      if (!res.ok) throw new Error("Failed to set opening balance");
      return res.json();
    },
    onSuccess,
  });
}

export default function OpeningBalancePage() {
  const { activeCompanyId } = useApp();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedAccount, setSelectedAccount] = useState<string>("");
  const [amount, setAmount] = useState<string>("");
  const [balanceDate, setBalanceDate] = useState(new Date().toISOString().split("T")[0]);

  const { data: accounts, isLoading } = useBankAccounts(activeCompanyId);
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["bank-accounts", activeCompanyId] });

  const setBalanceMutation = useSetOpeningBalance(activeCompanyId, () => {
    invalidate();
    toast({ title: "Opening balance updated successfully" });
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAccount) {
      toast({ title: "Please select a bank account", variant: "destructive" });
      return;
    }
    setBalanceMutation.mutate({ bankAccountId: parseInt(selectedAccount), amount: parseFloat(amount) });
  };

  const selectedAccountData = accounts?.find((a: any) => a.id === parseInt(selectedAccount));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Opening Balance"
        description="Set the opening balance for your bank accounts."
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-card rounded-2xl border border-border/50 shadow-sm p-6">
          <h3 className="font-semibold text-base mb-4">Set Opening Balance</h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>Select Bank Account</Label>
              <select
                value={selectedAccount}
                onChange={(e) => setSelectedAccount(e.target.value)}
                className="flex h-11 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="">Choose account...</option>
                {accounts?.map((acc: any) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.accountName} — {acc.bankName}
                  </option>
                ))}
              </select>
            </div>

            {selectedAccountData && (
              <div className="p-3 bg-muted rounded-xl text-sm text-muted-foreground">
                Current balance: <span className="font-bold text-foreground">{formatCurrency(selectedAccountData.currentBalance)}</span>
                <span className="mx-2">|</span>
                Opening balance: <span className="font-bold text-foreground">{formatCurrency(selectedAccountData.openingBalance)}</span>
              </div>
            )}

            <div className="space-y-2">
              <Label>Balance Date</Label>
              <Input
                type="date"
                className="h-11 rounded-xl"
                value={balanceDate}
                onChange={(e) => setBalanceDate(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label>Opening Balance Amount (৳)</Label>
              <Input
                type="number"
                step="0.01"
                required
                className="h-11 rounded-xl font-bold text-lg"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>

            <Button
              type="submit"
              disabled={setBalanceMutation.isPending || !selectedAccount}
              className="w-full h-11 rounded-xl shadow-lg shadow-primary/20"
            >
              <Save className="w-4 h-4 mr-2" />
              Set Opening Balance
            </Button>
          </form>
        </div>

        <div className="bg-card rounded-2xl border border-border/50 shadow-sm p-6">
          <h3 className="font-semibold text-base mb-4">Account Summary</h3>
          {isLoading ? (
            <p className="text-muted-foreground text-sm">Loading...</p>
          ) : !accounts?.length ? (
            <p className="text-muted-foreground text-sm">No bank accounts found. Please add a bank account first.</p>
          ) : (
            <div className="space-y-3">
              {accounts.map((acc: any) => (
                <div key={acc.id} className="flex items-center gap-3 p-3 rounded-xl border border-border hover:bg-muted/50 transition-colors">
                  <div className="p-2 bg-primary/10 rounded-lg">
                    <Landmark className="w-4 h-4 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-sm">{acc.accountName}</div>
                    <div className="text-xs text-muted-foreground">{acc.bankName}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-sm">{formatCurrency(acc.openingBalance)}</div>
                    <div className="text-xs text-muted-foreground">Opening</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

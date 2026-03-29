import { useState } from "react";
import { useApp } from "@/context/AppContext";
import { useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatCurrency } from "@/lib/utils";
import { ArrowRight, ArrowLeftRight } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";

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

function useCreateTransfer(companyId: number | null, onSuccess: () => void) {
  return useMutation({
    mutationFn: async (data: any) => {
      const res = await fetch(`/api/companies/${companyId}/money-transfers`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to create transfer");
      }
      return res.json();
    },
    onSuccess,
  });
}

export default function MoneyTransferPage() {
  const { activeCompanyId } = useApp();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, navigate] = useLocation();
  const [fromAccount, setFromAccount] = useState<string>("");
  const [toAccount, setToAccount] = useState<string>("");

  const { data: accounts, isLoading } = useBankAccounts(activeCompanyId);

  const createMutation = useCreateTransfer(activeCompanyId, () => {
    queryClient.invalidateQueries({ queryKey: ["bank-accounts", activeCompanyId] });
    queryClient.invalidateQueries({ queryKey: ["money-transfers", activeCompanyId] });
    toast({ title: "Money transferred successfully" });
    navigate("/transfer/list");
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    createMutation.mutate({
      fromBankAccountId: parseInt(fd.get("fromBankAccountId") as string),
      toBankAccountId: parseInt(fd.get("toBankAccountId") as string),
      amount: Number(fd.get("amount")),
      transferDate: fd.get("transferDate"),
      referenceNo: fd.get("referenceNo"),
      description: fd.get("description"),
    });
  };

  const fromAccountData = accounts?.find((a: any) => a.id === parseInt(fromAccount));
  const toAccountData = accounts?.find((a: any) => a.id === parseInt(toAccount));

  return (
    <div className="space-y-6">
      <PageHeader title="Money Transfer" description="Transfer funds between your bank accounts." />

      <div className="max-w-2xl mx-auto">
        <div className="bg-card rounded-2xl border border-border/50 shadow-sm p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2.5 bg-primary/10 rounded-xl">
              <ArrowLeftRight className="w-5 h-5 text-primary" />
            </div>
            <h3 className="font-semibold text-base">Transfer Details</h3>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-[1fr,auto,1fr] gap-4 items-end">
              <div className="space-y-2">
                <Label>From Account</Label>
                <select
                  name="fromBankAccountId"
                  required
                  value={fromAccount}
                  onChange={(e) => setFromAccount(e.target.value)}
                  className="flex h-11 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="">Select source account...</option>
                  {accounts?.map((a: any) => (
                    <option key={a.id} value={a.id}>
                      {a.accountName} ({formatCurrency(a.currentBalance)})
                    </option>
                  ))}
                </select>
                {fromAccountData && (
                  <p className="text-xs text-muted-foreground">
                    Available: <span className="font-semibold text-foreground">{formatCurrency(fromAccountData.currentBalance)}</span>
                  </p>
                )}
              </div>

              <div className="flex items-center justify-center pb-1">
                <div className="p-2 bg-secondary rounded-full">
                  <ArrowRight className="w-5 h-5 text-muted-foreground" />
                </div>
              </div>

              <div className="space-y-2">
                <Label>To Account</Label>
                <select
                  name="toBankAccountId"
                  required
                  value={toAccount}
                  onChange={(e) => setToAccount(e.target.value)}
                  className="flex h-11 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="">Select destination account...</option>
                  {accounts?.filter((a: any) => a.id !== parseInt(fromAccount)).map((a: any) => (
                    <option key={a.id} value={a.id}>
                      {a.accountName} ({formatCurrency(a.currentBalance)})
                    </option>
                  ))}
                </select>
                {toAccountData && (
                  <p className="text-xs text-muted-foreground">
                    Current: <span className="font-semibold text-foreground">{formatCurrency(toAccountData.currentBalance)}</span>
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Amount (৳)</Label>
                <Input
                  name="amount"
                  type="number"
                  step="0.01"
                  min="1"
                  required
                  className="h-11 rounded-xl font-bold text-lg"
                  placeholder="0.00"
                />
              </div>
              <div className="space-y-2">
                <Label>Transfer Date</Label>
                <Input
                  name="transferDate"
                  type="date"
                  required
                  className="h-11 rounded-xl"
                  defaultValue={new Date().toISOString().split("T")[0]}
                />
              </div>
              <div className="space-y-2">
                <Label>Reference No.</Label>
                <Input name="referenceNo" className="h-11 rounded-xl" placeholder="TXN-123456" />
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Input name="description" className="h-11 rounded-xl" placeholder="Transfer reason..." />
              </div>
            </div>

            <div className="flex gap-3 pt-4 border-t border-border">
              <Button type="button" variant="outline" className="flex-1 h-11 rounded-xl" onClick={() => navigate("/transfer/list")}>
                View Transfers
              </Button>
              <Button type="submit" disabled={createMutation.isPending || !fromAccount || !toAccount} className="flex-1 h-11 rounded-xl shadow-lg shadow-primary/20">
                <ArrowLeftRight className="w-4 h-4 mr-2" />
                Transfer Money
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

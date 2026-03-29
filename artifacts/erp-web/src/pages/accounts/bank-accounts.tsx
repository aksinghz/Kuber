import { useState } from "react";
import { useApp } from "@/context/AppContext";
import { useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatCurrency } from "@/lib/utils";
import { Plus, Trash2, Edit2, Landmark } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { useQuery, useMutation } from "@tanstack/react-query";

const ACCOUNT_TYPES = ["savings", "current", "cash", "fixed_deposit", "credit"];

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

function useCreateBankAccount(companyId: number | null, onSuccess: () => void) {
  return useMutation({
    mutationFn: async (data: any) => {
      const res = await fetch(`/api/companies/${companyId}/bank-accounts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to create bank account");
      return res.json();
    },
    onSuccess,
  });
}

function useUpdateBankAccount(companyId: number | null, onSuccess: () => void) {
  return useMutation({
    mutationFn: async ({ id, ...data }: any) => {
      const res = await fetch(`/api/companies/${companyId}/bank-accounts/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to update bank account");
      return res.json();
    },
    onSuccess,
  });
}

function useDeleteBankAccount(companyId: number | null, onSuccess: () => void) {
  return useMutation({
    mutationFn: async (id: number) => {
      const res = await fetch(`/api/companies/${companyId}/bank-accounts/${id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to delete bank account");
      return res.json();
    },
    onSuccess,
  });
}

const ACCOUNT_TYPE_COLORS: Record<string, string> = {
  savings: "bg-blue-50 text-blue-700",
  current: "bg-purple-50 text-purple-700",
  cash: "bg-green-50 text-green-700",
  fixed_deposit: "bg-orange-50 text-orange-700",
  credit: "bg-red-50 text-red-700",
};

export default function BankAccountsPage() {
  const { activeCompanyId } = useApp();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editAccount, setEditAccount] = useState<any>(null);

  const { data: accounts, isLoading } = useBankAccounts(activeCompanyId);
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["bank-accounts", activeCompanyId] });

  const createMutation = useCreateBankAccount(activeCompanyId, () => {
    invalidate();
    setIsCreateOpen(false);
    toast({ title: "Bank account added" });
  });

  const updateMutation = useUpdateBankAccount(activeCompanyId, () => {
    invalidate();
    setEditAccount(null);
    toast({ title: "Bank account updated" });
  });

  const deleteMutation = useDeleteBankAccount(activeCompanyId, () => {
    invalidate();
    toast({ title: "Bank account deleted" });
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>, isEdit: boolean) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const data = {
      accountName: fd.get("accountName"),
      bankName: fd.get("bankName"),
      accountNumber: fd.get("accountNumber"),
      accountType: fd.get("accountType"),
      openingBalance: Number(fd.get("openingBalance") || 0),
      currency: fd.get("currency") || "BDT",
    };
    if (isEdit) {
      updateMutation.mutate({ id: editAccount.id, ...data });
    } else {
      createMutation.mutate(data);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Bank Accounts"
        description="Manage your bank and cash accounts."
        action={
          <Button onClick={() => setIsCreateOpen(true)} className="rounded-xl shadow-lg shadow-primary/20">
            <Plus className="w-4 h-4 mr-2" /> Add Account
          </Button>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {isLoading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-40 w-full rounded-2xl" />
          ))
        ) : !accounts?.length ? (
          <div className="col-span-3 p-12 text-center text-muted-foreground bg-card rounded-2xl border border-border/50">
            No bank accounts yet. Add your first account to get started.
          </div>
        ) : accounts?.map((acc: any) => (
          <div key={acc.id} className="bg-card rounded-2xl border border-border/50 p-5 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between mb-3">
              <div className="p-2.5 bg-primary/10 rounded-xl">
                <Landmark className="w-5 h-5 text-primary" />
              </div>
              <div className="flex gap-1">
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setEditAccount(acc)}>
                  <Edit2 className="w-3.5 h-3.5" />
                </Button>
                <Button variant="ghost" size="icon" className="h-8 w-8 text-red-500 hover:text-red-700"
                  onClick={() => confirm("Delete this account?") && deleteMutation.mutate(acc.id)}>
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>
            <div>
              <h3 className="font-bold text-foreground text-base">{acc.accountName}</h3>
              <p className="text-sm text-muted-foreground">{acc.bankName}</p>
              {acc.accountNumber && (
                <p className="text-xs text-muted-foreground mt-0.5">
                  ****{acc.accountNumber.slice(-4)}
                </p>
              )}
            </div>
            <div className="mt-4 pt-3 border-t border-border">
              <div className="flex justify-between items-center">
                <span className="text-xs text-muted-foreground">Current Balance</span>
                <span className={`text-lg font-bold ${acc.currentBalance >= 0 ? "text-green-600" : "text-red-600"}`}>
                  {formatCurrency(acc.currentBalance)} <span className="text-xs font-normal text-muted-foreground">{acc.currency}</span>
                </span>
              </div>
              <div className="flex justify-between items-center mt-1">
                <span className="text-xs text-muted-foreground">Opening Balance</span>
                <span className="text-xs text-muted-foreground">{formatCurrency(acc.openingBalance)}</span>
              </div>
            </div>
            <div className="mt-2">
              <span className={`px-2 py-0.5 rounded-full text-xs font-medium capitalize ${ACCOUNT_TYPE_COLORS[acc.accountType] || "bg-secondary text-secondary-foreground"}`}>
                {acc.accountType.replace("_", " ")}
              </span>
            </div>
          </div>
        ))}
      </div>

      {(isCreateOpen || editAccount) && (
        <Dialog open={true} onOpenChange={() => { setIsCreateOpen(false); setEditAccount(null); }}>
          <DialogContent className="sm:max-w-[480px] rounded-2xl">
            <DialogHeader>
              <DialogTitle>{editAccount ? "Edit Bank Account" : "Add Bank Account"}</DialogTitle>
            </DialogHeader>
            <form onSubmit={(e) => handleSubmit(e, !!editAccount)} className="space-y-4 mt-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2 col-span-2">
                  <Label>Account Name</Label>
                  <Input name="accountName" required className="h-11 rounded-xl" defaultValue={editAccount?.accountName}
                    placeholder="Main Business Account" />
                </div>
                <div className="space-y-2 col-span-2">
                  <Label>Bank Name</Label>
                  <Input name="bankName" required className="h-11 rounded-xl" defaultValue={editAccount?.bankName}
                    placeholder="Dutch Bangla Bank" />
                </div>
                <div className="space-y-2">
                  <Label>Account Number</Label>
                  <Input name="accountNumber" className="h-11 rounded-xl" defaultValue={editAccount?.accountNumber}
                    placeholder="1234567890" />
                </div>
                <div className="space-y-2">
                  <Label>Account Type</Label>
                  <select name="accountType" defaultValue={editAccount?.accountType || "current"}
                    className="flex h-11 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                    {ACCOUNT_TYPES.map(t => <option key={t} value={t} className="capitalize">{t.replace("_", " ")}</option>)}
                  </select>
                </div>
                <div className="space-y-2">
                  <Label>Opening Balance (৳)</Label>
                  <Input name="openingBalance" type="number" step="0.01" className="h-11 rounded-xl"
                    defaultValue={editAccount?.openingBalance || "0"} />
                </div>
                <div className="space-y-2">
                  <Label>Currency</Label>
                  <Input name="currency" className="h-11 rounded-xl" defaultValue={editAccount?.currency || "BDT"} />
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-border">
                <Button type="button" variant="ghost" onClick={() => { setIsCreateOpen(false); setEditAccount(null); }}>Cancel</Button>
                <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending} className="shadow-lg shadow-primary/20">
                  {editAccount ? "Update Account" : "Add Account"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

import { useState } from "react";
import { useApp } from "@/context/AppContext";
import { useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Plus, Trash2, Edit2, BookOpen } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { useQuery, useMutation } from "@tanstack/react-query";

const ACCOUNT_TYPES = ["asset", "liability", "equity", "income", "expense"];

const ACCOUNT_TYPE_COLORS: Record<string, string> = {
  asset: "bg-blue-50 text-blue-700",
  liability: "bg-red-50 text-red-700",
  equity: "bg-purple-50 text-purple-700",
  income: "bg-green-50 text-green-700",
  expense: "bg-orange-50 text-orange-700",
};

function useChartOfAccounts(companyId: number | null) {
  return useQuery({
    queryKey: ["chart-of-accounts", companyId],
    queryFn: async () => {
      const res = await fetch(`/api/companies/${companyId}/chart-of-accounts`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch chart of accounts");
      return res.json();
    },
    enabled: !!companyId,
  });
}

function useCreateAccount(companyId: number | null, onSuccess: () => void) {
  return useMutation({
    mutationFn: async (data: any) => {
      const res = await fetch(`/api/companies/${companyId}/chart-of-accounts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to create account");
      return res.json();
    },
    onSuccess,
  });
}

function useDeleteAccount(companyId: number | null, onSuccess: () => void) {
  return useMutation({
    mutationFn: async (id: number) => {
      const res = await fetch(`/api/companies/${companyId}/chart-of-accounts/${id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to delete account");
      return res.json();
    },
    onSuccess,
  });
}

export default function ChartOfAccountsPage() {
  const { activeCompanyId } = useApp();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [filterType, setFilterType] = useState<string>("");

  const { data: accounts, isLoading } = useChartOfAccounts(activeCompanyId);
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["chart-of-accounts", activeCompanyId] });

  const createMutation = useCreateAccount(activeCompanyId, () => {
    invalidate();
    setIsCreateOpen(false);
    toast({ title: "Account added successfully" });
  });

  const deleteMutation = useDeleteAccount(activeCompanyId, () => {
    invalidate();
    toast({ title: "Account deleted" });
  });

  const handleCreate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    createMutation.mutate({
      accountCode: fd.get("accountCode"),
      accountName: fd.get("accountName"),
      accountType: fd.get("accountType"),
      description: fd.get("description"),
    });
  };

  const filteredAccounts = filterType
    ? accounts?.filter((a: any) => a.accountType === filterType)
    : accounts;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Chart of Accounts"
        description="Manage your full accounting structure."
        action={
          <Button onClick={() => setIsCreateOpen(true)} className="rounded-xl shadow-lg shadow-primary/20">
            <Plus className="w-4 h-4 mr-2" /> Add Account
          </Button>
        }
      />

      <div className="flex gap-2 flex-wrap">
        <Button
          variant={!filterType ? "default" : "outline"}
          size="sm"
          className="rounded-xl"
          onClick={() => setFilterType("")}
        >
          All
        </Button>
        {ACCOUNT_TYPES.map(t => (
          <Button
            key={t}
            variant={filterType === t ? "default" : "outline"}
            size="sm"
            className="rounded-xl capitalize"
            onClick={() => setFilterType(t)}
          >
            {t}
          </Button>
        ))}
      </div>

      <div className="bg-card rounded-2xl shadow-sm border border-border/50 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-muted-foreground uppercase bg-secondary/50">
              <tr>
                <th className="px-6 py-4 font-semibold">Code</th>
                <th className="px-6 py-4 font-semibold">Account Name</th>
                <th className="px-6 py-4 font-semibold">Type</th>
                <th className="px-6 py-4 font-semibold">Description</th>
                <th className="px-6 py-4 font-semibold">Status</th>
                <th className="px-6 py-4 font-semibold text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}><td colSpan={6} className="p-4"><Skeleton className="h-10 w-full rounded-lg" /></td></tr>
                ))
              ) : !filteredAccounts?.length ? (
                <tr><td colSpan={6} className="p-8 text-center text-muted-foreground">No accounts found.</td></tr>
              ) : filteredAccounts?.map((acc: any) => (
                <tr key={acc.id} className="hover:bg-muted/50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-muted-foreground" />
                      <span className="font-mono font-semibold text-sm">{acc.accountCode}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 font-medium">{acc.accountName}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-medium capitalize ${ACCOUNT_TYPE_COLORS[acc.accountType] || "bg-secondary text-secondary-foreground"}`}>
                      {acc.accountType}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-muted-foreground max-w-xs truncate">
                    {acc.description || "-"}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-0.5 rounded-full text-xs ${acc.isActive ? "bg-green-50 text-green-700" : "bg-secondary text-muted-foreground"}`}>
                      {acc.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-red-600 hover:bg-red-50"
                      onClick={() => confirm("Delete this account?") && deleteMutation.mutate(acc.id)}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-[480px] rounded-2xl">
          <DialogHeader>
            <DialogTitle>Add Account</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4 mt-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Account Code</Label>
                <Input name="accountCode" required className="h-11 rounded-xl font-mono" placeholder="1000" />
              </div>
              <div className="space-y-2">
                <Label>Account Type</Label>
                <select name="accountType" className="flex h-11 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring capitalize">
                  {ACCOUNT_TYPES.map(t => <option key={t} value={t} className="capitalize">{t}</option>)}
                </select>
              </div>
              <div className="space-y-2 col-span-2">
                <Label>Account Name</Label>
                <Input name="accountName" required className="h-11 rounded-xl" placeholder="Cash and Cash Equivalents" />
              </div>
              <div className="space-y-2 col-span-2">
                <Label>Description</Label>
                <Input name="description" className="h-11 rounded-xl" placeholder="Optional description..." />
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-4 border-t border-border">
              <Button type="button" variant="ghost" onClick={() => setIsCreateOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={createMutation.isPending} className="shadow-lg shadow-primary/20">
                Add Account
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

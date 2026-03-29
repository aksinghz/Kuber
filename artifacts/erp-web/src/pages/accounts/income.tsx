import { useState } from "react";
import { useApp } from "@/context/AppContext";
import { useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Plus, Trash2, TrendingUp } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { useQuery, useMutation } from "@tanstack/react-query";

const INCOME_CATEGORIES = ["Sales", "Service", "Consulting", "Investment", "Rental", "Commission", "Other"];
const PAYMENT_MODES = ["cash", "bank", "cheque", "upi", "card", "online"];

function useGetIncome(companyId: number | null) {
  return useQuery({
    queryKey: ["income", companyId],
    queryFn: async () => {
      const res = await fetch(`/api/companies/${companyId}/income`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch income");
      return res.json();
    },
    enabled: !!companyId,
  });
}

function useCreateIncome(companyId: number | null, onSuccess: () => void) {
  return useMutation({
    mutationFn: async (data: any) => {
      const res = await fetch(`/api/companies/${companyId}/income`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to create income");
      return res.json();
    },
    onSuccess,
  });
}

function useDeleteIncome(companyId: number | null, onSuccess: () => void) {
  return useMutation({
    mutationFn: async (incomeId: number) => {
      const res = await fetch(`/api/companies/${companyId}/income/${incomeId}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to delete income");
      return res.json();
    },
    onSuccess,
  });
}

export default function IncomePage() {
  const { activeCompanyId } = useApp();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const { data: incomes, isLoading } = useGetIncome(activeCompanyId);

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["income", activeCompanyId] });

  const createMutation = useCreateIncome(activeCompanyId, () => {
    invalidate();
    setIsCreateOpen(false);
    toast({ title: "Income recorded successfully" });
  });

  const deleteMutation = useDeleteIncome(activeCompanyId, () => {
    invalidate();
    toast({ title: "Income deleted" });
  });

  const handleCreate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    createMutation.mutate({
      title: fd.get("title"),
      category: fd.get("category"),
      amount: Number(fd.get("amount")),
      taxAmount: Number(fd.get("taxAmount") || 0),
      incomeDate: fd.get("incomeDate"),
      paymentMode: fd.get("paymentMode"),
      referenceNo: fd.get("referenceNo"),
      notes: fd.get("notes"),
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Income"
        description="Track all your income sources."
        action={
          <Button onClick={() => setIsCreateOpen(true)} className="rounded-xl shadow-lg shadow-primary/20">
            <Plus className="w-4 h-4 mr-2" /> Add Income
          </Button>
        }
      />

      <div className="bg-card rounded-2xl shadow-sm border border-border/50 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-muted-foreground uppercase bg-secondary/50">
              <tr>
                <th className="px-6 py-4 font-semibold">Date & Title</th>
                <th className="px-6 py-4 font-semibold">Category</th>
                <th className="px-6 py-4 font-semibold">Payment</th>
                <th className="px-6 py-4 font-semibold">Customer</th>
                <th className="px-6 py-4 font-semibold text-right">Amount</th>
                <th className="px-6 py-4 font-semibold text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <tr key={i}><td colSpan={6} className="p-4"><Skeleton className="h-12 w-full rounded-lg" /></td></tr>
                ))
              ) : !incomes?.length ? (
                <tr><td colSpan={6} className="p-8 text-center text-muted-foreground">No income entries yet. Click "Add Income" to get started.</td></tr>
              ) : incomes?.map((income: any) => (
                <tr key={income.id} className="hover:bg-muted/50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-green-100 rounded-lg text-green-600">
                        <TrendingUp className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="font-semibold">{income.title}</div>
                        <div className="text-xs text-muted-foreground">{formatDate(income.incomeDate)}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200">
                      {income.category}
                    </span>
                  </td>
                  <td className="px-6 py-4 capitalize text-sm text-muted-foreground">{income.paymentMode}</td>
                  <td className="px-6 py-4 text-sm">{income.contactName || "-"}</td>
                  <td className="px-6 py-4 text-right font-bold text-green-600">
                    {formatCurrency(income.amount)}
                    {income.taxAmount > 0 && (
                      <div className="text-[10px] font-normal text-muted-foreground">+{formatCurrency(income.taxAmount)} tax</div>
                    )}
                  </td>
                  <td className="px-6 py-4 text-center">
                    <Button variant="ghost" size="icon" className="text-red-600 hover:bg-red-50 h-8 w-8"
                      onClick={() => confirm("Delete income entry?") && deleteMutation.mutate(income.id)}>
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
        <DialogContent className="sm:max-w-[520px] rounded-2xl">
          <DialogHeader>
            <DialogTitle>Add Income Entry</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4 mt-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2 col-span-2">
                <Label>Title / Description</Label>
                <Input name="title" required className="h-11 rounded-xl" placeholder="Sales Revenue, Service Fee..." />
              </div>
              <div className="space-y-2">
                <Label>Category</Label>
                <select name="category" className="flex h-11 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  {INCOME_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="space-y-2">
                <Label>Date</Label>
                <Input name="incomeDate" type="date" required className="h-11 rounded-xl" defaultValue={new Date().toISOString().split("T")[0]} />
              </div>
              <div className="space-y-2">
                <Label>Amount (৳)</Label>
                <Input name="amount" type="number" step="0.01" required className="h-11 rounded-xl font-bold" />
              </div>
              <div className="space-y-2">
                <Label>Tax Amount (৳)</Label>
                <Input name="taxAmount" type="number" step="0.01" className="h-11 rounded-xl" defaultValue="0" />
              </div>
              <div className="space-y-2">
                <Label>Payment Mode</Label>
                <select name="paymentMode" className="flex h-11 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  {PAYMENT_MODES.map(m => <option key={m} value={m} className="capitalize">{m}</option>)}
                </select>
              </div>
              <div className="space-y-2">
                <Label>Reference No.</Label>
                <Input name="referenceNo" className="h-11 rounded-xl" placeholder="INV-001, TXN-123..." />
              </div>
              <div className="space-y-2 col-span-2">
                <Label>Notes</Label>
                <Input name="notes" className="h-11 rounded-xl" placeholder="Optional notes..." />
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-4 border-t border-border">
              <Button type="button" variant="ghost" onClick={() => setIsCreateOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={createMutation.isPending} className="shadow-lg shadow-primary/20">
                Save Income
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

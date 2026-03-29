import { useState } from "react";
import { useApp } from "@/context/AppContext";
import { useGetExpenses, useCreateExpense, useDeleteExpense, getGetExpensesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BranchFilter, BranchSelect } from "@/components/BranchFilter";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Plus, Trash2, Receipt, CreditCard, GitBranch } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";

export default function Expenses() {
  const { activeCompanyId } = useApp();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [branchFilter, setBranchFilter] = useState("all");
  const [formBranchId, setFormBranchId] = useState("");

  const { data: expenses, isLoading } = useGetExpenses(
    activeCompanyId as number,
    { branchId: branchFilter !== "all" ? parseInt(branchFilter) : undefined },
    { query: { enabled: !!activeCompanyId } }
  );

  const createMutation = useCreateExpense({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetExpensesQueryKey(activeCompanyId!) });
        setIsCreateOpen(false);
        setFormBranchId("");
        toast({ title: "Expense recorded" });
      }
    }
  });

  const deleteMutation = useDeleteExpense({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetExpensesQueryKey(activeCompanyId!) });
        toast({ title: "Expense deleted" });
      }
    }
  });

  const handleCreate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const data = {
      category: fd.get("category") as string,
      description: fd.get("description") as string,
      amount: Number(fd.get("amount")),
      gstAmount: Number(fd.get("gstAmount") || 0),
      expenseDate: fd.get("expenseDate") as string,
      paymentMode: fd.get("paymentMode") as any,
      reference: fd.get("reference") as string,
      branchId: formBranchId ? parseInt(formBranchId) : null,
    };
    createMutation.mutate({ companyId: activeCompanyId!, data });
  };

  return (
    <div className="space-y-6">
      <PageHeader 
        title="Expenses" 
        description="Track operational costs and overheads."
        action={
          <Button onClick={() => setIsCreateOpen(true)} className="rounded-xl shadow-lg shadow-primary/20">
            <Plus className="w-4 h-4 mr-2" /> Record Expense
          </Button>
        }
      />

      <div className="bg-card rounded-2xl shadow-sm border border-border/50 p-4 flex items-center gap-3">
        <Label className="text-sm font-medium whitespace-nowrap">Branch:</Label>
        <BranchFilter value={branchFilter} onChange={setBranchFilter} />
      </div>

      <div className="bg-card rounded-2xl shadow-sm border border-border/50 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-muted-foreground uppercase bg-secondary/50">
              <tr>
                <th className="px-6 py-4 font-semibold">Date & Category</th>
                <th className="px-6 py-4 font-semibold">Description</th>
                <th className="px-6 py-4 font-semibold">Payment</th>
                <th className="px-6 py-4 font-semibold text-right">Amount</th>
                <th className="px-6 py-4 font-semibold text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                Array.from({length: 3}).map((_, i) => (
                  <tr key={i}><td colSpan={5} className="p-4"><Skeleton className="h-12 w-full rounded-lg" /></td></tr>
                ))
              ) : expenses?.length === 0 ? (
                <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">No expenses recorded yet.</td></tr>
              ) : expenses?.map((expense) => (
                <tr key={expense.id} className="hover:bg-muted/50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="font-semibold">{formatDate(expense.expenseDate)}</div>
                    <div className="text-xs text-muted-foreground uppercase tracking-wide mt-1">{expense.category}</div>
                  </td>
                  <td className="px-6 py-4 max-w-xs truncate" title={expense.description}>
                    {expense.description}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-1.5 text-xs font-medium capitalize">
                      <CreditCard className="w-3.5 h-3.5 text-muted-foreground" />
                      {expense.paymentMode}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right font-bold text-foreground">
                    {formatCurrency(expense.amount + expense.gstAmount)}
                    {expense.gstAmount > 0 && <div className="text-[10px] font-normal text-muted-foreground block">(inc. GST)</div>}
                  </td>
                  <td className="px-6 py-4 text-center">
                    <Button variant="ghost" size="icon" className="text-red-600 hover:bg-red-50 h-8 w-8"
                      onClick={() => confirm('Delete expense?') && deleteMutation.mutate({ companyId: activeCompanyId!, expenseId: expense.id })}>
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
        <DialogContent className="sm:max-w-[500px] rounded-2xl">
          <DialogHeader>
            <DialogTitle>Record New Expense</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4 mt-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2 col-span-2 sm:col-span-1">
                <Label>Date</Label>
                <Input name="expenseDate" type="date" required className="h-11 rounded-xl" defaultValue={new Date().toISOString().split('T')[0]} />
              </div>
              <div className="space-y-2 col-span-2 sm:col-span-1">
                <Label>Category</Label>
                <select name="category" required className="flex h-11 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <option value="Travel">Travel & Transport</option>
                  <option value="Office">Office Supplies</option>
                  <option value="Utilities">Utilities (Electricity, Internet)</option>
                  <option value="Marketing">Marketing & Ads</option>
                  <option value="Software">Software & IT</option>
                  <option value="Other">Other Miscellaneous</option>
                </select>
              </div>
              
              <div className="space-y-2 col-span-2">
                <Label>Description</Label>
                <Input name="description" required className="h-11 rounded-xl" placeholder="Dinner with client / AWS Subscription" />
              </div>

              <div className="space-y-2 col-span-2 sm:col-span-1">
                <Label>Base Amount (₹)</Label>
                <Input name="amount" type="number" step="0.01" required className="h-11 rounded-xl font-bold" />
              </div>
              <div className="space-y-2 col-span-2 sm:col-span-1">
                <Label>GST Amount (₹) if applicable</Label>
                <Input name="gstAmount" type="number" step="0.01" className="h-11 rounded-xl" defaultValue="0" />
              </div>

              <div className="space-y-2 col-span-2 sm:col-span-1">
                <Label>Payment Mode</Label>
                <select name="paymentMode" required className="flex h-11 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <option value="bank">Bank Transfer</option>
                  <option value="upi">UPI</option>
                  <option value="card">Credit/Debit Card</option>
                  <option value="cash">Cash</option>
                  <option value="cheque">Cheque</option>
                </select>
              </div>
              <div className="space-y-2 col-span-2 sm:col-span-1">
                <Label>Reference/Txn ID</Label>
                <Input name="reference" className="h-11 rounded-xl" placeholder="UPI Ref / Cheque No" />
              </div>
              <div className="space-y-2 col-span-2">
                <Label className="flex items-center gap-1.5">
                  <GitBranch className="w-3.5 h-3.5" /> Branch
                </Label>
                <BranchSelect value={formBranchId} onChange={setFormBranchId} />
              </div>
            </div>
            
            <div className="flex justify-end gap-3 pt-6 border-t border-border mt-6">
              <Button type="button" variant="ghost" onClick={() => setIsCreateOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={createMutation.isPending} className="shadow-lg shadow-primary/20">Save Expense</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

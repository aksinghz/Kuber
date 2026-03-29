import { useApp } from "@/context/AppContext";
import { useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Plus, Trash2, ArrowRight, ArrowLeftRight } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";

function useMoneyTransfers(companyId: number | null) {
  return useQuery({
    queryKey: ["money-transfers", companyId],
    queryFn: async () => {
      const res = await fetch(`/api/companies/${companyId}/money-transfers`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch transfers");
      return res.json();
    },
    enabled: !!companyId,
  });
}

function useDeleteTransfer(companyId: number | null, onSuccess: () => void) {
  return useMutation({
    mutationFn: async (id: number) => {
      const res = await fetch(`/api/companies/${companyId}/money-transfers/${id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to delete transfer");
      return res.json();
    },
    onSuccess,
  });
}

const STATUS_COLORS: Record<string, string> = {
  completed: "bg-green-50 text-green-700",
  pending: "bg-yellow-50 text-yellow-700",
  failed: "bg-red-50 text-red-700",
};

export default function TransferredListPage() {
  const { activeCompanyId } = useApp();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, navigate] = useLocation();

  const { data: transfers, isLoading } = useMoneyTransfers(activeCompanyId);
  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["money-transfers", activeCompanyId] });
    queryClient.invalidateQueries({ queryKey: ["bank-accounts", activeCompanyId] });
  };

  const deleteMutation = useDeleteTransfer(activeCompanyId, () => {
    invalidate();
    toast({ title: "Transfer deleted and balances reverted" });
  });

  const totalTransferred = transfers?.reduce((sum: number, t: any) => sum + t.amount, 0) || 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Transferred List"
        description="History of all money transfers between accounts."
        action={
          <Button onClick={() => navigate("/transfer/new")} className="rounded-xl shadow-lg shadow-primary/20">
            <Plus className="w-4 h-4 mr-2" /> New Transfer
          </Button>
        }
      />

      <div className="bg-blue-50 rounded-2xl border border-blue-100 p-4 max-w-xs">
        <div className="flex items-center gap-2 mb-1">
          <ArrowLeftRight className="w-4 h-4 text-blue-600" />
          <p className="text-xs font-medium text-blue-600 uppercase tracking-wider">Total Transferred</p>
        </div>
        <p className="text-2xl font-bold text-blue-700">{formatCurrency(totalTransferred)}</p>
        <p className="text-xs text-blue-600/70 mt-0.5">{transfers?.length || 0} transfer{transfers?.length !== 1 ? "s" : ""}</p>
      </div>

      <div className="bg-card rounded-2xl shadow-sm border border-border/50 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-muted-foreground uppercase bg-secondary/50">
              <tr>
                <th className="px-6 py-4 font-semibold">Date</th>
                <th className="px-6 py-4 font-semibold">From</th>
                <th className="px-6 py-4 font-semibold"></th>
                <th className="px-6 py-4 font-semibold">To</th>
                <th className="px-6 py-4 font-semibold">Reference</th>
                <th className="px-6 py-4 font-semibold">Status</th>
                <th className="px-6 py-4 font-semibold text-right">Amount</th>
                <th className="px-6 py-4 font-semibold text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <tr key={i}><td colSpan={8} className="p-4"><Skeleton className="h-12 w-full rounded-lg" /></td></tr>
                ))
              ) : !transfers?.length ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-muted-foreground">
                    No transfers found. <button onClick={() => navigate("/transfer/new")} className="text-primary underline underline-offset-2">Make your first transfer</button>
                  </td>
                </tr>
              ) : transfers?.map((t: any) => (
                <tr key={t.id} className="hover:bg-muted/50 transition-colors">
                  <td className="px-6 py-4 text-muted-foreground">{formatDate(t.transferDate)}</td>
                  <td className="px-6 py-4">
                    <div className="font-medium">{t.fromAccountName || "Unknown"}</div>
                    <div className="text-xs text-muted-foreground">{t.fromBankName}</div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="p-1.5 bg-blue-50 rounded-lg w-fit">
                      <ArrowRight className="w-4 h-4 text-blue-600" />
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="font-medium">{t.toAccountName || "Unknown"}</div>
                    <div className="text-xs text-muted-foreground">{t.toBankName}</div>
                  </td>
                  <td className="px-6 py-4 text-muted-foreground text-sm">{t.referenceNo || "-"}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-medium capitalize ${STATUS_COLORS[t.status] || "bg-secondary text-secondary-foreground"}`}>
                      {t.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right font-bold text-blue-600">
                    {formatCurrency(t.amount)}
                  </td>
                  <td className="px-6 py-4 text-center">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-red-600 hover:bg-red-50"
                      onClick={() => confirm("Delete this transfer? This will revert the balance changes.") && deleteMutation.mutate(t.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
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

import { useState } from "react";
import { useApp } from "@/context/AppContext";
import { useGetPurchases, useGetContacts, useCreatePurchase, getGetPurchasesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { BranchFilter } from "@/components/BranchFilter";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Plus, ShoppingBag } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export default function Purchases() {
  const { activeCompanyId } = useApp();
  const [branchFilter, setBranchFilter] = useState("all");

  const { data: purchases, isLoading } = useGetPurchases(
    activeCompanyId as number,
    { branchId: branchFilter !== "all" ? parseInt(branchFilter) : undefined },
    { query: { enabled: !!activeCompanyId } }
  );

  return (
    <div className="space-y-6">
      <PageHeader 
        title="Purchase Orders" 
        description="Manage vendor bills and stock inwards."
        action={
          <Button className="rounded-xl shadow-lg shadow-primary/20" disabled>
            <Plus className="w-4 h-4 mr-2" /> New PO (Coming Soon)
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
                <th className="px-6 py-4 font-semibold">PO Details</th>
                <th className="px-6 py-4 font-semibold">Supplier</th>
                <th className="px-6 py-4 font-semibold">Status</th>
                <th className="px-6 py-4 font-semibold text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                Array.from({length: 3}).map((_, i) => (
                  <tr key={i}><td colSpan={4} className="p-4"><Skeleton className="h-12 w-full rounded-lg" /></td></tr>
                ))
              ) : purchases?.length === 0 ? (
                <tr><td colSpan={4} className="p-8 text-center text-muted-foreground">No purchase orders found.</td></tr>
              ) : purchases?.map((po) => (
                <tr key={po.id} className="hover:bg-muted/50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-accent/10 rounded-lg text-accent">
                        <ShoppingBag className="w-5 h-5" />
                      </div>
                      <div className="flex flex-col">
                        <span className="font-semibold text-foreground">{po.purchaseNumber}</span>
                        <span className="text-xs text-muted-foreground">{formatDate(po.purchaseDate)}</span>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 font-medium">{po.contactName || 'Vendor'}</td>
                  <td className="px-6 py-4">
                    <span className="px-2.5 py-1 rounded-full text-xs font-medium capitalize bg-secondary text-secondary-foreground border border-border">
                      {po.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right font-bold">
                    {formatCurrency(po.totalAmount)}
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

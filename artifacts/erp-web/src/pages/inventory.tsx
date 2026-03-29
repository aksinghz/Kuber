import { useState } from "react";
import { useApp } from "@/context/AppContext";
import { useGetInventory, useAdjustStock, getGetInventoryQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatCurrency } from "@/lib/utils";
import { AlertTriangle, ArchiveRestore, PackageSearch } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";

export default function Inventory() {
  const { activeCompanyId } = useApp();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [selectedProduct, setSelectedProduct] = useState<any>(null);

  const { data: inventory, isLoading } = useGetInventory(activeCompanyId as number, 
    { query: { enabled: !!activeCompanyId } }
  );

  const adjustMutation = useAdjustStock({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetInventoryQueryKey(activeCompanyId!) });
        setSelectedProduct(null);
        toast({ title: "Stock updated successfully" });
      },
      onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" })
    }
  });

  const handleAdjust = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const data = {
      productId: selectedProduct.productId,
      quantity: Number(fd.get("quantity")),
      type: fd.get("type") as any,
      reason: fd.get("reason") as string,
    };
    adjustMutation.mutate({ companyId: activeCompanyId!, data });
  };

  const totalValue = inventory?.reduce((acc, item) => acc + item.stockValue, 0) || 0;
  const lowStockItems = inventory?.filter(i => i.isLowStock).length || 0;

  return (
    <div className="space-y-6">
      <PageHeader 
        title="Inventory Tracking" 
        description="Monitor stock levels and asset valuation."
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
        <div className="bg-card p-5 rounded-2xl shadow-sm border border-border flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-muted-foreground">Total Inventory Value</p>
            <h3 className="text-2xl font-bold mt-1">{formatCurrency(totalValue)}</h3>
          </div>
          <div className="p-3 bg-primary/10 rounded-xl text-primary"><PackageSearch className="w-6 h-6"/></div>
        </div>
        <div className="bg-card p-5 rounded-2xl shadow-sm border border-red-500/20 flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-red-600/80">Low Stock Alerts</p>
            <h3 className="text-2xl font-bold mt-1 text-red-700">{lowStockItems} Items</h3>
          </div>
          <div className="p-3 bg-red-500/10 rounded-xl text-red-600"><AlertTriangle className="w-6 h-6"/></div>
        </div>
      </div>

      <div className="bg-card rounded-2xl shadow-sm border border-border/50 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-muted-foreground uppercase bg-secondary/50">
              <tr>
                <th className="px-6 py-4 font-semibold">Product</th>
                <th className="px-6 py-4 font-semibold text-center">In Stock</th>
                <th className="px-6 py-4 font-semibold text-center">Status</th>
                <th className="px-6 py-4 font-semibold text-right">Avg. Cost</th>
                <th className="px-6 py-4 font-semibold text-right">Value</th>
                <th className="px-6 py-4 font-semibold text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                Array.from({length: 5}).map((_, i) => (
                  <tr key={i}><td colSpan={6} className="p-4"><Skeleton className="h-12 w-full rounded-lg" /></td></tr>
                ))
              ) : inventory?.length === 0 ? (
                <tr><td colSpan={6} className="p-8 text-center text-muted-foreground">No inventory data.</td></tr>
              ) : inventory?.map((item) => (
                <tr key={item.productId} className="hover:bg-muted/50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="font-semibold text-foreground">{item.productName}</div>
                    <div className="text-xs text-muted-foreground">{item.sku}</div>
                  </td>
                  <td className="px-6 py-4 text-center font-bold text-lg">
                    {item.currentStock} <span className="text-xs font-normal text-muted-foreground">{item.unit}</span>
                  </td>
                  <td className="px-6 py-4 text-center">
                    {item.isLowStock ? (
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-red-100 text-red-800">
                        Low Stock
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
                        Healthy
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-right text-muted-foreground">{formatCurrency(item.purchasePrice)}</td>
                  <td className="px-6 py-4 text-right font-semibold">{formatCurrency(item.stockValue)}</td>
                  <td className="px-6 py-4 text-center">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => setSelectedProduct(item)}
                      className="rounded-lg h-8"
                    >
                      <ArchiveRestore className="w-3.5 h-3.5 mr-1.5" /> Adjust
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog open={!!selectedProduct} onOpenChange={(open) => !open && setSelectedProduct(null)}>
        <DialogContent className="sm:max-w-[425px] rounded-2xl">
          <DialogHeader>
            <DialogTitle>Adjust Stock: {selectedProduct?.productName}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAdjust} className="space-y-5 mt-4">
            <div className="p-4 bg-secondary/50 rounded-xl border border-border/50 text-center">
              <span className="text-sm text-muted-foreground">Current Stock</span>
              <div className="text-3xl font-display font-bold">{selectedProduct?.currentStock} <span className="text-base font-normal">{selectedProduct?.unit}</span></div>
            </div>

            <div className="space-y-2">
              <Label>Adjustment Type</Label>
              <select name="type" required className="flex h-11 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <option value="add">Add Stock (Inward)</option>
                <option value="subtract">Deduct Stock (Wastage/Damage)</option>
                <option value="set">Physical Count Match (Set exactly)</option>
              </select>
            </div>
            
            <div className="space-y-2">
              <Label>Quantity</Label>
              <Input name="quantity" type="number" step="0.01" required min="0.01" className="h-11 rounded-xl font-mono text-lg" placeholder="0.00" />
            </div>

            <div className="space-y-2">
              <Label>Reason / Note</Label>
              <Input name="reason" className="h-11 rounded-xl" placeholder="e.g., Found 2 extra during audit" required />
            </div>

            <div className="flex justify-end gap-3 pt-4">
              <Button type="button" variant="ghost" onClick={() => setSelectedProduct(null)}>Cancel</Button>
              <Button type="submit" disabled={adjustMutation.isPending} className="shadow-lg shadow-primary/20">
                Update Stock
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

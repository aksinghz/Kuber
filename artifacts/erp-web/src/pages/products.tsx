import { useState } from "react";
import { useApp } from "@/context/AppContext";
import { useGetProducts, useCreateProduct, useDeleteProduct, getGetProductsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatCurrency, cn } from "@/lib/utils";
import { Plus, Search, Trash2, Edit, Package, Layers } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";

export default function Products() {
  const { activeCompanyId } = useApp();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const { data: products, isLoading } = useGetProducts(activeCompanyId as number, 
    { search: search || undefined },
    { query: { enabled: !!activeCompanyId } }
  );

  const createMutation = useCreateProduct({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetProductsQueryKey(activeCompanyId!) });
        setIsCreateOpen(false);
        toast({ title: "Product added successfully" });
      },
      onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" })
    }
  });

  const deleteMutation = useDeleteProduct({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetProductsQueryKey(activeCompanyId!) });
        toast({ title: "Product deleted" });
      }
    }
  });

  const handleCreate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const data = {
      name: fd.get("name") as string,
      sku: fd.get("sku") as string || null,
      hsnCode: fd.get("hsnCode") as string || null,
      category: fd.get("category") as string || null,
      unit: fd.get("unit") as string || "PCS",
      productType: fd.get("productType") as any || "single",
      purchasePrice: Number(fd.get("purchasePrice") || 0),
      sellingPrice: Number(fd.get("sellingPrice") || 0),
      gstRate: Number(fd.get("gstRate") || 0),
      alertQuantity: fd.get("alertQuantity") ? Number(fd.get("alertQuantity")) : null,
    };
    createMutation.mutate({ companyId: activeCompanyId!, data });
  };

  return (
    <div className="space-y-6">
      <PageHeader 
        title="Product Master" 
        description="Manage your inventory items and services."
        action={
          <Button onClick={() => setIsCreateOpen(true)} className="rounded-xl shadow-lg shadow-primary/20 hover:-translate-y-0.5 transition-all">
            <Plus className="w-4 h-4 mr-2" /> Add Product
          </Button>
        }
      />

      <div className="bg-card rounded-2xl shadow-sm border border-border/50 p-4">
        <div className="relative w-full max-w-md">
          <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input 
            placeholder="Search products by name, SKU, category..." 
            className="pl-10 h-11 rounded-xl bg-background border-border"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="bg-card rounded-2xl shadow-sm border border-border/50 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-muted-foreground uppercase bg-secondary/50">
              <tr>
                <th className="px-6 py-4 font-semibold">Item Details</th>
                <th className="px-6 py-4 font-semibold">Category/Tax</th>
                <th className="px-6 py-4 font-semibold text-right">Purchase Price</th>
                <th className="px-6 py-4 font-semibold text-right">Selling Price</th>
                <th className="px-6 py-4 font-semibold text-center">Stock</th>
                <th className="px-6 py-4 font-semibold text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                Array.from({length: 5}).map((_, i) => (
                  <tr key={i}><td colSpan={6} className="p-4"><Skeleton className="h-12 w-full rounded-lg" /></td></tr>
                ))
              ) : products?.length === 0 ? (
                <tr><td colSpan={6} className="p-8 text-center text-muted-foreground">No products found.</td></tr>
              ) : products?.map((product) => (
                <tr key={product.id} className="hover:bg-muted/50 transition-colors group">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                        {product.productType === 'service' ? <Layers className="w-5 h-5 text-primary" /> : <Package className="w-5 h-5 text-primary" />}
                      </div>
                      <div className="flex flex-col">
                        <span className="font-semibold text-foreground">{product.name}</span>
                        <span className="text-xs text-muted-foreground font-mono mt-0.5">{product.sku || 'No SKU'}</span>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col space-y-1">
                      <span className="text-sm font-medium">{product.category || 'Uncategorized'}</span>
                      <span className="text-xs text-muted-foreground">GST: {product.gstRate}% {product.hsnCode && `| HSN: ${product.hsnCode}`}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right font-medium text-muted-foreground">
                    {formatCurrency(product.purchasePrice)}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <span className="font-semibold text-foreground">{formatCurrency(product.sellingPrice)}</span>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <span className={cn(
                      "px-2.5 py-1 rounded-md text-xs font-bold",
                      product.currentStock <= (product.alertQuantity || 0) ? "bg-red-100 text-red-700" : "bg-green-100 text-green-700"
                    )}>
                      {product.currentStock} {product.unit}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50"
                        onClick={() => {
                          if(confirm('Delete this product?')) {
                            deleteMutation.mutate({ companyId: activeCompanyId!, productId: product.id });
                          }
                        }}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-[700px] p-0 overflow-hidden rounded-2xl border-border/50 shadow-2xl">
          <DialogHeader className="px-6 py-5 border-b border-border bg-secondary/30">
            <DialogTitle className="text-xl font-display">Add New Product</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="p-6 space-y-6 max-h-[70vh] overflow-y-auto custom-scrollbar">
            <div className="grid grid-cols-2 gap-5">
              <div className="space-y-2 col-span-2 sm:col-span-1">
                <Label htmlFor="name">Product Name *</Label>
                <Input id="name" name="name" required className="h-11 rounded-xl" placeholder="Premium Widget" />
              </div>
              <div className="space-y-2 col-span-2 sm:col-span-1">
                <Label htmlFor="productType">Item Type *</Label>
                <select name="productType" required className="flex h-11 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <option value="single">Standard Product</option>
                  <option value="service">Service (Non-inventory)</option>
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="sku">SKU / Item Code</Label>
                <Input id="sku" name="sku" className="h-11 rounded-xl font-mono uppercase" placeholder="PRD-001" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="category">Category</Label>
                <Input id="category" name="category" className="h-11 rounded-xl" placeholder="Electronics" />
              </div>

              <div className="col-span-2 bg-secondary/30 p-4 rounded-xl border border-border/50 grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="purchasePrice">Purchase Price (₹) *</Label>
                  <Input id="purchasePrice" name="purchasePrice" type="number" step="0.01" required className="h-11 rounded-xl bg-background" defaultValue="0" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="sellingPrice">Selling Price (₹) *</Label>
                  <Input id="sellingPrice" name="sellingPrice" type="number" step="0.01" required className="h-11 rounded-xl bg-background border-primary/30 focus-visible:ring-primary/30" defaultValue="0" />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="gstRate">GST Rate (%) *</Label>
                <select name="gstRate" required className="flex h-11 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <option value="0">0% (Exempt)</option>
                  <option value="5">5%</option>
                  <option value="12">12%</option>
                  <option value="18">18%</option>
                  <option value="28">28%</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="hsnCode">HSN / SAC Code</Label>
                <Input id="hsnCode" name="hsnCode" className="h-11 rounded-xl font-mono" placeholder="8517" />
              </div>

              <div className="space-y-2">
                <Label htmlFor="unit">Unit of Measure *</Label>
                <Input id="unit" name="unit" required className="h-11 rounded-xl" defaultValue="PCS" placeholder="PCS, KGS, MTR" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="alertQuantity">Low Stock Alert Level</Label>
                <Input id="alertQuantity" name="alertQuantity" type="number" className="h-11 rounded-xl" defaultValue="5" />
              </div>
            </div>
            
            <div className="flex items-center justify-end gap-3 pt-6 border-t border-border">
              <Button type="button" variant="ghost" onClick={() => setIsCreateOpen(false)} className="rounded-xl h-11 px-6">Cancel</Button>
              <Button type="submit" disabled={createMutation.isPending} className="rounded-xl h-11 px-8 shadow-lg shadow-primary/20">
                {createMutation.isPending ? "Adding..." : "Add Product"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

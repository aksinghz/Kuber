import { useState } from "react";
import { useApp } from "@/context/AppContext";
import { useGetPurchases, useGetContacts, useCreatePurchase, getGetPurchasesQueryKey, useGetProducts } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BranchFilter } from "@/components/BranchFilter";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Plus, ShoppingBag, AlertTriangle, RotateCcw, FileText, Trash2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient as useQC } from "@tanstack/react-query";
import { useLocation } from "wouter";

const TABS = [
  { id: "orders", label: "Purchase Orders", icon: ShoppingBag },
  { id: "returns", label: "Purchase Returns", icon: RotateCcw },
  { id: "stock-alerts", label: "Stock Alerts", icon: AlertTriangle },
  { id: "quotations", label: "Quotations", icon: FileText },
];

const STATUS_COLORS: Record<string, string> = {
  received: "bg-green-50 text-green-700",
  pending: "bg-yellow-50 text-yellow-700",
  draft: "bg-secondary text-secondary-foreground",
  cancelled: "bg-red-50 text-red-700",
  quotation: "bg-blue-50 text-blue-700",
};

function PurchaseOrders() {
  const { activeCompanyId } = useApp();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [branchFilter, setBranchFilter] = useState("all");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isQuotation, setIsQuotation] = useState(false);
  const [selectedItems, setSelectedItems] = useState<any[]>([{ productId: "", quantity: 1, rate: 0 }]);

  const { data: purchases, isLoading } = useGetPurchases(
    activeCompanyId as number,
    { branchId: branchFilter !== "all" ? parseInt(branchFilter) : undefined },
    { query: { enabled: !!activeCompanyId } }
  );

  const { data: contacts } = useGetContacts(activeCompanyId as number, {}, {
    query: { enabled: !!activeCompanyId }
  });

  const { data: products } = useGetProducts(activeCompanyId as number, {}, {
    query: { enabled: !!activeCompanyId }
  });

  const createMutation = useCreatePurchase({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetPurchasesQueryKey(activeCompanyId!) });
        setIsCreateOpen(false);
        toast({ title: isQuotation ? "Quotation saved" : "Purchase order created" });
      }
    }
  });

  const addItem = () => setSelectedItems([...selectedItems, { productId: "", quantity: 1, rate: 0 }]);
  const removeItem = (i: number) => setSelectedItems(selectedItems.filter((_, idx) => idx !== i));
  const updateItem = (i: number, key: string, value: any) => {
    const updated = [...selectedItems];
    updated[i] = { ...updated[i], [key]: value };
    if (key === "productId" && value) {
      const p = products?.find((p: any) => p.id === parseInt(value));
      if (p) updated[i].rate = parseFloat(p.purchasePrice as any) || 0;
    }
    setSelectedItems(updated);
  };

  const handleCreate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const items = selectedItems.filter(i => i.productId).map(i => ({
      productId: parseInt(i.productId),
      quantity: parseFloat(i.quantity),
      rate: parseFloat(i.rate),
    }));
    if (!items.length) { toast({ title: "Add at least one item", variant: "destructive" }); return; }
    createMutation.mutate({
      companyId: activeCompanyId!,
      data: {
        contactId: fd.get("contactId") ? parseInt(fd.get("contactId") as string) : undefined,
        purchaseDate: fd.get("purchaseDate") as string,
        items,
        paidAmount: Number(fd.get("paidAmount") || 0),
        notes: fd.get("notes") as string,
        referenceNo: fd.get("referenceNo") as string,
        lcNo: fd.get("lcNo") as string,
        cnfAgent: fd.get("cnfAgent") as string,
        paymentMethod: fd.get("paymentMethod") as any,
        discount: Number(fd.get("discount") || 0),
        discountType: fd.get("discountType") as any,
        documentRef: fd.get("documentRef") as string,
        isQuotation,
      } as any
    });
  };

  const orders = purchases?.filter((p: any) => !p.isQuotation);

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <div className="flex gap-2">
          <Button onClick={() => { setIsQuotation(false); setIsCreateOpen(true); }} className="rounded-xl shadow-lg shadow-primary/20">
            <Plus className="w-4 h-4 mr-2" /> New Purchase Order
          </Button>
        </div>
      </div>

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
                <th className="px-6 py-4 font-semibold">Reference</th>
                <th className="px-6 py-4 font-semibold">Payment</th>
                <th className="px-6 py-4 font-semibold">Status</th>
                <th className="px-6 py-4 font-semibold text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <tr key={i}><td colSpan={6} className="p-4"><Skeleton className="h-12 w-full rounded-lg" /></td></tr>
                ))
              ) : !orders?.length ? (
                <tr><td colSpan={6} className="p-8 text-center text-muted-foreground">No purchase orders found.</td></tr>
              ) : orders?.map((po: any) => (
                <tr key={po.id} className="hover:bg-muted/50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-accent/10 rounded-lg text-accent">
                        <ShoppingBag className="w-5 h-5" />
                      </div>
                      <div>
                        <span className="font-semibold text-foreground block">{po.purchaseNumber}</span>
                        <span className="text-xs text-muted-foreground">{formatDate(po.purchaseDate)}</span>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 font-medium">{po.contactName || "Unknown"}</td>
                  <td className="px-6 py-4 text-sm text-muted-foreground">
                    {po.referenceNo && <div>Ref: {po.referenceNo}</div>}
                    {po.lcNo && <div>LC: {po.lcNo}</div>}
                    {po.cnfAgent && <div>CNF: {po.cnfAgent}</div>}
                    {!po.referenceNo && !po.lcNo && !po.cnfAgent && "-"}
                  </td>
                  <td className="px-6 py-4 capitalize text-sm text-muted-foreground">{po.paymentMethod || "-"}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-medium capitalize ${STATUS_COLORS[po.status] || "bg-secondary text-secondary-foreground"}`}>
                      {po.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right font-bold">{formatCurrency(po.totalAmount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-[680px] rounded-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{isQuotation ? "Create Quotation" : "Create Purchase Order"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4 mt-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Supplier</Label>
                <select name="contactId" className="flex h-10 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <option value="">Select supplier...</option>
                  {contacts?.filter((c: any) => c.type === "supplier" || c.type === "vendor" || !c.type).map((c: any) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Purchase Date</Label>
                <Input name="purchaseDate" type="date" required className="h-10 rounded-xl" defaultValue={new Date().toISOString().split("T")[0]} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Reference No.</Label>
                <Input name="referenceNo" className="h-10 rounded-xl" placeholder="REF-001" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">LC No.</Label>
                <Input name="lcNo" className="h-10 rounded-xl" placeholder="LC-001" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">CNF Agent</Label>
                <Input name="cnfAgent" className="h-10 rounded-xl" placeholder="Agent name" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Payment Method</Label>
                <select name="paymentMethod" className="flex h-10 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <option value="cash">Cash</option>
                  <option value="cheque">Cheque</option>
                  <option value="bank_transfer">Bank Transfer</option>
                  <option value="lc">LC (Letter of Credit)</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Discount</Label>
                <Input name="discount" type="number" step="0.01" className="h-10 rounded-xl" defaultValue="0" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Discount Type</Label>
                <select name="discountType" className="flex h-10 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <option value="fixed">Fixed Amount</option>
                  <option value="percent">Percentage</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Document Ref.</Label>
                <Input name="documentRef" className="h-10 rounded-xl" placeholder="Document reference" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Amount Paid (৳)</Label>
                <Input name="paidAmount" type="number" step="0.01" className="h-10 rounded-xl" defaultValue="0" />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <Label className="text-xs">Items</Label>
                <Button type="button" variant="outline" size="sm" className="rounded-xl h-7 text-xs" onClick={addItem}>
                  <Plus className="w-3 h-3 mr-1" /> Add Item
                </Button>
              </div>
              {selectedItems.map((item, i) => (
                <div key={i} className="flex gap-2 items-end">
                  <div className="flex-1">
                    <select
                      value={item.productId}
                      onChange={(e) => updateItem(i, "productId", e.target.value)}
                      className="flex h-9 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <option value="">Select product...</option>
                      {products?.map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                  </div>
                  <div className="w-20">
                    <Input
                      type="number"
                      min="1"
                      value={item.quantity}
                      onChange={(e) => updateItem(i, "quantity", e.target.value)}
                      className="h-9 rounded-xl text-center"
                      placeholder="Qty"
                    />
                  </div>
                  <div className="w-28">
                    <Input
                      type="number"
                      step="0.01"
                      value={item.rate}
                      onChange={(e) => updateItem(i, "rate", e.target.value)}
                      className="h-9 rounded-xl"
                      placeholder="Rate"
                    />
                  </div>
                  <Button type="button" variant="ghost" size="icon" className="h-9 w-9 text-red-500 flex-shrink-0"
                    onClick={() => removeItem(i)} disabled={selectedItems.length === 1}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Notes</Label>
              <Input name="notes" className="h-10 rounded-xl" placeholder="Optional notes..." />
            </div>

            <div className="flex items-center gap-2 py-2">
              <input
                type="checkbox"
                id="isQuotation"
                checked={isQuotation}
                onChange={(e) => setIsQuotation(e.target.checked)}
                className="rounded"
              />
              <Label htmlFor="isQuotation" className="text-sm cursor-pointer">Save as Quotation</Label>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-border">
              <Button type="button" variant="ghost" onClick={() => setIsCreateOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={createMutation.isPending} className="shadow-lg shadow-primary/20">
                {isQuotation ? "Save Quotation" : "Create PO"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function PurchaseReturns() {
  const { activeCompanyId } = useApp();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const { data: returns, isLoading } = useQuery({
    queryKey: ["purchase-returns", activeCompanyId],
    queryFn: async () => {
      const res = await fetch(`/api/companies/${activeCompanyId}/purchase-returns`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
    enabled: !!activeCompanyId,
  });

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await fetch(`/api/companies/${activeCompanyId}/purchase-returns`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to create");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["purchase-returns", activeCompanyId] });
      setIsCreateOpen(false);
      toast({ title: "Purchase return created" });
    },
  });

  const handleCreate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    createMutation.mutate({
      returnDate: fd.get("returnDate"),
      items: [{ productName: fd.get("productName"), quantity: Number(fd.get("quantity")), rate: Number(fd.get("rate")) }],
      totalAmount: Number(fd.get("totalAmount")),
      reason: fd.get("reason"),
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={() => setIsCreateOpen(true)} className="rounded-xl shadow-lg shadow-primary/20">
          <Plus className="w-4 h-4 mr-2" /> New Return
        </Button>
      </div>

      <div className="bg-card rounded-2xl shadow-sm border border-border/50 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-muted-foreground uppercase bg-secondary/50">
              <tr>
                <th className="px-6 py-4 font-semibold">Return #</th>
                <th className="px-6 py-4 font-semibold">Date</th>
                <th className="px-6 py-4 font-semibold">Supplier</th>
                <th className="px-6 py-4 font-semibold">Reason</th>
                <th className="px-6 py-4 font-semibold">Status</th>
                <th className="px-6 py-4 font-semibold text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <tr key={i}><td colSpan={6} className="p-4"><Skeleton className="h-10 w-full rounded-lg" /></td></tr>
                ))
              ) : !returns?.length ? (
                <tr><td colSpan={6} className="p-8 text-center text-muted-foreground">No purchase returns found.</td></tr>
              ) : returns?.map((r: any) => (
                <tr key={r.id} className="hover:bg-muted/50 transition-colors">
                  <td className="px-6 py-4 font-mono font-semibold">{r.returnNumber}</td>
                  <td className="px-6 py-4 text-muted-foreground">{formatDate(r.returnDate)}</td>
                  <td className="px-6 py-4">{r.contactName || "-"}</td>
                  <td className="px-6 py-4 max-w-xs truncate text-muted-foreground">{r.reason || "-"}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-medium capitalize ${STATUS_COLORS[r.status] || "bg-secondary text-secondary-foreground"}`}>
                      {r.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right font-bold">{formatCurrency(r.totalAmount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-[480px] rounded-2xl">
          <DialogHeader>
            <DialogTitle>Create Purchase Return</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4 mt-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5 col-span-2">
                <Label>Return Date</Label>
                <Input name="returnDate" type="date" required className="h-11 rounded-xl" defaultValue={new Date().toISOString().split("T")[0]} />
              </div>
              <div className="space-y-1.5 col-span-2">
                <Label>Product Name</Label>
                <Input name="productName" required className="h-11 rounded-xl" placeholder="Product name" />
              </div>
              <div className="space-y-1.5">
                <Label>Quantity</Label>
                <Input name="quantity" type="number" min="1" required className="h-11 rounded-xl" defaultValue="1" />
              </div>
              <div className="space-y-1.5">
                <Label>Rate (৳)</Label>
                <Input name="rate" type="number" step="0.01" className="h-11 rounded-xl" defaultValue="0" />
              </div>
              <div className="space-y-1.5 col-span-2">
                <Label>Total Amount (৳)</Label>
                <Input name="totalAmount" type="number" step="0.01" required className="h-11 rounded-xl" />
              </div>
              <div className="space-y-1.5 col-span-2">
                <Label>Reason</Label>
                <Input name="reason" className="h-11 rounded-xl" placeholder="Defective / Wrong product / Excess quantity..." />
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-4 border-t border-border">
              <Button type="button" variant="ghost" onClick={() => setIsCreateOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={createMutation.isPending}>Create Return</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function StockAlerts() {
  const { activeCompanyId } = useApp();
  const { data: alerts, isLoading } = useQuery({
    queryKey: ["stock-alerts", activeCompanyId],
    queryFn: async () => {
      const res = await fetch(`/api/companies/${activeCompanyId}/stock-alerts`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
    enabled: !!activeCompanyId,
  });

  return (
    <div className="space-y-4">
      <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl text-amber-800 text-sm flex items-center gap-2">
        <AlertTriangle className="w-4 h-4 flex-shrink-0" />
        Products listed here have stock at or below their reorder level.
      </div>

      <div className="bg-card rounded-2xl shadow-sm border border-border/50 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-muted-foreground uppercase bg-secondary/50">
              <tr>
                <th className="px-6 py-4 font-semibold">Product</th>
                <th className="px-6 py-4 font-semibold">SKU</th>
                <th className="px-6 py-4 font-semibold text-center">Current Stock</th>
                <th className="px-6 py-4 font-semibold text-center">Reorder Level</th>
                <th className="px-6 py-4 font-semibold text-right">Purchase Price</th>
                <th className="px-6 py-4 font-semibold text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <tr key={i}><td colSpan={6} className="p-4"><Skeleton className="h-10 w-full rounded-lg" /></td></tr>
                ))
              ) : !alerts?.length ? (
                <tr><td colSpan={6} className="p-8 text-center text-muted-foreground">
                  <div className="text-green-600 font-medium">All products are well-stocked!</div>
                  <div className="text-muted-foreground text-sm mt-1">No items below reorder level.</div>
                </td></tr>
              ) : alerts?.map((a: any) => (
                <tr key={a.productId} className="hover:bg-muted/50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-amber-500" />
                      <span className="font-medium">{a.productName}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 font-mono text-xs text-muted-foreground">{a.sku || "-"}</td>
                  <td className="px-6 py-4 text-center">
                    <span className={`font-bold text-base ${a.currentStock === 0 ? "text-red-600" : "text-amber-600"}`}>
                      {a.currentStock}
                    </span>
                    <span className="text-xs text-muted-foreground ml-1">{a.unit}</span>
                  </td>
                  <td className="px-6 py-4 text-center text-muted-foreground">{a.reorderLevel} {a.unit}</td>
                  <td className="px-6 py-4 text-right">{formatCurrency(a.purchasePrice)}</td>
                  <td className="px-6 py-4 text-center">
                    <Button size="sm" className="h-8 rounded-xl text-xs">
                      <Plus className="w-3 h-3 mr-1" /> Reorder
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

function Quotations() {
  const { activeCompanyId } = useApp();
  const { data: purchases, isLoading } = useGetPurchases(activeCompanyId as number, {}, {
    query: { enabled: !!activeCompanyId }
  });
  const quotations = purchases?.filter((p: any) => p.isQuotation);

  return (
    <div className="bg-card rounded-2xl shadow-sm border border-border/50 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="text-xs text-muted-foreground uppercase bg-secondary/50">
            <tr>
              <th className="px-6 py-4 font-semibold">Quotation #</th>
              <th className="px-6 py-4 font-semibold">Supplier</th>
              <th className="px-6 py-4 font-semibold">Date</th>
              <th className="px-6 py-4 font-semibold">Status</th>
              <th className="px-6 py-4 font-semibold text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {isLoading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <tr key={i}><td colSpan={5} className="p-4"><Skeleton className="h-10 w-full rounded-lg" /></td></tr>
              ))
            ) : !quotations?.length ? (
              <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">No quotations found. Create one from Purchase Orders tab.</td></tr>
            ) : quotations?.map((q: any) => (
              <tr key={q.id} className="hover:bg-muted/50 transition-colors">
                <td className="px-6 py-4 font-mono font-semibold">{q.purchaseNumber}</td>
                <td className="px-6 py-4">{q.contactName || "Unknown"}</td>
                <td className="px-6 py-4 text-muted-foreground">{formatDate(q.purchaseDate)}</td>
                <td className="px-6 py-4">
                  <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700">Quotation</span>
                </td>
                <td className="px-6 py-4 text-right font-bold">{formatCurrency(q.totalAmount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function Purchases() {
  const [activeTab, setActiveTab] = useState("orders");

  return (
    <div className="space-y-6">
      <PageHeader title="Purchases" description="Manage purchase orders, returns, and stock alerts." />

      <div className="flex gap-1 bg-secondary/50 p-1 rounded-2xl w-fit">
        {TABS.map(tab => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                activeTab === tab.id
                  ? "bg-background shadow-sm text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === "orders" && <PurchaseOrders />}
      {activeTab === "returns" && <PurchaseReturns />}
      {activeTab === "stock-alerts" && <StockAlerts />}
      {activeTab === "quotations" && <Quotations />}
    </div>
  );
}

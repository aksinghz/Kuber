import { useState } from "react";
import { useApp } from "@/context/AppContext";
import { useGetSales, useCreateSale, useGetContacts, useGetProducts, getGetSalesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { BranchFilter, BranchSelect } from "@/components/BranchFilter";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Plus, Search, FileText, Trash2, CheckCircle2, AlertCircle, GitBranch } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";

export default function Sales() {
  const { activeCompanyId } = useApp();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [branchFilter, setBranchFilter] = useState("all");
  const [formBranchId, setFormBranchId] = useState("");

  const { data: sales, isLoading } = useGetSales(
    activeCompanyId as number,
    { search: search || undefined, branchId: branchFilter !== "all" ? parseInt(branchFilter) : undefined },
    { query: { enabled: !!activeCompanyId } }
  );

  const { data: contacts } = useGetContacts(activeCompanyId as number, { type: 'customer' }, { query: { enabled: isCreateOpen } });
  const { data: products } = useGetProducts(activeCompanyId as number, {}, { query: { enabled: isCreateOpen } });

  // Simple line item state for creation
  const [lineItems, setLineItems] = useState([{ productId: "", quantity: 1, rate: 0 }]);
  const [contactId, setContactId] = useState("");

  const createMutation = useCreateSale({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetSalesQueryKey(activeCompanyId!) });
        setIsCreateOpen(false);
        setLineItems([{ productId: "", quantity: 1, rate: 0 }]);
        setFormBranchId("");
        toast({ title: "Invoice generated successfully" });
      },
      onError: (e: any) => toast({ title: "Error generating invoice", description: e.message, variant: "destructive" })
    }
  });

  const handleProductSelect = (index: number, val: string) => {
    const prod = products?.find(p => p.id.toString() === val);
    const newItems = [...lineItems];
    newItems[index] = { ...newItems[index], productId: val, rate: prod?.sellingPrice || 0 };
    setLineItems(newItems);
  };

  const handleCreate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const validItems = lineItems.filter(i => i.productId).map(i => ({
      productId: parseInt(i.productId),
      quantity: Number(i.quantity),
      rate: Number(i.rate)
    }));

    if (validItems.length === 0) {
      return toast({ title: "Validation Error", description: "Add at least one item", variant: "destructive" });
    }

    const data = {
      contactId: contactId ? parseInt(contactId) : null,
      invoiceDate: new Date().toISOString(),
      items: validItems,
      status: "sent" as const,
      paidAmount: 0,
      branchId: formBranchId ? parseInt(formBranchId) : null,
    };
    
    createMutation.mutate({ companyId: activeCompanyId!, data });
  };

  return (
    <div className="space-y-6">
      <PageHeader 
        title="Sales & Invoices" 
        description="Create and manage your billing."
        action={
          <Button onClick={() => setIsCreateOpen(true)} className="rounded-xl shadow-lg shadow-primary/20 hover:-translate-y-0.5 transition-all">
            <Plus className="w-4 h-4 mr-2" /> New Invoice
          </Button>
        }
      />

      <div className="bg-card rounded-2xl shadow-sm border border-border/50 p-4 flex flex-col sm:flex-row gap-4 items-center">
        <div className="relative w-full sm:max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search invoices..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9 h-9 rounded-xl text-sm"
          />
        </div>
        <div className="flex items-center gap-3 ml-auto">
          <Label className="text-sm font-medium whitespace-nowrap">Branch:</Label>
          <BranchFilter value={branchFilter} onChange={setBranchFilter} />
        </div>
      </div>

      <div className="bg-card rounded-2xl shadow-sm border border-border/50 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-muted-foreground uppercase bg-secondary/50">
              <tr>
                <th className="px-6 py-4 font-semibold">Invoice Details</th>
                <th className="px-6 py-4 font-semibold">Customer</th>
                <th className="px-6 py-4 font-semibold">Status</th>
                <th className="px-6 py-4 font-semibold text-right">Amount</th>
                <th className="px-6 py-4 font-semibold text-right">Due</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                Array.from({length: 5}).map((_, i) => (
                  <tr key={i}><td colSpan={5} className="p-4"><Skeleton className="h-12 w-full rounded-lg" /></td></tr>
                ))
              ) : sales?.length === 0 ? (
                <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">No invoices found.</td></tr>
              ) : sales?.map((sale) => (
                <tr key={sale.id} className="hover:bg-muted/50 transition-colors group cursor-pointer">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-primary/10 rounded-lg text-primary">
                        <FileText className="w-5 h-5" />
                      </div>
                      <div className="flex flex-col">
                        <span className="font-semibold text-foreground">{sale.invoiceNumber}</span>
                        <span className="text-xs text-muted-foreground">{formatDate(sale.invoiceDate)}</span>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 font-medium">
                    {sale.contactName || <span className="text-muted-foreground italic">Cash Sale</span>}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium capitalize border
                      ${sale.status === 'paid' ? 'bg-green-50 text-green-700 border-green-200' : 
                        sale.status === 'overdue' ? 'bg-red-50 text-red-700 border-red-200' : 
                        'bg-blue-50 text-blue-700 border-blue-200'}`}>
                      {sale.status === 'paid' && <CheckCircle2 className="w-3 h-3 mr-1" />}
                      {sale.status === 'overdue' && <AlertCircle className="w-3 h-3 mr-1" />}
                      {sale.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right font-bold text-foreground">
                    {formatCurrency(sale.totalAmount)}
                  </td>
                  <td className="px-6 py-4 text-right">
                    {sale.dueAmount > 0 ? (
                      <span className="font-semibold text-orange-600">{formatCurrency(sale.dueAmount)}</span>
                    ) : (
                      <span className="text-muted-foreground">-</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-[800px] p-0 overflow-hidden rounded-2xl border-border/50 shadow-2xl">
          <DialogHeader className="px-6 py-5 border-b border-border bg-secondary/30">
            <DialogTitle className="text-xl font-display">Create Invoice</DialogTitle>
            <DialogDescription>Quickly generate a tax invoice.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate} className="flex flex-col h-[70vh]">
            <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2 col-span-2 sm:col-span-1">
                  <Label>Customer</Label>
                  <select 
                    value={contactId} 
                    onChange={e => setContactId(e.target.value)}
                    className="flex h-11 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <option value="">-- Cash Sale --</option>
                    {contacts?.map(c => <option key={c.id} value={c.id}>{c.name} {c.gstin ? `(${c.gstin})` : ''}</option>)}
                  </select>
                </div>
                <div className="space-y-2 col-span-2 sm:col-span-1">
                  <Label className="flex items-center gap-1.5">
                    <GitBranch className="w-3.5 h-3.5" /> Branch
                  </Label>
                  <BranchSelect value={formBranchId} onChange={setFormBranchId} />
                </div>
              </div>

              <div className="border border-border/50 rounded-2xl overflow-hidden bg-card">
                <div className="bg-secondary/50 px-4 py-2 border-b border-border/50 font-semibold text-sm">Line Items</div>
                <div className="p-4 space-y-4">
                  {lineItems.map((item, idx) => (
                    <div key={idx} className="flex gap-3 items-start">
                      <div className="flex-1 space-y-1">
                        <Label className="text-xs">Product/Service</Label>
                        <select 
                          value={item.productId} 
                          onChange={e => handleProductSelect(idx, e.target.value)}
                          required
                          className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
                        >
                          <option value="">Select Item</option>
                          {products?.map(p => <option key={p.id} value={p.id}>{p.name} - {formatCurrency(p.sellingPrice)} (Stock: {p.currentStock})</option>)}
                        </select>
                      </div>
                      <div className="w-24 space-y-1">
                        <Label className="text-xs">Qty</Label>
                        <Input 
                          type="number" min="1" step="0.01" 
                          value={item.quantity} 
                          onChange={e => {
                            const newI = [...lineItems]; newI[idx].quantity = Number(e.target.value); setLineItems(newI);
                          }} 
                          className="h-10 rounded-lg" required 
                        />
                      </div>
                      <div className="w-32 space-y-1">
                        <Label className="text-xs">Rate</Label>
                        <Input 
                          type="number" min="0" step="0.01" 
                          value={item.rate} 
                          onChange={e => {
                            const newI = [...lineItems]; newI[idx].rate = Number(e.target.value); setLineItems(newI);
                          }} 
                          className="h-10 rounded-lg" required 
                        />
                      </div>
                      <div className="pt-6">
                        <Button type="button" variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10 h-10 w-10" onClick={() => {
                          const newI = [...lineItems]; newI.splice(idx, 1); setLineItems(newI);
                        }}>
                          <Trash2 className="w-4 h-4"/>
                        </Button>
                      </div>
                    </div>
                  ))}
                  <Button type="button" variant="outline" size="sm" onClick={() => setLineItems([...lineItems, { productId: "", quantity: 1, rate: 0 }])} className="mt-2 border-dashed border-2">
                    <Plus className="w-4 h-4 mr-1" /> Add Row
                  </Button>
                </div>
              </div>

            </div>
            
            <div className="p-6 border-t border-border bg-secondary/10 flex justify-between items-center shrink-0">
              <div className="text-sm text-muted-foreground">
                Total calculation and GST breakdown will be generated automatically.
              </div>
              <div className="flex gap-3">
                <Button type="button" variant="ghost" onClick={() => setIsCreateOpen(false)} className="rounded-xl px-6">Cancel</Button>
                <Button type="submit" disabled={createMutation.isPending} className="rounded-xl px-8 shadow-lg shadow-primary/20">
                  {createMutation.isPending ? "Generating..." : "Generate Invoice"}
                </Button>
              </div>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

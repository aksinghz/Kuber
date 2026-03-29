import { useState } from "react";
import { useApp } from "@/context/AppContext";
import { useGetContacts, useCreateContact, useDeleteContact, getGetContactsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BranchFilter, BranchSelect } from "@/components/BranchFilter";
import { formatCurrency } from "@/lib/utils";
import { Plus, Search, Trash2, Edit, Phone, Mail, Building, GitBranch } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";

export default function Contacts() {
  const { activeCompanyId } = useApp();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [branchFilter, setBranchFilter] = useState("all");
  const [formBranchId, setFormBranchId] = useState("");

  const { data: contacts, isLoading } = useGetContacts(
    activeCompanyId as number,
    {
      search: search || undefined,
      type: typeFilter !== 'all' ? typeFilter as any : undefined,
      branchId: branchFilter !== "all" ? parseInt(branchFilter) : undefined,
    },
    { query: { enabled: !!activeCompanyId } }
  );

  const createMutation = useCreateContact({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetContactsQueryKey(activeCompanyId!) });
        setIsCreateOpen(false);
        setFormBranchId("");
        toast({ title: "Contact created successfully" });
      },
      onError: (e: any) => toast({ title: "Error creating contact", description: e.message, variant: "destructive" })
    }
  });

  const deleteMutation = useDeleteContact({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetContactsQueryKey(activeCompanyId!) });
        toast({ title: "Contact deleted" });
      }
    }
  });

  const handleCreate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const data = {
      name: fd.get("name") as string,
      type: fd.get("type") as any,
      phone: fd.get("phone") as string || null,
      email: fd.get("email") as string || null,
      gstin: fd.get("gstin") as string || null,
      pan: fd.get("pan") as string || null,
      address: fd.get("address") as string || null,
      city: fd.get("city") as string || null,
      state: fd.get("state") as string || null,
      creditLimit: fd.get("creditLimit") ? Number(fd.get("creditLimit")) : null,
      branchId: formBranchId ? parseInt(formBranchId) : null,
    };
    createMutation.mutate({ companyId: activeCompanyId!, data });
  };

  return (
    <div className="space-y-6">
      <PageHeader 
        title="Contacts CRM" 
        description="Manage your customers, suppliers, and leads."
        action={
          <Button onClick={() => setIsCreateOpen(true)} className="rounded-xl shadow-lg shadow-primary/20 hover:-translate-y-0.5 transition-all">
            <Plus className="w-4 h-4 mr-2" /> Add Contact
          </Button>
        }
      />

      <div className="bg-card rounded-2xl shadow-sm border border-border/50 p-4 flex flex-col sm:flex-row gap-4 justify-between items-center">
        <div className="relative w-full sm:max-w-md">
          <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input 
            placeholder="Search contacts by name, phone, GSTIN..." 
            className="pl-10 h-11 rounded-xl bg-background border-border"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex gap-3 items-center">
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="w-[160px] h-11 rounded-xl">
              <SelectValue placeholder="Filter by type" />
            </SelectTrigger>
            <SelectContent className="rounded-xl">
              <SelectItem value="all">All Contacts</SelectItem>
              <SelectItem value="customer">Customers</SelectItem>
              <SelectItem value="supplier">Suppliers</SelectItem>
              <SelectItem value="lead">Leads</SelectItem>
              <SelectItem value="vendor">Vendors</SelectItem>
            </SelectContent>
          </Select>
          <BranchFilter value={branchFilter} onChange={setBranchFilter} className="w-36" />
        </div>
      </div>

      <div className="bg-card rounded-2xl shadow-sm border border-border/50 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-muted-foreground uppercase bg-secondary/50">
              <tr>
                <th className="px-6 py-4 font-semibold">Contact Info</th>
                <th className="px-6 py-4 font-semibold">Type</th>
                <th className="px-6 py-4 font-semibold">Tax Details</th>
                <th className="px-6 py-4 font-semibold text-right">Current Due</th>
                <th className="px-6 py-4 font-semibold text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                Array.from({length: 5}).map((_, i) => (
                  <tr key={i}><td colSpan={5} className="p-4"><Skeleton className="h-12 w-full rounded-lg" /></td></tr>
                ))
              ) : contacts?.length === 0 ? (
                <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">No contacts found matching your criteria.</td></tr>
              ) : contacts?.map((contact) => (
                <tr key={contact.id} className="hover:bg-muted/50 transition-colors group">
                  <td className="px-6 py-4">
                    <div className="flex flex-col">
                      <span className="font-semibold text-foreground text-base">{contact.name}</span>
                      <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                        {contact.phone && <span className="flex items-center"><Phone className="w-3 h-3 mr-1"/>{contact.phone}</span>}
                        {contact.email && <span className="flex items-center"><Mail className="w-3 h-3 mr-1"/>{contact.email}</span>}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="px-2.5 py-1 rounded-md text-xs font-medium capitalize bg-secondary text-secondary-foreground">
                      {contact.type}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col text-xs space-y-1">
                      {contact.gstin ? <span>GST: <span className="font-mono text-foreground">{contact.gstin}</span></span> : <span className="text-muted-foreground/50">No GSTIN</span>}
                      {contact.pan && <span>PAN: <span className="font-mono">{contact.pan}</span></span>}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <span className={`font-semibold ${contact.currentDue > 0 ? 'text-red-600' : contact.currentDue < 0 ? 'text-green-600' : ''}`}>
                      {formatCurrency(Math.abs(contact.currentDue))} {contact.currentDue > 0 ? 'Dr' : contact.currentDue < 0 ? 'Cr' : ''}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600 hover:text-blue-700 hover:bg-blue-50">
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50"
                        onClick={() => {
                          if(confirm('Are you sure you want to delete this contact?')) {
                            deleteMutation.mutate({ companyId: activeCompanyId!, contactId: contact.id });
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
        <DialogContent className="sm:max-w-[600px] p-0 overflow-hidden rounded-2xl border-border/50 shadow-2xl">
          <DialogHeader className="px-6 py-5 border-b border-border bg-secondary/30">
            <DialogTitle className="text-xl font-display">Add New Contact</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="p-6 space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2 col-span-2 sm:col-span-1">
                <Label htmlFor="type">Contact Type *</Label>
                <select name="type" required className="flex h-11 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50">
                  <option value="customer">Customer</option>
                  <option value="supplier">Supplier</option>
                  <option value="lead">Lead</option>
                  <option value="vendor">Vendor</option>
                </select>
              </div>
              <div className="space-y-2 col-span-2 sm:col-span-1">
                <Label htmlFor="name">Business/Person Name *</Label>
                <Input id="name" name="name" required className="h-11 rounded-xl" placeholder="Acme Corp" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Phone Number</Label>
                <Input id="phone" name="phone" className="h-11 rounded-xl" placeholder="+91 9876543210" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email Address</Label>
                <Input id="email" name="email" type="email" className="h-11 rounded-xl" placeholder="contact@acme.com" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="gstin">GSTIN</Label>
                <Input id="gstin" name="gstin" className="h-11 rounded-xl uppercase font-mono" placeholder="22AAAAA0000A1Z5" />
              </div>
              <div className="col-span-2 space-y-2">
                <Label className="flex items-center gap-1.5">
                  <GitBranch className="w-3.5 h-3.5" /> Branch
                </Label>
                <BranchSelect value={formBranchId} onChange={setFormBranchId} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="pan">PAN</Label>
                <Input id="pan" name="pan" className="h-11 rounded-xl uppercase font-mono" placeholder="ABCDE1234F" />
              </div>
              <div className="space-y-2 col-span-2">
                <Label htmlFor="address">Address & City</Label>
                <div className="flex gap-2">
                  <Input id="address" name="address" className="h-11 rounded-xl flex-1" placeholder="Street Address" />
                  <Input id="city" name="city" className="h-11 rounded-xl w-1/3" placeholder="City" />
                </div>
              </div>
            </div>
            
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
              <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)} className="rounded-xl h-11 px-6">Cancel</Button>
              <Button type="submit" disabled={createMutation.isPending} className="rounded-xl h-11 px-8 shadow-lg shadow-primary/20">
                {createMutation.isPending ? "Saving..." : "Save Contact"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

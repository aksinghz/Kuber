import { useState } from "react";
import { useApp } from "@/context/AppContext";
import {
  useGetBranches, useCreateBranch, useUpdateBranch, useDeleteBranch,
  getGetBranchesQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Plus, Pencil, Trash2, Building2, MapPin, Phone, Warehouse } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type BranchForm = {
  name: string;
  code: string;
  address: string;
  city: string;
  state: string;
  phone: string;
  email: string;
};

const EMPTY_FORM: BranchForm = {
  name: "", code: "", address: "", city: "", state: "", phone: "", email: "",
};

export default function Branches() {
  const { activeCompanyId } = useApp();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<BranchForm>(EMPTY_FORM);

  const { data: branches, isLoading } = useGetBranches(activeCompanyId as number, {
    query: { enabled: !!activeCompanyId },
  });

  const createMutation = useCreateBranch({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetBranchesQueryKey(activeCompanyId!) });
        handleClose();
        toast({ title: "Branch created successfully" });
      },
      onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
    },
  });

  const updateMutation = useUpdateBranch({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetBranchesQueryKey(activeCompanyId!) });
        handleClose();
        toast({ title: "Branch updated" });
      },
    },
  });

  const deleteMutation = useDeleteBranch({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetBranchesQueryKey(activeCompanyId!) });
        toast({ title: "Branch deleted" });
      },
    },
  });

  const handleOpen = (branch?: any) => {
    if (branch) {
      setEditingId(branch.id);
      setForm({
        name: branch.name || "",
        code: branch.code || "",
        address: branch.address || "",
        city: branch.city || "",
        state: branch.state || "",
        phone: branch.phone || "",
        email: branch.email || "",
      });
    } else {
      setEditingId(null);
      setForm(EMPTY_FORM);
    }
    setIsOpen(true);
  };

  const handleClose = () => {
    setIsOpen(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const data = {
      name: form.name,
      code: form.code || null,
      address: form.address || null,
      city: form.city || null,
      state: form.state || null,
      phone: form.phone || null,
      email: form.email || null,
    };
    if (editingId) {
      updateMutation.mutate({ companyId: activeCompanyId!, branchId: editingId, data });
    } else {
      createMutation.mutate({ companyId: activeCompanyId!, data });
    }
  };

  const handleDelete = (id: number) => {
    if (!confirm("Delete this branch? This cannot be undone.")) return;
    deleteMutation.mutate({ companyId: activeCompanyId!, branchId: id });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Branch Management"
        description="Create and manage your company branches."
        action={
          <Button onClick={() => handleOpen()} className="rounded-xl shadow-lg shadow-primary/20">
            <Plus className="w-4 h-4 mr-2" /> Add Branch
          </Button>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-52 rounded-2xl" />)
        ) : branches?.map((branch) => (
          <div
            key={branch.id}
            className="bg-card rounded-2xl p-6 shadow-sm border border-border/50 hover:shadow-md transition-all group relative"
          >
            <div className="absolute top-4 right-4 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <Button
                variant="ghost" size="icon"
                className="h-8 w-8 hover:bg-primary/10 hover:text-primary"
                onClick={() => handleOpen(branch)}
              >
                <Pencil className="w-4 h-4" />
              </Button>
              <Button
                variant="ghost" size="icon"
                className="h-8 w-8 hover:bg-destructive/10 text-destructive"
                onClick={() => handleDelete(branch.id)}
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>

            <div className="flex items-start gap-4 mb-4">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                <Building2 className="w-6 h-6 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-foreground truncate">{branch.name}</h3>
                {branch.code && (
                  <span className="text-xs font-mono text-muted-foreground bg-secondary px-2 py-0.5 rounded uppercase">
                    {branch.code}
                  </span>
                )}
              </div>
            </div>

            <div className="space-y-2 text-sm">
              {(branch.city || branch.state) && (
                <div className="flex items-center gap-2 text-muted-foreground">
                  <MapPin className="w-3.5 h-3.5 text-primary/60 flex-shrink-0" />
                  <span className="truncate">{[branch.city, branch.state].filter(Boolean).join(", ")}</span>
                </div>
              )}
              {branch.phone && (
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Phone className="w-3.5 h-3.5 text-primary/60 flex-shrink-0" />
                  <span>{branch.phone}</span>
                </div>
              )}
              <div className="flex items-center gap-2 text-muted-foreground">
                <Warehouse className="w-3.5 h-3.5 text-primary/60 flex-shrink-0" />
                <span>{branch.warehouseCount ?? 0} warehouse{(branch.warehouseCount ?? 0) !== 1 ? "s" : ""}</span>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-border flex items-center justify-between">
              <Badge variant={branch.isActive ? "default" : "secondary"} className="text-xs">
                {branch.isActive ? "Active" : "Inactive"}
              </Badge>
            </div>
          </div>
        ))}
        {!isLoading && branches?.length === 0 && (
          <div className="col-span-full py-16 text-center text-muted-foreground bg-card rounded-2xl border border-dashed border-border">
            <Building2 className="w-12 h-12 mx-auto mb-3 opacity-20" />
            <p className="font-medium">No branches yet</p>
            <p className="text-sm mt-1">Add your first branch to get started</p>
          </div>
        )}
      </div>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="sm:max-w-[580px] rounded-2xl">
          <DialogHeader>
            <DialogTitle>{editingId ? "Edit Branch" : "Add New Branch"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 mt-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2 col-span-2 sm:col-span-1">
                <Label>Branch Name *</Label>
                <Input
                  value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  required className="h-11 rounded-xl" placeholder="Main Branch"
                />
              </div>
              <div className="space-y-2 col-span-2 sm:col-span-1">
                <Label>Branch Code</Label>
                <Input
                  value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value }))}
                  className="h-11 rounded-xl" placeholder="HQ / BR-001"
                />
              </div>
              <div className="space-y-2 col-span-2">
                <Label>Address</Label>
                <Input
                  value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))}
                  className="h-11 rounded-xl" placeholder="Street address"
                />
              </div>
              <div className="space-y-2 col-span-2 sm:col-span-1">
                <Label>City</Label>
                <Input
                  value={form.city} onChange={e => setForm(f => ({ ...f, city: e.target.value }))}
                  className="h-11 rounded-xl" placeholder="Mumbai"
                />
              </div>
              <div className="space-y-2 col-span-2 sm:col-span-1">
                <Label>State</Label>
                <Input
                  value={form.state} onChange={e => setForm(f => ({ ...f, state: e.target.value }))}
                  className="h-11 rounded-xl" placeholder="Maharashtra"
                />
              </div>
              <div className="space-y-2 col-span-2 sm:col-span-1">
                <Label>Phone</Label>
                <Input
                  value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
                  className="h-11 rounded-xl" type="tel"
                />
              </div>
              <div className="space-y-2 col-span-2 sm:col-span-1">
                <Label>Email</Label>
                <Input
                  value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                  className="h-11 rounded-xl" type="email"
                />
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-4 border-t border-border">
              <Button type="button" variant="ghost" onClick={handleClose}>Cancel</Button>
              <Button
                type="submit"
                disabled={createMutation.isPending || updateMutation.isPending}
                className="shadow-lg shadow-primary/20"
              >
                {editingId ? "Update Branch" : "Create Branch"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

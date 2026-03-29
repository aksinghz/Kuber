import { useState } from "react";
import { useApp } from "@/context/AppContext";
import {
  useGetWarehouses, useCreateWarehouse, useUpdateWarehouse, useDeleteWarehouse,
  useGetBranches,
  getGetWarehousesQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Plus, Pencil, Trash2, Warehouse, Building2, MapPin } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";

type WarehouseForm = {
  name: string;
  code: string;
  address: string;
  branchId: string;
};

const EMPTY_FORM: WarehouseForm = { name: "", code: "", address: "", branchId: "" };

export default function Warehouses() {
  const { activeCompanyId } = useApp();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<WarehouseForm>(EMPTY_FORM);
  const [branchFilter, setBranchFilter] = useState<string>("all");

  const { data: warehouses, isLoading } = useGetWarehouses(
    activeCompanyId as number,
    { branchId: branchFilter !== "all" ? parseInt(branchFilter) : undefined },
    { query: { enabled: !!activeCompanyId } }
  );

  const { data: branches } = useGetBranches(activeCompanyId as number, {
    query: { enabled: !!activeCompanyId },
  });

  const createMutation = useCreateWarehouse({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetWarehousesQueryKey(activeCompanyId!) });
        handleClose();
        toast({ title: "Warehouse created successfully" });
      },
    },
  });

  const updateMutation = useUpdateWarehouse({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetWarehousesQueryKey(activeCompanyId!) });
        handleClose();
        toast({ title: "Warehouse updated" });
      },
    },
  });

  const deleteMutation = useDeleteWarehouse({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetWarehousesQueryKey(activeCompanyId!) });
        toast({ title: "Warehouse deleted" });
      },
    },
  });

  const handleOpen = (wh?: any) => {
    if (wh) {
      setEditingId(wh.id);
      setForm({
        name: wh.name || "",
        code: wh.code || "",
        address: wh.address || "",
        branchId: wh.branchId ? String(wh.branchId) : "",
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
      branchId: (form.branchId && form.branchId !== "none") ? parseInt(form.branchId) : null,
    };
    if (editingId) {
      updateMutation.mutate({ companyId: activeCompanyId!, warehouseId: editingId, data });
    } else {
      createMutation.mutate({ companyId: activeCompanyId!, data });
    }
  };

  const handleDelete = (id: number) => {
    if (!confirm("Delete this warehouse?")) return;
    deleteMutation.mutate({ companyId: activeCompanyId!, warehouseId: id });
  };

  const activeBranches = branches?.filter(b => b.isActive) ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Warehouse Management"
        description="Manage warehouses and link them to branches."
        action={
          <Button onClick={() => handleOpen()} className="rounded-xl shadow-lg shadow-primary/20">
            <Plus className="w-4 h-4 mr-2" /> Add Warehouse
          </Button>
        }
      />

      <div className="bg-card rounded-2xl shadow-sm border border-border/50 p-4 flex items-center gap-4">
        <Label className="text-sm font-medium whitespace-nowrap">Filter by Branch:</Label>
        <Select value={branchFilter} onValueChange={setBranchFilter}>
          <SelectTrigger className="w-48 rounded-xl h-9">
            <SelectValue placeholder="All Branches" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Branches</SelectItem>
            {activeBranches.map(b => (
              <SelectItem key={b.id} value={String(b.id)}>{b.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-44 rounded-2xl" />)
        ) : warehouses?.map((wh) => (
          <div
            key={wh.id}
            className="bg-card rounded-2xl p-6 shadow-sm border border-border/50 hover:shadow-md transition-all group relative"
          >
            <div className="absolute top-4 right-4 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <Button
                variant="ghost" size="icon"
                className="h-8 w-8 hover:bg-primary/10 hover:text-primary"
                onClick={() => handleOpen(wh)}
              >
                <Pencil className="w-4 h-4" />
              </Button>
              <Button
                variant="ghost" size="icon"
                className="h-8 w-8 hover:bg-destructive/10 text-destructive"
                onClick={() => handleDelete(wh.id)}
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>

            <div className="flex items-start gap-4 mb-4">
              <div className="w-12 h-12 rounded-xl bg-amber-500/10 flex items-center justify-center flex-shrink-0">
                <Warehouse className="w-6 h-6 text-amber-500" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-foreground truncate">{wh.name}</h3>
                {wh.code && (
                  <span className="text-xs font-mono text-muted-foreground bg-secondary px-2 py-0.5 rounded uppercase">
                    {wh.code}
                  </span>
                )}
              </div>
            </div>

            <div className="space-y-2 text-sm">
              {wh.branchName && (
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Building2 className="w-3.5 h-3.5 text-primary/60 flex-shrink-0" />
                  <span className="truncate">{wh.branchName}</span>
                </div>
              )}
              {wh.address && (
                <div className="flex items-center gap-2 text-muted-foreground">
                  <MapPin className="w-3.5 h-3.5 text-primary/60 flex-shrink-0" />
                  <span className="truncate">{wh.address}</span>
                </div>
              )}
            </div>

            <div className="mt-4 pt-4 border-t border-border">
              <Badge variant={wh.isActive ? "default" : "secondary"} className="text-xs">
                {wh.isActive ? "Active" : "Inactive"}
              </Badge>
            </div>
          </div>
        ))}
        {!isLoading && warehouses?.length === 0 && (
          <div className="col-span-full py-16 text-center text-muted-foreground bg-card rounded-2xl border border-dashed border-border">
            <Warehouse className="w-12 h-12 mx-auto mb-3 opacity-20" />
            <p className="font-medium">No warehouses yet</p>
            <p className="text-sm mt-1">Add your first warehouse to get started</p>
          </div>
        )}
      </div>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="sm:max-w-[500px] rounded-2xl">
          <DialogHeader>
            <DialogTitle>{editingId ? "Edit Warehouse" : "Add New Warehouse"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 mt-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2 col-span-2 sm:col-span-1">
                <Label>Warehouse Name *</Label>
                <Input
                  value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  required className="h-11 rounded-xl" placeholder="Main Warehouse"
                />
              </div>
              <div className="space-y-2 col-span-2 sm:col-span-1">
                <Label>Code</Label>
                <Input
                  value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value }))}
                  className="h-11 rounded-xl" placeholder="WH-001"
                />
              </div>
              <div className="space-y-2 col-span-2">
                <Label>Branch</Label>
                <Select value={form.branchId} onValueChange={v => setForm(f => ({ ...f, branchId: v }))}>
                  <SelectTrigger className="h-11 rounded-xl">
                    <SelectValue placeholder="Select branch (optional)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No branch</SelectItem>
                    {activeBranches.map(b => (
                      <SelectItem key={b.id} value={String(b.id)}>{b.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2 col-span-2">
                <Label>Address</Label>
                <Input
                  value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))}
                  className="h-11 rounded-xl"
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
                {editingId ? "Update Warehouse" : "Create Warehouse"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

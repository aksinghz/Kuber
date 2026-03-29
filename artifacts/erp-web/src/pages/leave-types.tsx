import { useState } from "react";
import { useApp } from "@/context/AppContext";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Plus, Pencil, Trash2, Calendar } from "lucide-react";

async function apiFetch(path: string, options?: RequestInit) {
  const res = await fetch(`/api${path}`, { credentials: "include", headers: { "Content-Type": "application/json" }, ...options });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export default function LeaveTypesPage() {
  const { activeCompanyId } = useApp();
  const qc = useQueryClient();
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState({ name: "", code: "", description: "", color: "#3B82F6", isPaid: true });

  const { data: leaveTypes = [], isLoading } = useQuery({
    queryKey: ["leave-types", activeCompanyId],
    queryFn: () => apiFetch(`/companies/${activeCompanyId}/leave-types`),
    enabled: !!activeCompanyId,
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => apiFetch(`/companies/${activeCompanyId}/leave-types`, { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["leave-types"] }); setIsOpen(false); toast({ title: "Leave type created" }); },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: any) => apiFetch(`/companies/${activeCompanyId}/leave-types/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["leave-types"] }); setIsOpen(false); toast({ title: "Leave type updated" }); },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiFetch(`/companies/${activeCompanyId}/leave-types/${id}`, { method: "DELETE" }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["leave-types"] }); toast({ title: "Leave type deleted" }); },
  });

  const openCreate = () => { setEditing(null); setForm({ name: "", code: "", description: "", color: "#3B82F6", isPaid: true }); setIsOpen(true); };
  const openEdit = (lt: any) => { setEditing(lt); setForm({ name: lt.name, code: lt.code, description: lt.description || "", color: lt.color || "#3B82F6", isPaid: lt.isPaid }); setIsOpen(true); };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editing) updateMutation.mutate({ id: editing.id, data: form });
    else createMutation.mutate(form);
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Leave Types" description="Configure types of leave available to employees."
        action={<Button onClick={openCreate} className="rounded-xl shadow-lg shadow-primary/20"><Plus className="w-4 h-4 mr-2" />Add Leave Type</Button>} />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {isLoading ? <p className="text-muted-foreground">Loading...</p> : leaveTypes.map((lt: any) => (
          <div key={lt.id} className="bg-card rounded-2xl p-5 border border-border/50 shadow-sm group hover:shadow-md transition-all">
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: lt.color + "30" }}>
                  <Calendar className="w-5 h-5" style={{ color: lt.color }} />
                </div>
                <div>
                  <h3 className="font-semibold text-foreground">{lt.name}</h3>
                  <code className="text-xs text-muted-foreground">{lt.code}</code>
                </div>
              </div>
              <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(lt)}><Pencil className="w-3.5 h-3.5" /></Button>
                <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => confirm("Delete?") && deleteMutation.mutate(lt.id)}><Trash2 className="w-3.5 h-3.5" /></Button>
              </div>
            </div>
            {lt.description && <p className="text-sm text-muted-foreground mb-3">{lt.description}</p>}
            <div className="flex gap-2">
              <Badge variant={lt.isPaid ? "default" : "secondary"}>{lt.isPaid ? "Paid" : "Unpaid"}</Badge>
              <Badge variant={lt.isActive ? "default" : "outline"}>{lt.isActive ? "Active" : "Inactive"}</Badge>
            </div>
          </div>
        ))}
        {leaveTypes.length === 0 && !isLoading && (
          <div className="col-span-full py-12 text-center text-muted-foreground bg-card rounded-2xl border border-dashed border-border">
            <Calendar className="w-12 h-12 mx-auto mb-3 opacity-20" />
            <p>No leave types configured yet.</p>
          </div>
        )}
      </div>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="sm:max-w-[480px] rounded-2xl">
          <DialogHeader><DialogTitle>{editing ? "Edit Leave Type" : "Add Leave Type"}</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 mt-2">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2 col-span-2">
                <Label>Name *</Label>
                <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required className="h-11 rounded-xl" placeholder="e.g. Casual Leave" />
              </div>
              <div className="space-y-2">
                <Label>Code *</Label>
                <Input value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value.toUpperCase() }))} required className="h-11 rounded-xl" placeholder="CL" />
              </div>
              <div className="space-y-2">
                <Label>Color</Label>
                <Input type="color" value={form.color} onChange={e => setForm(f => ({ ...f, color: e.target.value }))} className="h-11 rounded-xl" />
              </div>
              <div className="space-y-2 col-span-2">
                <Label>Description</Label>
                <Input value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} className="h-11 rounded-xl" />
              </div>
              <div className="flex items-center gap-3 col-span-2">
                <Switch checked={form.isPaid} onCheckedChange={v => setForm(f => ({ ...f, isPaid: v }))} />
                <Label>Paid Leave</Label>
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-4 border-t border-border">
              <Button type="button" variant="ghost" onClick={() => setIsOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>{editing ? "Update" : "Create"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

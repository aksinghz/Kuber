import { useState } from "react";
import { useApp } from "@/context/AppContext";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Plus, Settings2 } from "lucide-react";

async function apiFetch(path: string, options?: RequestInit) {
  const res = await fetch(`/api${path}`, { credentials: "include", headers: { "Content-Type": "application/json" }, ...options });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export default function LeaveDefinitionsPage() {
  const { activeCompanyId } = useApp();
  const qc = useQueryClient();
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [form, setForm] = useState({ leaveTypeId: "", annualLimit: "12", accrualType: "monthly", carryForwardEnabled: false, carryForwardLimit: "0", requiresApproval: true, noticeDays: "0" });

  const { data: leaveTypes = [] } = useQuery({ queryKey: ["leave-types", activeCompanyId], queryFn: () => apiFetch(`/companies/${activeCompanyId}/leave-types`), enabled: !!activeCompanyId });
  const { data: definitions = [], isLoading } = useQuery({ queryKey: ["leave-definitions", activeCompanyId], queryFn: () => apiFetch(`/companies/${activeCompanyId}/leave-definitions`), enabled: !!activeCompanyId });

  const createMutation = useMutation({
    mutationFn: (data: any) => apiFetch(`/companies/${activeCompanyId}/leave-definitions`, { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["leave-definitions"] }); setIsOpen(false); toast({ title: "Leave definition saved" }); },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate({ ...form, leaveTypeId: parseInt(form.leaveTypeId), annualLimit: parseFloat(form.annualLimit), carryForwardLimit: parseFloat(form.carryForwardLimit), noticeDays: parseInt(form.noticeDays) });
  };

  const getTypeName = (id: number) => leaveTypes.find((lt: any) => lt.id === id)?.name || "Unknown";

  return (
    <div className="space-y-6">
      <PageHeader title="Leave Definitions" description="Define accrual rules, limits, and carry forward settings for each leave type."
        action={<Button onClick={() => setIsOpen(true)} className="rounded-xl shadow-lg shadow-primary/20"><Plus className="w-4 h-4 mr-2" />Add Definition</Button>} />

      <div className="bg-card rounded-2xl border border-border/50 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="border-b border-border bg-muted/30">
            <tr>
              {["Leave Type", "Annual Limit", "Accrual", "Carry Forward", "Notice Days", "Approval"].map(h => (
                <th key={h} className="text-left px-4 py-3 font-medium text-muted-foreground">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan={6} className="text-center py-8 text-muted-foreground">Loading...</td></tr>
            ) : definitions.map((d: any) => (
              <tr key={d.id} className="border-b border-border/50 hover:bg-muted/20 transition-colors">
                <td className="px-4 py-3 font-medium">{getTypeName(d.leaveTypeId)}</td>
                <td className="px-4 py-3">{d.annualLimit} days</td>
                <td className="px-4 py-3 capitalize">{d.accrualType}</td>
                <td className="px-4 py-3">{d.carryForwardEnabled ? `Yes (${d.carryForwardLimit} max)` : "No"}</td>
                <td className="px-4 py-3">{d.noticeDays || 0} days</td>
                <td className="px-4 py-3">{d.requiresApproval ? "Required" : "Auto"}</td>
              </tr>
            ))}
            {definitions.length === 0 && !isLoading && (
              <tr><td colSpan={6} className="text-center py-12 text-muted-foreground">
                <Settings2 className="w-8 h-8 mx-auto mb-2 opacity-30" />No definitions configured.
              </td></tr>
            )}
          </tbody>
        </table>
      </div>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="sm:max-w-[520px] rounded-2xl">
          <DialogHeader><DialogTitle>Add Leave Definition</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 mt-2">
            <div className="space-y-2">
              <Label>Leave Type *</Label>
              <Select value={form.leaveTypeId} onValueChange={v => setForm(f => ({ ...f, leaveTypeId: v }))}>
                <SelectTrigger className="h-11 rounded-xl"><SelectValue placeholder="Select leave type" /></SelectTrigger>
                <SelectContent>{leaveTypes.map((lt: any) => <SelectItem key={lt.id} value={String(lt.id)}>{lt.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Annual Limit (days)</Label>
                <Input type="number" value={form.annualLimit} onChange={e => setForm(f => ({ ...f, annualLimit: e.target.value }))} className="h-11 rounded-xl" />
              </div>
              <div className="space-y-2">
                <Label>Accrual Type</Label>
                <Select value={form.accrualType} onValueChange={v => setForm(f => ({ ...f, accrualType: v }))}>
                  <SelectTrigger className="h-11 rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="monthly">Monthly</SelectItem>
                    <SelectItem value="quarterly">Quarterly</SelectItem>
                    <SelectItem value="yearly">Yearly</SelectItem>
                    <SelectItem value="immediate">Immediate</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Notice Days Required</Label>
                <Input type="number" value={form.noticeDays} onChange={e => setForm(f => ({ ...f, noticeDays: e.target.value }))} className="h-11 rounded-xl" />
              </div>
              <div className="space-y-2">
                <Label>Carry Forward Limit</Label>
                <Input type="number" value={form.carryForwardLimit} onChange={e => setForm(f => ({ ...f, carryForwardLimit: e.target.value }))} disabled={!form.carryForwardEnabled} className="h-11 rounded-xl" />
              </div>
            </div>
            <div className="flex gap-6">
              <div className="flex items-center gap-2">
                <Switch checked={form.carryForwardEnabled} onCheckedChange={v => setForm(f => ({ ...f, carryForwardEnabled: v }))} />
                <Label>Carry Forward</Label>
              </div>
              <div className="flex items-center gap-2">
                <Switch checked={form.requiresApproval} onCheckedChange={v => setForm(f => ({ ...f, requiresApproval: v }))} />
                <Label>Requires Approval</Label>
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-4 border-t border-border">
              <Button type="button" variant="ghost" onClick={() => setIsOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={createMutation.isPending || !form.leaveTypeId}>Create</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

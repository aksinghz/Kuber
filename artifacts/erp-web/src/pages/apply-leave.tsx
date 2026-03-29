import { useState } from "react";
import { useApp } from "@/context/AppContext";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { CalendarDays, Clock, CheckCircle, XCircle } from "lucide-react";

async function apiFetch(path: string, options?: RequestInit) {
  const res = await fetch(`/api${path}`, { credentials: "include", headers: { "Content-Type": "application/json" }, ...options });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800",
  approved: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-red-800",
  adjusted: "bg-blue-100 text-blue-800",
};

export default function ApplyLeavePage() {
  const { activeCompanyId } = useApp();
  const qc = useQueryClient();
  const { toast } = useToast();
  const [form, setForm] = useState({ employeeId: "", leaveTypeId: "", startDate: "", endDate: "", days: "1", reason: "" });

  const { data: leaveTypes = [] } = useQuery({ queryKey: ["leave-types", activeCompanyId], queryFn: () => apiFetch(`/companies/${activeCompanyId}/leave-types`), enabled: !!activeCompanyId });
  const { data: employees = [] } = useQuery({ queryKey: ["employees", activeCompanyId], queryFn: () => apiFetch(`/companies/${activeCompanyId}/employees`), enabled: !!activeCompanyId });
  const { data: requests = [], isLoading } = useQuery({ queryKey: ["leave-requests", activeCompanyId], queryFn: () => apiFetch(`/companies/${activeCompanyId}/leave-requests`), enabled: !!activeCompanyId });

  const applyMutation = useMutation({
    mutationFn: (data: any) => apiFetch(`/companies/${activeCompanyId}/leave-requests`, { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["leave-requests"] }); setForm({ employeeId: "", leaveTypeId: "", startDate: "", endDate: "", days: "1", reason: "" }); toast({ title: "Leave application submitted!" }); },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    applyMutation.mutate({ ...form, employeeId: parseInt(form.employeeId), leaveTypeId: parseInt(form.leaveTypeId), days: parseFloat(form.days) });
  };

  const calcDays = () => {
    if (form.startDate && form.endDate) {
      const start = new Date(form.startDate);
      const end = new Date(form.endDate);
      const diff = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1);
      setForm(f => ({ ...f, days: String(diff) }));
    }
  };

  const getEmployeeName = (id: number) => employees.find((e: any) => e.id === id)?.name || "Unknown";
  const getTypeName = (id: number) => leaveTypes.find((lt: any) => lt.id === id)?.name || "Unknown";

  return (
    <div className="space-y-6">
      <PageHeader title="Apply Leave" description="Submit a new leave application." />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-card rounded-2xl p-6 border border-border/50 shadow-sm">
          <h3 className="font-semibold text-foreground mb-4">New Application</h3>
          <form onSubmit={handleApply} className="space-y-4">
            <div className="space-y-2">
              <Label>Employee *</Label>
              <Select value={form.employeeId} onValueChange={v => setForm(f => ({ ...f, employeeId: v }))}>
                <SelectTrigger className="h-11 rounded-xl"><SelectValue placeholder="Select employee" /></SelectTrigger>
                <SelectContent>{employees.map((e: any) => <SelectItem key={e.id} value={String(e.id)}>{e.name} — {e.designation || "Staff"}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Leave Type *</Label>
              <Select value={form.leaveTypeId} onValueChange={v => setForm(f => ({ ...f, leaveTypeId: v }))}>
                <SelectTrigger className="h-11 rounded-xl"><SelectValue placeholder="Select leave type" /></SelectTrigger>
                <SelectContent>{leaveTypes.map((lt: any) => <SelectItem key={lt.id} value={String(lt.id)}>{lt.name} ({lt.code})</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Start Date *</Label>
                <Input type="date" value={form.startDate} onChange={e => { setForm(f => ({ ...f, startDate: e.target.value })); setTimeout(calcDays, 0); }} required className="h-11 rounded-xl" />
              </div>
              <div className="space-y-2">
                <Label>End Date *</Label>
                <Input type="date" value={form.endDate} onChange={e => { setForm(f => ({ ...f, endDate: e.target.value })); setTimeout(calcDays, 0); }} required className="h-11 rounded-xl" />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Number of Days</Label>
              <Input type="number" step="0.5" min="0.5" value={form.days} onChange={e => setForm(f => ({ ...f, days: e.target.value }))} className="h-11 rounded-xl" />
            </div>
            <div className="space-y-2">
              <Label>Reason</Label>
              <Textarea value={form.reason} onChange={e => setForm(f => ({ ...f, reason: e.target.value }))} className="rounded-xl" rows={3} placeholder="Briefly describe the reason..." />
            </div>
            <Button type="submit" className="w-full h-11 rounded-xl" disabled={applyMutation.isPending || !form.employeeId || !form.leaveTypeId}>
              {applyMutation.isPending ? "Submitting..." : "Submit Application"}
            </Button>
          </form>
        </div>

        <div className="bg-card rounded-2xl p-6 border border-border/50 shadow-sm">
          <h3 className="font-semibold text-foreground mb-4">Recent Applications</h3>
          <div className="space-y-3 max-h-[500px] overflow-y-auto">
            {isLoading ? <p className="text-muted-foreground text-sm">Loading...</p> : requests.slice(0, 15).map((r: any) => (
              <div key={r.id} className="flex items-start justify-between p-3 rounded-xl bg-muted/30 border border-border/30">
                <div className="flex gap-3">
                  <CalendarDays className="w-4 h-4 mt-0.5 text-primary flex-shrink-0" />
                  <div>
                    <p className="font-medium text-sm">{getEmployeeName(r.employeeId)}</p>
                    <p className="text-xs text-muted-foreground">{getTypeName(r.leaveTypeId)} • {r.days} day(s)</p>
                    <p className="text-xs text-muted-foreground">{r.startDate} → {r.endDate}</p>
                    {r.reason && <p className="text-xs text-muted-foreground mt-0.5 truncate max-w-[200px]">{r.reason}</p>}
                  </div>
                </div>
                <span className={`text-xs px-2 py-1 rounded-full font-medium ${STATUS_COLORS[r.status] || "bg-gray-100 text-gray-600"}`}>{r.status}</span>
              </div>
            ))}
            {requests.length === 0 && !isLoading && <p className="text-sm text-muted-foreground text-center py-8">No applications yet.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}

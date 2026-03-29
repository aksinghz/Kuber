import { useState } from "react";
import { useApp } from "@/context/AppContext";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Plus, Users, Clock, CheckCircle, XCircle, AlertCircle } from "lucide-react";

async function apiFetch(path: string, options?: RequestInit) {
  const res = await fetch(`/api${path}`, { credentials: "include", headers: { "Content-Type": "application/json" }, ...options });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: React.ElementType }> = {
  present: { label: "Present", color: "bg-green-100 text-green-800", icon: CheckCircle },
  absent: { label: "Absent", color: "bg-red-100 text-red-800", icon: XCircle },
  late: { label: "Late", color: "bg-yellow-100 text-yellow-800", icon: AlertCircle },
  half_day: { label: "Half Day", color: "bg-blue-100 text-blue-800", icon: Clock },
  on_leave: { label: "On Leave", color: "bg-purple-100 text-purple-800", icon: Clock },
};

export default function AttendancePage() {
  const { activeCompanyId } = useApp();
  const qc = useQueryClient();
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [form, setForm] = useState({ employeeId: "", date: new Date().toISOString().split("T")[0], checkIn: "", checkOut: "", status: "present", lateMinutes: "0", workHours: "8", notes: "" });

  const { data: attendance = [], isLoading } = useQuery({ queryKey: ["attendance", activeCompanyId], queryFn: () => apiFetch(`/companies/${activeCompanyId}/attendance`), enabled: !!activeCompanyId });
  const { data: employees = [] } = useQuery({ queryKey: ["employees", activeCompanyId], queryFn: () => apiFetch(`/companies/${activeCompanyId}/employees`), enabled: !!activeCompanyId });

  const createMutation = useMutation({
    mutationFn: (data: any) => apiFetch(`/companies/${activeCompanyId}/attendance`, { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["attendance"] }); setIsOpen(false); toast({ title: "Attendance recorded" }); },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const getEmployeeName = (id: number) => employees.find((e: any) => e.id === id)?.name || `#${id}`;

  const summary = {
    present: attendance.filter((a: any) => a.status === "present").length,
    absent: attendance.filter((a: any) => a.status === "absent").length,
    late: attendance.filter((a: any) => a.status === "late").length,
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate({ ...form, employeeId: parseInt(form.employeeId), lateMinutes: parseInt(form.lateMinutes), workHours: parseFloat(form.workHours) });
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Attendance" description="Track and manage employee attendance records."
        action={<Button onClick={() => setIsOpen(true)} className="rounded-xl shadow-lg shadow-primary/20"><Plus className="w-4 h-4 mr-2" />Mark Attendance</Button>} />

      <div className="grid grid-cols-3 gap-4">
        {[
          { label: "Present Today", value: summary.present, color: "text-green-600", bg: "bg-green-50" },
          { label: "Absent Today", value: summary.absent, color: "text-red-600", bg: "bg-red-50" },
          { label: "Late Today", value: summary.late, color: "text-yellow-600", bg: "bg-yellow-50" },
        ].map(s => (
          <div key={s.label} className={`rounded-2xl p-5 border border-border/50 ${s.bg}`}>
            <p className="text-sm text-muted-foreground">{s.label}</p>
            <p className={`text-3xl font-bold mt-1 ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>

      <div className="bg-card rounded-2xl border border-border/50 overflow-hidden shadow-sm">
        <div className="px-4 py-3 border-b border-border bg-muted/30">
          <h3 className="font-semibold text-sm text-foreground">All Records</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-border">
              <tr>{["Employee", "Date", "Check In", "Check Out", "Work Hours", "Late (min)", "Status"].map(h => <th key={h} className="text-left px-4 py-3 font-medium text-muted-foreground">{h}</th>)}</tr>
            </thead>
            <tbody>
              {isLoading ? <tr><td colSpan={7} className="text-center py-8 text-muted-foreground">Loading...</td></tr>
                : attendance.slice(0, 50).map((a: any) => {
                  const config = STATUS_CONFIG[a.status] || { label: a.status, color: "bg-gray-100 text-gray-600", icon: Clock };
                  return (
                    <tr key={a.id} className="border-b border-border/50 hover:bg-muted/20 transition-colors">
                      <td className="px-4 py-3 font-medium">{getEmployeeName(a.employeeId)}</td>
                      <td className="px-4 py-3 text-muted-foreground">{a.date}</td>
                      <td className="px-4 py-3">{a.checkIn || "—"}</td>
                      <td className="px-4 py-3">{a.checkOut || "—"}</td>
                      <td className="px-4 py-3">{a.workHours || 0}h</td>
                      <td className="px-4 py-3">{a.lateMinutes || 0}</td>
                      <td className="px-4 py-3"><span className={`text-xs px-2 py-1 rounded-full font-medium ${config.color}`}>{config.label}</span></td>
                    </tr>
                  );
                })}
              {attendance.length === 0 && !isLoading && <tr><td colSpan={7} className="text-center py-12 text-muted-foreground">
                <Users className="w-10 h-10 mx-auto mb-2 opacity-20" />No attendance records.
              </td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="sm:max-w-[520px] rounded-2xl">
          <DialogHeader><DialogTitle>Mark Attendance</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 mt-2">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2 col-span-2">
                <Label>Employee *</Label>
                <Select value={form.employeeId} onValueChange={v => setForm(f => ({ ...f, employeeId: v }))}>
                  <SelectTrigger className="h-11 rounded-xl"><SelectValue placeholder="Select employee" /></SelectTrigger>
                  <SelectContent>{employees.map((e: any) => <SelectItem key={e.id} value={String(e.id)}>{e.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Date *</Label>
                <Input type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} required className="h-11 rounded-xl" />
              </div>
              <div className="space-y-2">
                <Label>Status</Label>
                <Select value={form.status} onValueChange={v => setForm(f => ({ ...f, status: v }))}>
                  <SelectTrigger className="h-11 rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>{Object.entries(STATUS_CONFIG).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Check In</Label>
                <Input type="time" value={form.checkIn} onChange={e => setForm(f => ({ ...f, checkIn: e.target.value }))} className="h-11 rounded-xl" />
              </div>
              <div className="space-y-2">
                <Label>Check Out</Label>
                <Input type="time" value={form.checkOut} onChange={e => setForm(f => ({ ...f, checkOut: e.target.value }))} className="h-11 rounded-xl" />
              </div>
              <div className="space-y-2">
                <Label>Work Hours</Label>
                <Input type="number" step="0.5" value={form.workHours} onChange={e => setForm(f => ({ ...f, workHours: e.target.value }))} className="h-11 rounded-xl" />
              </div>
              <div className="space-y-2">
                <Label>Late Minutes</Label>
                <Input type="number" value={form.lateMinutes} onChange={e => setForm(f => ({ ...f, lateMinutes: e.target.value }))} className="h-11 rounded-xl" />
              </div>
              <div className="space-y-2 col-span-2">
                <Label>Notes</Label>
                <Input value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} className="h-11 rounded-xl" placeholder="Optional notes" />
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-4 border-t border-border">
              <Button type="button" variant="ghost" onClick={() => setIsOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={createMutation.isPending || !form.employeeId}>Record</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

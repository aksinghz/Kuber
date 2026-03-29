import { useState } from "react";
import { useApp } from "@/context/AppContext";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Plus, CheckCircle, XCircle, Clock, AlertCircle, Briefcase } from "lucide-react";

async function apiFetch(path: string, options?: RequestInit) {
  const res = await fetch(`/api${path}`, { credentials: "include", headers: { "Content-Type": "application/json" }, ...options });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

const PRIORITY_COLORS: Record<string, string> = {
  low: "bg-blue-100 text-blue-800",
  medium: "bg-yellow-100 text-yellow-800",
  high: "bg-orange-100 text-orange-800",
  critical: "bg-red-100 text-red-800",
};

export default function StaffWorkloadPage() {
  const { activeCompanyId } = useApp();
  const qc = useQueryClient();
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [form, setForm] = useState({ employeeId: "", taskTitle: "", taskDescription: "", priority: "medium", dueDate: "", estimatedHours: "4" });

  const { data: workload = [], isLoading } = useQuery({ queryKey: ["workload", activeCompanyId], queryFn: () => apiFetch(`/companies/${activeCompanyId}/workload`), enabled: !!activeCompanyId });
  const { data: employees = [] } = useQuery({ queryKey: ["employees", activeCompanyId], queryFn: () => apiFetch(`/companies/${activeCompanyId}/employees`), enabled: !!activeCompanyId });

  const createMutation = useMutation({
    mutationFn: (data: any) => apiFetch(`/companies/${activeCompanyId}/workload`, { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["workload"] }); setIsOpen(false); setForm({ employeeId: "", taskTitle: "", taskDescription: "", priority: "medium", dueDate: "", estimatedHours: "4" }); toast({ title: "Task assigned" }); },
  });

  const approveMutation = useMutation({
    mutationFn: (id: number) => apiFetch(`/companies/${activeCompanyId}/workload/${id}/approve`, { method: "PATCH" }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["workload"] }); toast({ title: "Task approved" }); },
  });

  const rejectMutation = useMutation({
    mutationFn: (id: number) => apiFetch(`/companies/${activeCompanyId}/workload/${id}/reject`, { method: "PATCH" }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["workload"] }); toast({ title: "Task rejected" }); },
  });

  const completeMutation = useMutation({
    mutationFn: ({ id, actualHours }: any) => apiFetch(`/companies/${activeCompanyId}/workload/${id}/complete`, { method: "PATCH", body: JSON.stringify({ actualHours }) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["workload"] }); toast({ title: "Task marked complete" }); },
  });

  const getEmployeeName = (id: number) => employees.find((e: any) => e.id === id)?.name || `#${id}`;

  const pending = workload.filter((w: any) => w.approvalStatus === "pending");
  const approved = workload.filter((w: any) => w.approvalStatus === "approved" && w.status !== "completed");
  const history = workload.filter((w: any) => w.status === "completed" || w.approvalStatus === "rejected");

  const TaskCard = ({ task }: { task: any }) => (
    <div className="bg-card rounded-2xl p-5 border border-border/50 shadow-sm">
      <div className="flex items-start justify-between mb-2">
        <div>
          <h4 className="font-semibold text-foreground">{task.taskTitle}</h4>
          <p className="text-xs text-muted-foreground mt-0.5">{getEmployeeName(task.employeeId)}</p>
        </div>
        <span className={`text-xs px-2 py-1 rounded-full font-medium ${PRIORITY_COLORS[task.priority] || ""}`}>{task.priority}</span>
      </div>
      {task.taskDescription && <p className="text-sm text-muted-foreground mb-3">{task.taskDescription}</p>}
      <div className="flex items-center gap-4 text-xs text-muted-foreground mb-3">
        {task.dueDate && <span className="flex items-center gap-1"><Clock className="w-3 h-3" />Due: {task.dueDate}</span>}
        {task.estimatedHours && <span>Est. {task.estimatedHours}h</span>}
        {task.actualHours && <span>Actual: {task.actualHours}h</span>}
      </div>
      <div className="flex gap-2">
        {task.approvalStatus === "pending" && <>
          <Button size="sm" variant="outline" className="text-xs border-green-300 text-green-700" onClick={() => approveMutation.mutate(task.id)}><CheckCircle className="w-3 h-3 mr-1" />Approve</Button>
          <Button size="sm" variant="outline" className="text-xs border-red-300 text-red-700" onClick={() => rejectMutation.mutate(task.id)}><XCircle className="w-3 h-3 mr-1" />Reject</Button>
        </>}
        {task.approvalStatus === "approved" && task.status !== "completed" && (
          <Button size="sm" variant="outline" className="text-xs" onClick={() => completeMutation.mutate({ id: task.id, actualHours: task.estimatedHours })}><CheckCircle className="w-3 h-3 mr-1" />Mark Complete</Button>
        )}
        <span className={`ml-auto text-xs px-2 py-1 rounded-full font-medium ${task.approvalStatus === "approved" ? "bg-green-100 text-green-800" : task.approvalStatus === "rejected" ? "bg-red-100 text-red-800" : "bg-yellow-100 text-yellow-800"}`}>
          {task.approvalStatus}
        </span>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <PageHeader title="Staff Workload" description="Allocate tasks, track progress, and manage approvals."
        action={<Button onClick={() => setIsOpen(true)} className="rounded-xl shadow-lg shadow-primary/20"><Plus className="w-4 h-4 mr-2" />Assign Task</Button>} />

      <div className="grid grid-cols-3 gap-4">
        {[
          { label: "Pending Approval", value: pending.length, color: "text-yellow-600" },
          { label: "Active Tasks", value: approved.length, color: "text-blue-600" },
          { label: "Completed", value: workload.filter((w: any) => w.status === "completed").length, color: "text-green-600" },
        ].map(s => (
          <div key={s.label} className="bg-card rounded-2xl p-4 border border-border/50 shadow-sm text-center">
            <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
            <p className="text-xs text-muted-foreground mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      <Tabs defaultValue="pending">
        <TabsList className="rounded-xl">
          <TabsTrigger value="pending">Pending ({pending.length})</TabsTrigger>
          <TabsTrigger value="active">Active ({approved.length})</TabsTrigger>
          <TabsTrigger value="history">History ({history.length})</TabsTrigger>
        </TabsList>
        <TabsContent value="pending" className="mt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {isLoading ? <p className="text-muted-foreground">Loading...</p> : pending.map((t: any) => <TaskCard key={t.id} task={t} />)}
            {pending.length === 0 && !isLoading && <div className="col-span-full py-12 text-center text-muted-foreground bg-card rounded-2xl border border-dashed border-border"><CheckCircle className="w-10 h-10 mx-auto mb-2 opacity-20" />No pending tasks.</div>}
          </div>
        </TabsContent>
        <TabsContent value="active" className="mt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {approved.map((t: any) => <TaskCard key={t.id} task={t} />)}
            {approved.length === 0 && <div className="col-span-full py-12 text-center text-muted-foreground bg-card rounded-2xl border border-dashed border-border"><Briefcase className="w-10 h-10 mx-auto mb-2 opacity-20" />No active tasks.</div>}
          </div>
        </TabsContent>
        <TabsContent value="history" className="mt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {history.map((t: any) => <TaskCard key={t.id} task={t} />)}
            {history.length === 0 && <div className="col-span-full py-12 text-center text-muted-foreground bg-card rounded-2xl border border-dashed border-border"><Clock className="w-10 h-10 mx-auto mb-2 opacity-20" />No history yet.</div>}
          </div>
        </TabsContent>
      </Tabs>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="sm:max-w-[520px] rounded-2xl">
          <DialogHeader><DialogTitle>Assign Task</DialogTitle></DialogHeader>
          <form onSubmit={e => { e.preventDefault(); createMutation.mutate({ ...form, employeeId: parseInt(form.employeeId), estimatedHours: parseFloat(form.estimatedHours) }); }} className="space-y-4 mt-2">
            <div className="space-y-2">
              <Label>Assign to *</Label>
              <Select value={form.employeeId} onValueChange={v => setForm(f => ({ ...f, employeeId: v }))}>
                <SelectTrigger className="h-11 rounded-xl"><SelectValue placeholder="Select employee" /></SelectTrigger>
                <SelectContent>{employees.map((e: any) => <SelectItem key={e.id} value={String(e.id)}>{e.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Task Title *</Label>
              <Input value={form.taskTitle} onChange={e => setForm(f => ({ ...f, taskTitle: e.target.value }))} required className="h-11 rounded-xl" placeholder="Task name" />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea value={form.taskDescription} onChange={e => setForm(f => ({ ...f, taskDescription: e.target.value }))} className="rounded-xl" rows={3} />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>Priority</Label>
                <Select value={form.priority} onValueChange={v => setForm(f => ({ ...f, priority: v }))}>
                  <SelectTrigger className="h-11 rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="critical">Critical</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Due Date</Label>
                <Input type="date" value={form.dueDate} onChange={e => setForm(f => ({ ...f, dueDate: e.target.value }))} className="h-11 rounded-xl" />
              </div>
              <div className="space-y-2">
                <Label>Est. Hours</Label>
                <Input type="number" value={form.estimatedHours} onChange={e => setForm(f => ({ ...f, estimatedHours: e.target.value }))} className="h-11 rounded-xl" />
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-4 border-t border-border">
              <Button type="button" variant="ghost" onClick={() => setIsOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={createMutation.isPending || !form.employeeId}>Assign Task</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

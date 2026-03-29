import { useState } from "react";
import { useApp } from "@/context/AppContext";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { CheckCircle, XCircle, Clock, CalendarDays } from "lucide-react";

async function apiFetch(path: string, options?: RequestInit) {
  const res = await fetch(`/api${path}`, { credentials: "include", headers: { "Content-Type": "application/json" }, ...options });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800 border-yellow-200",
  approved: "bg-green-100 text-green-800 border-green-200",
  rejected: "bg-red-100 text-red-800 border-red-200",
};

export default function LeaveApprovalsPage() {
  const { activeCompanyId } = useApp();
  const qc = useQueryClient();
  const { toast } = useToast();
  const [selected, setSelected] = useState<any>(null);
  const [actionType, setActionType] = useState<"approve" | "reject" | null>(null);
  const [remarks, setRemarks] = useState("");

  const { data: requests = [], isLoading } = useQuery({ queryKey: ["leave-requests", activeCompanyId], queryFn: () => apiFetch(`/companies/${activeCompanyId}/leave-requests`), enabled: !!activeCompanyId });
  const { data: employees = [] } = useQuery({ queryKey: ["employees", activeCompanyId], queryFn: () => apiFetch(`/companies/${activeCompanyId}/employees`), enabled: !!activeCompanyId });
  const { data: leaveTypes = [] } = useQuery({ queryKey: ["leave-types", activeCompanyId], queryFn: () => apiFetch(`/companies/${activeCompanyId}/leave-types`), enabled: !!activeCompanyId });

  const approveMutation = useMutation({
    mutationFn: ({ id, data }: any) => apiFetch(`/companies/${activeCompanyId}/leave-requests/${id}/approve`, { method: "PATCH", body: JSON.stringify(data) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["leave-requests"] }); setSelected(null); toast({ title: "Leave approved!" }); },
  });
  const rejectMutation = useMutation({
    mutationFn: ({ id, data }: any) => apiFetch(`/companies/${activeCompanyId}/leave-requests/${id}/reject`, { method: "PATCH", body: JSON.stringify(data) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["leave-requests"] }); setSelected(null); toast({ title: "Leave rejected" }); },
  });

  const getEmployee = (id: number) => employees.find((e: any) => e.id === id);
  const getTypeName = (id: number) => leaveTypes.find((lt: any) => lt.id === id)?.name || "Unknown";

  const pending = requests.filter((r: any) => r.status === "pending");
  const others = requests.filter((r: any) => r.status !== "pending");

  const handleAction = () => {
    if (!selected) return;
    if (actionType === "approve") approveMutation.mutate({ id: selected.id, data: { approverName: "Manager", remarks } });
    else if (actionType === "reject") rejectMutation.mutate({ id: selected.id, data: { rejectionReason: remarks, approverName: "Manager" } });
    setRemarks("");
    setActionType(null);
  };

  const openAction = (req: any, type: "approve" | "reject") => { setSelected(req); setActionType(type); };

  return (
    <div className="space-y-6">
      <PageHeader title="Leave Approvals" description="Review and action pending leave requests." />

      <div className="space-y-4">
        <h3 className="font-semibold text-foreground flex items-center gap-2"><Clock className="w-4 h-4 text-yellow-500" /> Pending ({pending.length})</h3>
        {isLoading ? <p className="text-muted-foreground">Loading...</p> : pending.length === 0 ? (
          <div className="bg-card rounded-2xl p-8 text-center text-muted-foreground border border-dashed border-border">
            <CheckCircle className="w-10 h-10 mx-auto mb-2 opacity-20" />All clear! No pending requests.
          </div>
        ) : (
          <div className="grid gap-4">
            {pending.map((r: any) => {
              const emp = getEmployee(r.employeeId);
              return (
                <div key={r.id} className="bg-card rounded-2xl p-5 border border-border/50 shadow-sm flex flex-col sm:flex-row gap-4 sm:items-center justify-between">
                  <div className="flex gap-4">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center font-bold text-primary flex-shrink-0">
                      {emp?.name?.charAt(0) || "?"}
                    </div>
                    <div>
                      <p className="font-semibold">{emp?.name || `Employee #${r.employeeId}`}</p>
                      <p className="text-sm text-muted-foreground">{getTypeName(r.leaveTypeId)} • {r.days} day(s)</p>
                      <p className="text-sm text-muted-foreground">{r.startDate} → {r.endDate}</p>
                      {r.reason && <p className="text-sm text-muted-foreground mt-1 italic">"{r.reason}"</p>}
                    </div>
                  </div>
                  <div className="flex gap-2 flex-shrink-0">
                    <Button size="sm" variant="outline" className="border-green-300 text-green-700 hover:bg-green-50" onClick={() => openAction(r, "approve")}><CheckCircle className="w-4 h-4 mr-1" />Approve</Button>
                    <Button size="sm" variant="outline" className="border-red-300 text-red-700 hover:bg-red-50" onClick={() => openAction(r, "reject")}><XCircle className="w-4 h-4 mr-1" />Reject</Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <h3 className="font-semibold text-foreground mt-6 flex items-center gap-2"><CalendarDays className="w-4 h-4 text-primary" /> Recent Decisions</h3>
        <div className="bg-card rounded-2xl border border-border/50 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="border-b border-border bg-muted/30">
              <tr>{["Employee", "Type", "Dates", "Days", "Status"].map(h => <th key={h} className="text-left px-4 py-3 font-medium text-muted-foreground">{h}</th>)}</tr>
            </thead>
            <tbody>
              {others.slice(0, 20).map((r: any) => (
                <tr key={r.id} className="border-b border-border/50 hover:bg-muted/20 transition-colors">
                  <td className="px-4 py-3">{getEmployee(r.employeeId)?.name || `#${r.employeeId}`}</td>
                  <td className="px-4 py-3">{getTypeName(r.leaveTypeId)}</td>
                  <td className="px-4 py-3 text-muted-foreground">{r.startDate} → {r.endDate}</td>
                  <td className="px-4 py-3">{r.days}</td>
                  <td className="px-4 py-3"><span className={`text-xs px-2 py-1 rounded-full font-medium border ${STATUS_COLORS[r.status] || ""}`}>{r.status}</span></td>
                </tr>
              ))}
              {others.length === 0 && <tr><td colSpan={5} className="text-center py-8 text-muted-foreground">No decisions yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog open={!!selected && !!actionType} onOpenChange={() => { setSelected(null); setActionType(null); }}>
        <DialogContent className="sm:max-w-[400px] rounded-2xl">
          <DialogHeader><DialogTitle>{actionType === "approve" ? "Approve Leave" : "Reject Leave"}</DialogTitle></DialogHeader>
          <div className="space-y-4 mt-2">
            {selected && (
              <div className="bg-muted/30 rounded-xl p-4">
                <p className="font-medium">{getEmployee(selected.employeeId)?.name}</p>
                <p className="text-sm text-muted-foreground">{getTypeName(selected.leaveTypeId)} • {selected.days} day(s)</p>
                <p className="text-sm text-muted-foreground">{selected.startDate} → {selected.endDate}</p>
              </div>
            )}
            <div className="space-y-2">
              <label className="text-sm font-medium">Remarks (optional)</label>
              <Textarea value={remarks} onChange={e => setRemarks(e.target.value)} className="rounded-xl" rows={3} placeholder="Add any remarks..." />
            </div>
            <div className="flex justify-end gap-3">
              <Button variant="ghost" onClick={() => { setSelected(null); setActionType(null); }}>Cancel</Button>
              <Button onClick={handleAction} className={actionType === "approve" ? "bg-green-600 hover:bg-green-700 text-white" : "bg-red-600 hover:bg-red-700 text-white"} disabled={approveMutation.isPending || rejectMutation.isPending}>
                {actionType === "approve" ? "Confirm Approval" : "Confirm Rejection"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

import { useState } from "react";
import { useApp } from "@/context/AppContext";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { DollarSign, Plus, CheckCircle, FileText } from "lucide-react";

async function apiFetch(path: string, options?: RequestInit) {
  const res = await fetch(`/api${path}`, { credentials: "include", headers: { "Content-Type": "application/json" }, ...options });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

const formatCurrency = (v: any) => `₹${parseFloat(v || 0).toLocaleString("en-IN")}`;

export default function PayrollPage() {
  const { activeCompanyId } = useApp();
  const qc = useQueryClient();
  const { toast } = useToast();
  const [isProcessOpen, setIsProcessOpen] = useState(false);
  const [isCompOpen, setIsCompOpen] = useState(false);
  const [pForm, setPForm] = useState({ employeeId: "", month: new Date().getMonth() + 1, year: new Date().getFullYear(), basicSalary: "", totalAllowances: "0", totalDeductions: "0", workingDays: "26", presentDays: "26", leaveDays: "0" });
  const [cForm, setCForm] = useState({ name: "", type: "allowance", calculationType: "fixed", value: "0", isDefault: false });

  const { data: payrollRecords = [], isLoading } = useQuery({ queryKey: ["payroll", activeCompanyId], queryFn: () => apiFetch(`/companies/${activeCompanyId}/payroll`), enabled: !!activeCompanyId });
  const { data: employees = [] } = useQuery({ queryKey: ["employees", activeCompanyId], queryFn: () => apiFetch(`/companies/${activeCompanyId}/employees`), enabled: !!activeCompanyId });
  const { data: components = [] } = useQuery({ queryKey: ["salary-components", activeCompanyId], queryFn: () => apiFetch(`/companies/${activeCompanyId}/salary-components`), enabled: !!activeCompanyId });

  const processMutation = useMutation({
    mutationFn: (data: any) => apiFetch(`/companies/${activeCompanyId}/payroll/process`, { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["payroll"] }); setIsProcessOpen(false); toast({ title: "Payroll processed" }); },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const finalizeMutation = useMutation({
    mutationFn: (id: number) => apiFetch(`/companies/${activeCompanyId}/payroll/${id}/finalize`, { method: "PATCH" }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["payroll"] }); toast({ title: "Payroll finalized" }); },
  });

  const createCompMutation = useMutation({
    mutationFn: (data: any) => apiFetch(`/companies/${activeCompanyId}/salary-components`, { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["salary-components"] }); setIsCompOpen(false); toast({ title: "Salary component added" }); },
  });

  const getEmployeeName = (id: number) => employees.find((e: any) => e.id === id)?.name || `#${id}`;
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  const totalNetPayroll = payrollRecords.filter((r: any) => r.status === "finalized").reduce((sum: number, r: any) => sum + parseFloat(r.netSalary || 0), 0);

  return (
    <div className="space-y-6">
      <PageHeader title="Payroll" description="Process and manage employee payroll." />

      <Tabs defaultValue="processing">
        <TabsList className="rounded-xl">
          <TabsTrigger value="processing">Processing</TabsTrigger>
          <TabsTrigger value="components">Salary Components</TabsTrigger>
          <TabsTrigger value="reports">Reports</TabsTrigger>
        </TabsList>

        <TabsContent value="processing" className="mt-6 space-y-4">
          <div className="flex justify-between items-center">
            <div className="flex gap-3">
              <div className="bg-green-50 rounded-xl p-4 border border-green-100">
                <p className="text-xs text-muted-foreground">Total Finalized</p>
                <p className="text-xl font-bold text-green-700">{formatCurrency(totalNetPayroll)}</p>
              </div>
              <div className="bg-blue-50 rounded-xl p-4 border border-blue-100">
                <p className="text-xs text-muted-foreground">Total Records</p>
                <p className="text-xl font-bold text-blue-700">{payrollRecords.length}</p>
              </div>
            </div>
            <Button onClick={() => setIsProcessOpen(true)} className="rounded-xl shadow-lg shadow-primary/20"><Plus className="w-4 h-4 mr-2" />Process Payroll</Button>
          </div>

          <div className="bg-card rounded-2xl border border-border/50 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="border-b border-border bg-muted/30">
                <tr>{["Employee", "Period", "Basic", "Allowances", "Deductions", "Net Salary", "Status", "Action"].map(h => <th key={h} className="text-left px-4 py-3 font-medium text-muted-foreground">{h}</th>)}</tr>
              </thead>
              <tbody>
                {isLoading ? <tr><td colSpan={8} className="text-center py-8 text-muted-foreground">Loading...</td></tr>
                  : payrollRecords.map((r: any) => (
                    <tr key={r.id} className="border-b border-border/50 hover:bg-muted/20 transition-colors">
                      <td className="px-4 py-3 font-medium">{getEmployeeName(r.employeeId)}</td>
                      <td className="px-4 py-3 text-muted-foreground">{months[r.month - 1]} {r.year}</td>
                      <td className="px-4 py-3">{formatCurrency(r.basicSalary)}</td>
                      <td className="px-4 py-3 text-green-600">{formatCurrency(r.totalAllowances)}</td>
                      <td className="px-4 py-3 text-red-600">-{formatCurrency(r.totalDeductions)}</td>
                      <td className="px-4 py-3 font-semibold">{formatCurrency(r.netSalary)}</td>
                      <td className="px-4 py-3">
                        <span className={`text-xs px-2 py-1 rounded-full font-medium ${r.status === "finalized" ? "bg-green-100 text-green-800" : "bg-yellow-100 text-yellow-800"}`}>{r.status}</span>
                      </td>
                      <td className="px-4 py-3">
                        {r.status === "draft" && <Button size="sm" variant="outline" className="text-xs" onClick={() => finalizeMutation.mutate(r.id)}><CheckCircle className="w-3 h-3 mr-1" />Finalize</Button>}
                      </td>
                    </tr>
                  ))}
                {payrollRecords.length === 0 && !isLoading && <tr><td colSpan={8} className="text-center py-12 text-muted-foreground"><DollarSign className="w-10 h-10 mx-auto mb-2 opacity-20" />No payroll records.</td></tr>}
              </tbody>
            </table>
          </div>
        </TabsContent>

        <TabsContent value="components" className="mt-6 space-y-4">
          <div className="flex justify-end">
            <Button onClick={() => setIsCompOpen(true)} className="rounded-xl shadow-lg shadow-primary/20"><Plus className="w-4 h-4 mr-2" />Add Component</Button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {components.map((c: any) => (
              <div key={c.id} className="bg-card rounded-2xl p-4 border border-border/50 shadow-sm">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-semibold text-foreground">{c.name}</p>
                    <p className="text-xs text-muted-foreground mt-0.5 capitalize">{c.type} • {c.calculationType}</p>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded-full font-medium ${c.type === "allowance" ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`}>{c.type}</span>
                </div>
                <p className="text-xl font-bold mt-3">{c.calculationType === "percentage" ? `${c.value}%` : formatCurrency(c.value)}</p>
              </div>
            ))}
            {components.length === 0 && <div className="col-span-full py-12 text-center text-muted-foreground bg-card rounded-2xl border border-dashed border-border">No salary components configured.</div>}
          </div>
        </TabsContent>

        <TabsContent value="reports" className="mt-6">
          <div className="bg-card rounded-2xl p-6 border border-border/50">
            <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2"><FileText className="w-4 h-4" />Payroll Summary Report</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: "Total Employees", value: employees.length },
                { label: "Processed Records", value: payrollRecords.length },
                { label: "Finalized", value: payrollRecords.filter((r: any) => r.status === "finalized").length },
                { label: "Draft", value: payrollRecords.filter((r: any) => r.status === "draft").length },
              ].map(s => (
                <div key={s.label} className="bg-muted/30 rounded-xl p-4 text-center">
                  <p className="text-2xl font-bold text-foreground">{s.value}</p>
                  <p className="text-xs text-muted-foreground mt-1">{s.label}</p>
                </div>
              ))}
            </div>
          </div>
        </TabsContent>
      </Tabs>

      <Dialog open={isProcessOpen} onOpenChange={setIsProcessOpen}>
        <DialogContent className="sm:max-w-[560px] rounded-2xl">
          <DialogHeader><DialogTitle>Process Payroll</DialogTitle></DialogHeader>
          <form onSubmit={e => { e.preventDefault(); processMutation.mutate({ ...pForm, employeeId: parseInt(pForm.employeeId), basicSalary: parseFloat(pForm.basicSalary), totalAllowances: parseFloat(pForm.totalAllowances), totalDeductions: parseFloat(pForm.totalDeductions), workingDays: parseInt(pForm.workingDays), presentDays: parseInt(pForm.presentDays), leaveDays: parseFloat(pForm.leaveDays) }); }} className="space-y-4 mt-2">
            <div className="space-y-2">
              <Label>Employee *</Label>
              <Select value={pForm.employeeId} onValueChange={v => {
                const emp = employees.find((e: any) => String(e.id) === v);
                setPForm(f => ({ ...f, employeeId: v, basicSalary: emp?.salary ? String(emp.salary) : "" }));
              }}>
                <SelectTrigger className="h-11 rounded-xl"><SelectValue placeholder="Select employee" /></SelectTrigger>
                <SelectContent>{employees.map((e: any) => <SelectItem key={e.id} value={String(e.id)}>{e.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Month</Label>
                <Select value={String(pForm.month)} onValueChange={v => setPForm(f => ({ ...f, month: parseInt(v) }))}>
                  <SelectTrigger className="h-11 rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>{months.map((m, i) => <SelectItem key={i} value={String(i + 1)}>{m}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Year</Label>
                <Input type="number" value={pForm.year} onChange={e => setPForm(f => ({ ...f, year: parseInt(e.target.value) }))} className="h-11 rounded-xl" />
              </div>
              <div className="space-y-2">
                <Label>Basic Salary (₹)</Label>
                <Input type="number" value={pForm.basicSalary} onChange={e => setPForm(f => ({ ...f, basicSalary: e.target.value }))} required className="h-11 rounded-xl" />
              </div>
              <div className="space-y-2">
                <Label>Total Allowances (₹)</Label>
                <Input type="number" value={pForm.totalAllowances} onChange={e => setPForm(f => ({ ...f, totalAllowances: e.target.value }))} className="h-11 rounded-xl" />
              </div>
              <div className="space-y-2">
                <Label>Total Deductions (₹)</Label>
                <Input type="number" value={pForm.totalDeductions} onChange={e => setPForm(f => ({ ...f, totalDeductions: e.target.value }))} className="h-11 rounded-xl" />
              </div>
              <div className="space-y-2">
                <Label>Present Days</Label>
                <Input type="number" value={pForm.presentDays} onChange={e => setPForm(f => ({ ...f, presentDays: e.target.value }))} className="h-11 rounded-xl" />
              </div>
            </div>
            <div className="bg-muted/30 rounded-xl p-3 text-sm">
              <span className="font-medium">Net Salary: </span>
              <span className="text-primary font-bold">{formatCurrency((parseFloat(pForm.basicSalary || "0") + parseFloat(pForm.totalAllowances || "0") - parseFloat(pForm.totalDeductions || "0")))}</span>
            </div>
            <div className="flex justify-end gap-3 pt-4 border-t border-border">
              <Button type="button" variant="ghost" onClick={() => setIsProcessOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={processMutation.isPending || !pForm.employeeId}>Process</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={isCompOpen} onOpenChange={setIsCompOpen}>
        <DialogContent className="sm:max-w-[420px] rounded-2xl">
          <DialogHeader><DialogTitle>Add Salary Component</DialogTitle></DialogHeader>
          <form onSubmit={e => { e.preventDefault(); createCompMutation.mutate(cForm); }} className="space-y-4 mt-2">
            <div className="space-y-2">
              <Label>Name *</Label>
              <Input value={cForm.name} onChange={e => setCForm(f => ({ ...f, name: e.target.value }))} required className="h-11 rounded-xl" placeholder="e.g. HRA, PF Deduction" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Type</Label>
                <Select value={cForm.type} onValueChange={v => setCForm(f => ({ ...f, type: v }))}>
                  <SelectTrigger className="h-11 rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="allowance">Allowance</SelectItem><SelectItem value="deduction">Deduction</SelectItem></SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Calculation</Label>
                <Select value={cForm.calculationType} onValueChange={v => setCForm(f => ({ ...f, calculationType: v }))}>
                  <SelectTrigger className="h-11 rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="fixed">Fixed</SelectItem><SelectItem value="percentage">Percentage</SelectItem></SelectContent>
                </Select>
              </div>
              <div className="space-y-2 col-span-2">
                <Label>Value {cForm.calculationType === "percentage" ? "(%)" : "(₹)"}</Label>
                <Input type="number" value={cForm.value} onChange={e => setCForm(f => ({ ...f, value: e.target.value }))} className="h-11 rounded-xl" />
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-4 border-t border-border">
              <Button type="button" variant="ghost" onClick={() => setIsCompOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={createCompMutation.isPending}>Add</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

import { useState } from "react";
import { useApp } from "@/context/AppContext";
import { useGetEmployees, useCreateEmployee, useDeleteEmployee, getGetEmployeesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BranchFilter, BranchSelect } from "@/components/BranchFilter";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Plus, Trash2, UserCircle2, Briefcase, Mail, GitBranch } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";

export default function Employees() {
  const { activeCompanyId } = useApp();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [branchFilter, setBranchFilter] = useState("all");
  const [formBranchId, setFormBranchId] = useState("");

  const { data: employees, isLoading } = useGetEmployees(
    activeCompanyId as number,
    { branchId: branchFilter !== "all" ? parseInt(branchFilter) : undefined },
    { query: { enabled: !!activeCompanyId } }
  );

  const createMutation = useCreateEmployee({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetEmployeesQueryKey(activeCompanyId!) });
        setIsCreateOpen(false);
        setFormBranchId("");
        toast({ title: "Employee onboarded successfully" });
      }
    }
  });

  const deleteMutation = useDeleteEmployee({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetEmployeesQueryKey(activeCompanyId!) });
        toast({ title: "Employee removed" });
      }
    }
  });

  const handleCreate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const data = {
      name: fd.get("name") as string,
      employeeCode: fd.get("employeeCode") as string,
      designation: fd.get("designation") as string,
      department: fd.get("department") as string,
      phone: fd.get("phone") as string,
      email: fd.get("email") as string,
      salary: Number(fd.get("salary")),
      joiningDate: fd.get("joiningDate") as string,
      branchId: formBranchId ? parseInt(formBranchId) : null,
    };
    createMutation.mutate({ companyId: activeCompanyId!, data });
  };

  return (
    <div className="space-y-6">
      <PageHeader 
        title="HR & Staff Directory" 
        description="Manage your team members and payroll basics."
        action={
          <Button onClick={() => setIsCreateOpen(true)} className="rounded-xl shadow-lg shadow-primary/20">
            <Plus className="w-4 h-4 mr-2" /> Add Employee
          </Button>
        }
      />

      <div className="bg-card rounded-2xl shadow-sm border border-border/50 p-4 flex items-center gap-3">
        <Label className="text-sm font-medium whitespace-nowrap">Branch:</Label>
        <BranchFilter value={branchFilter} onChange={setBranchFilter} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {isLoading ? (
          Array.from({length: 4}).map((_, i) => <Skeleton key={i} className="h-48 rounded-2xl" />)
        ) : employees?.map((emp) => (
          <div key={emp.id} className="bg-card rounded-2xl p-6 shadow-sm border border-border/50 hover:shadow-md transition-all relative group">
            <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
              <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/10"
                onClick={() => confirm('Remove employee?') && deleteMutation.mutate({ companyId: activeCompanyId!, employeeId: emp.id })}>
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
            
            <div className="flex items-center gap-4 mb-5">
              <div className="w-14 h-14 rounded-full bg-secondary flex items-center justify-center text-secondary-foreground text-xl font-display font-bold">
                {emp.name.charAt(0)}
              </div>
              <div>
                <h3 className="font-semibold text-lg text-foreground">{emp.name}</h3>
                <span className="text-xs font-medium text-muted-foreground bg-secondary px-2 py-0.5 rounded uppercase tracking-wider">{emp.employeeCode || 'No Code'}</span>
              </div>
            </div>
            
            <div className="space-y-3 text-sm">
              <div className="flex items-center text-muted-foreground">
                <Briefcase className="w-4 h-4 mr-2 text-primary" />
                <span className="truncate">{emp.designation || 'Staff'} • {emp.department || 'General'}</span>
              </div>
              {emp.email && (
                <div className="flex items-center text-muted-foreground">
                  <Mail className="w-4 h-4 mr-2 text-primary" />
                  <span className="truncate">{emp.email}</span>
                </div>
              )}
            </div>
            
            <div className="mt-5 pt-5 border-t border-border flex justify-between items-end">
              <div>
                <p className="text-xs text-muted-foreground mb-0.5">Monthly Salary</p>
                <p className="font-bold text-foreground">{formatCurrency(emp.salary)}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-muted-foreground mb-0.5">Joined</p>
                <p className="text-sm font-medium">{formatDate(emp.joiningDate)}</p>
              </div>
            </div>
          </div>
        ))}
        {employees?.length === 0 && (
          <div className="col-span-full py-12 text-center text-muted-foreground bg-card rounded-2xl border border-dashed border-border">
            <UserCircle2 className="w-12 h-12 mx-auto mb-3 opacity-20" />
            <p>No employees onboarded yet.</p>
          </div>
        )}
      </div>

      <Dialog open={isCreateOpen} onOpenChange={(open) => { setIsCreateOpen(open); if (!open) setFormBranchId(""); }}>
        <DialogContent className="sm:max-w-[600px] rounded-2xl">
          <DialogHeader>
            <DialogTitle>Add New Employee</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4 mt-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2 col-span-2 sm:col-span-1">
                <Label>Full Name *</Label>
                <Input name="name" required className="h-11 rounded-xl" />
              </div>
              <div className="space-y-2 col-span-2 sm:col-span-1">
                <Label>Employee Code</Label>
                <Input name="employeeCode" className="h-11 rounded-xl" placeholder="EMP-001" />
              </div>
              <div className="space-y-2 col-span-2 sm:col-span-1">
                <Label>Department</Label>
                <Input name="department" className="h-11 rounded-xl" placeholder="Sales" />
              </div>
              <div className="space-y-2 col-span-2 sm:col-span-1">
                <Label>Designation</Label>
                <Input name="designation" className="h-11 rounded-xl" placeholder="Manager" />
              </div>
              <div className="space-y-2 col-span-2 sm:col-span-1">
                <Label>Monthly Salary (₹) *</Label>
                <Input name="salary" type="number" required className="h-11 rounded-xl" />
              </div>
              <div className="space-y-2 col-span-2 sm:col-span-1">
                <Label>Joining Date *</Label>
                <Input name="joiningDate" type="date" required className="h-11 rounded-xl" defaultValue={new Date().toISOString().split('T')[0]} />
              </div>
              <div className="space-y-2 col-span-2 sm:col-span-1">
                <Label>Email</Label>
                <Input name="email" type="email" className="h-11 rounded-xl" />
              </div>
              <div className="space-y-2 col-span-2 sm:col-span-1">
                <Label>Phone</Label>
                <Input name="phone" className="h-11 rounded-xl" />
              </div>
              <div className="space-y-2 col-span-2">
                <Label className="flex items-center gap-1.5">
                  <GitBranch className="w-3.5 h-3.5" /> Branch
                </Label>
                <BranchSelect value={formBranchId} onChange={setFormBranchId} />
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-6 mt-4 border-t border-border">
              <Button type="button" variant="ghost" onClick={() => setIsCreateOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={createMutation.isPending} className="shadow-lg shadow-primary/20">Add Employee</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

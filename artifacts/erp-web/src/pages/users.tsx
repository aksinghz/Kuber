import { useState } from "react";
import { useApp } from "@/context/AppContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  useGetCompanyUsers, useCreateCompanyUser, useUpdateCompanyUser, useDeleteCompanyUser,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  Shield, Plus, Pencil, UserX, UserCheck2, Search,
  ShieldCheck, Mail, User, Crown,
  CheckCircle2, XCircle, Users, Lock,
  LayoutDashboard, BookUser, Package, Warehouse,
  FileText, ShoppingCart, Receipt, UserRound, Building2, Key, Target,
} from "lucide-react";
import {
  ROLE_LABELS, ROLE_COLORS, ALL_ROLES, isSuperAdmin,
  ALL_MODULES, MODULE_LABELS, getDefaultModulesForRole, type Module,
} from "@/lib/permissions";

const MODULE_ICONS: Record<Module, any> = {
  dashboard: LayoutDashboard,
  leads: Target,
  contacts: BookUser,
  products: Package,
  inventory: Warehouse,
  sales: FileText,
  purchases: ShoppingCart,
  expenses: Receipt,
  employees: UserRound,
  gst: ShieldCheck,
  "company-setup": Building2,
  users: Key,
  branches: Building2,
  warehouses: Warehouse,
  "api-monitor": ShieldCheck,
  "db-backup": Building2,
  income: Receipt,
  "bank-accounts": ShieldCheck,
  "chart-of-accounts": Building2,
  "money-transfers": ShieldCheck,
  "purchase-returns": ShoppingCart,
  "financial-reports": FileText,
  leave: UserRound,
  hr: UserRound,
};

function RoleBadge({ role }: { role: string }) {
  return (
    <span className={cn("text-xs font-semibold px-2.5 py-1 rounded-full", ROLE_COLORS[role] ?? "bg-gray-100 text-gray-600")}>
      {ROLE_LABELS[role] ?? role}
    </span>
  );
}

function ModuleChips({ modules }: { modules: string[] }) {
  if (!modules || modules.length === 0) return <span className="text-xs text-gray-400">No access</span>;
  return (
    <div className="flex flex-wrap gap-1">
      {modules.slice(0, 4).map(m => (
        <span key={m} className="text-xs bg-blue-50 text-blue-700 border border-blue-100 px-2 py-0.5 rounded-md font-medium">
          {MODULE_LABELS[m as Module] ?? m}
        </span>
      ))}
      {modules.length > 4 && (
        <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-md">+{modules.length - 4} more</span>
      )}
    </div>
  );
}

type FormState = {
  name: string;
  email: string;
  password: string;
  role: string;
  profileImage: string;
  moduleAccess: string[];
};

function makeDefaultForm(): FormState {
  return {
    name: "", email: "", password: "", role: "admin",
    profileImage: "",
    moduleAccess: getDefaultModulesForRole("admin"),
  };
}

export default function UsersPage() {
  const { user, activeCompanyId } = useApp();
  const { toast } = useToast();
  const qc = useQueryClient();
  const companyId = activeCompanyId!;

  const { data: users = [] } = useGetCompanyUsers(companyId);
  const createUser = useCreateCompanyUser();
  const updateUser = useUpdateCompanyUser();
  const deactivateUser = useDeleteCompanyUser();

  const [search, setSearch] = useState("");
  const [showDialog, setShowDialog] = useState(false);
  const [editingUser, setEditingUser] = useState<any>(null);
  const [form, setForm] = useState<FormState>(makeDefaultForm());
  const [saving, setSaving] = useState(false);

  if (!isSuperAdmin(user?.role)) {
    return (
      <div className="p-8 flex flex-col items-center justify-center min-h-[400px] text-center">
        <Shield className="w-16 h-16 text-gray-200 mb-4" />
        <h2 className="text-xl font-bold text-gray-700">Access Restricted</h2>
        <p className="text-gray-500 mt-2 max-w-sm">
          Only the Super Admin can manage users and assign roles.
        </p>
      </div>
    );
  }

  const filtered = (users as any[]).filter(u =>
    !search ||
    u.name.toLowerCase().includes(search.toLowerCase()) ||
    u.email.toLowerCase().includes(search.toLowerCase()) ||
    (ROLE_LABELS[u.role] ?? u.role).toLowerCase().includes(search.toLowerCase())
  );

  function openCreate() {
    setEditingUser(null);
    setForm(makeDefaultForm());
    setShowDialog(true);
  }

  function openEdit(u: any) {
    setEditingUser(u);
    const userModules: string[] = Array.isArray(u.moduleAccess) && u.moduleAccess.length > 0
      ? u.moduleAccess
      : getDefaultModulesForRole(u.role);
    setForm({
      name: u.name,
      email: u.email,
      password: "",
      role: u.role,
      profileImage: u.profileImage ?? "",
      moduleAccess: userModules,
    });
    setShowDialog(true);
  }

  function handleRoleChange(newRole: string) {
    const defaults = getDefaultModulesForRole(newRole);
    setForm(f => ({ ...f, role: newRole, moduleAccess: defaults }));
  }

  function toggleModule(mod: Module) {
    setForm(f => {
      const has = f.moduleAccess.includes(mod);
      if (has) {
        return { ...f, moduleAccess: f.moduleAccess.filter(m => m !== mod) };
      } else {
        return { ...f, moduleAccess: [...f.moduleAccess, mod] };
      }
    });
  }

  function selectAllModules() {
    setForm(f => ({ ...f, moduleAccess: [...ALL_MODULES] }));
  }

  function clearAllModules() {
    setForm(f => ({ ...f, moduleAccess: ["dashboard"] }));
  }

  async function handleSave() {
    if (!form.name.trim() || !form.email.trim()) {
      return toast({ title: "Name and email are required", variant: "destructive" });
    }
    if (!editingUser && !form.password) {
      return toast({ title: "Password is required for new users", variant: "destructive" });
    }
    if (form.moduleAccess.length === 0) {
      return toast({ title: "At least one module must be selected", variant: "destructive" });
    }
    setSaving(true);
    try {
      if (editingUser) {
        const payload: any = { name: form.name, role: form.role, moduleAccess: form.moduleAccess };
        if (form.password) payload.password = form.password;
        if (form.profileImage !== undefined) payload.profileImage = form.profileImage;
        await updateUser.mutateAsync({ companyId, userId: editingUser.id, data: payload });
        toast({ title: `${form.name}'s profile updated` });
      } else {
        await createUser.mutateAsync({
          companyId,
          data: {
            name: form.name.trim(),
            email: form.email.trim().toLowerCase(),
            password: form.password,
            role: form.role,
            profileImage: form.profileImage || null,
            moduleAccess: form.moduleAccess,
          }
        });
        toast({ title: `${form.name} added successfully` });
      }
      qc.invalidateQueries({ queryKey: [`/companies/${companyId}/users`] });
      setShowDialog(false);
    } catch (e: any) {
      const msg = e?.response?.data?.error ?? e?.message ?? "Failed to save user";
      toast({ title: msg, variant: "destructive" });
    } finally { setSaving(false); }
  }

  async function handleToggleActive(u: any) {
    if (u.id === user?.id) return toast({ title: "You cannot deactivate yourself", variant: "destructive" });
    try {
      if (u.isActive) {
        await deactivateUser.mutateAsync({ companyId, userId: u.id });
        toast({ title: `${u.name} deactivated` });
      } else {
        await updateUser.mutateAsync({ companyId, userId: u.id, data: { isActive: true } });
        toast({ title: `${u.name} reactivated` });
      }
      qc.invalidateQueries({ queryKey: [`/companies/${companyId}/users`] });
    } catch {
      toast({ title: "Action failed", variant: "destructive" });
    }
  }

  const activeCount = (users as any[]).filter((u: any) => u.isActive).length;
  const rolesDistribution = (users as any[]).reduce((acc: any, u: any) => {
    acc[u.role] = (acc[u.role] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-100 flex items-center justify-center">
              <Crown className="w-5 h-5 text-purple-700" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">User Management</h1>
              <p className="text-gray-500 text-sm mt-0.5">Create managers and assign module-level access</p>
            </div>
          </div>
        </div>
        <Button onClick={openCreate} className="flex items-center gap-2">
          <Plus className="w-4 h-4" /> Add User
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white border rounded-xl p-4">
          <p className="text-xs text-gray-500 font-medium">Total Users</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{(users as any[]).length}</p>
        </div>
        <div className="bg-green-50 border border-green-100 rounded-xl p-4">
          <p className="text-xs text-green-600 font-medium">Active</p>
          <p className="text-2xl font-bold text-green-700 mt-1">{activeCount}</p>
        </div>
        <div className="bg-gray-50 border rounded-xl p-4">
          <p className="text-xs text-gray-500 font-medium">Inactive</p>
          <p className="text-2xl font-bold text-gray-500 mt-1">{(users as any[]).length - activeCount}</p>
        </div>
        <div className="bg-purple-50 border border-purple-100 rounded-xl p-4">
          <p className="text-xs text-purple-600 font-medium">Roles in Use</p>
          <p className="text-2xl font-bold text-purple-700 mt-1">{Object.keys(rolesDistribution).length}</p>
        </div>
      </div>

      {/* Search + Table */}
      <div className="space-y-3">
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search name, email, role..." className="pl-9" />
        </div>

        <div className="border rounded-xl overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50">
                <TableHead>User</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Module Access</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Joined</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-12 text-gray-400">
                    <Users className="w-10 h-10 mx-auto mb-2 opacity-20" />
                    No users found
                  </TableCell>
                </TableRow>
              ) : filtered.map((u: any) => {
                const effectiveModules: string[] = Array.isArray(u.moduleAccess) && u.moduleAccess.length > 0
                  ? u.moduleAccess
                  : getDefaultModulesForRole(u.role);
                return (
                  <TableRow key={u.id} className={cn("hover:bg-gray-50", !u.isActive && "opacity-60 bg-gray-50/50")}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        {u.profileImage ? (
                          <img src={u.profileImage} alt={u.name} className="w-9 h-9 rounded-full object-cover border-2 border-white shadow" />
                        ) : (
                          <div className={cn("w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold text-white flex-shrink-0", u.role === "super_admin" ? "bg-purple-600" : "bg-blue-600")}>
                            {u.name.charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-sm text-gray-900">{u.name}</span>
                            {u.id === user?.id && (
                              <span className="text-xs bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded-full font-medium">You</span>
                            )}
                          </div>
                          <span className="text-xs text-gray-400">{u.email}</span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <RoleBadge role={u.role} />
                    </TableCell>
                    <TableCell>
                      <ModuleChips modules={effectiveModules} />
                    </TableCell>
                    <TableCell>
                      {u.isActive ? (
                        <span className="flex items-center gap-1.5 text-xs font-medium text-green-700">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Active
                        </span>
                      ) : (
                        <span className="flex items-center gap-1.5 text-xs font-medium text-gray-400">
                          <XCircle className="w-3.5 h-3.5" /> Inactive
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-xs text-gray-400">
                      {new Date(u.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2 justify-end">
                        <Button size="sm" variant="ghost" className="h-8 w-8 p-0" onClick={() => openEdit(u)} title="Edit user">
                          <Pencil className="w-3.5 h-3.5" />
                        </Button>
                        {u.id !== user?.id && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className={cn("h-8 w-8 p-0", u.isActive ? "text-red-400 hover:text-red-600" : "text-green-500 hover:text-green-700")}
                            onClick={() => handleToggleActive(u)}
                            title={u.isActive ? "Deactivate user" : "Reactivate user"}
                          >
                            {u.isActive ? <UserX className="w-3.5 h-3.5" /> : <UserCheck2 className="w-3.5 h-3.5" />}
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
        <p className="text-xs text-gray-400">{filtered.length} user(s)</p>
      </div>

      {/* Create / Edit Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {editingUser ? <Pencil className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              {editingUser ? `Edit ${editingUser.name}` : "Add New User"}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-5 py-1">
            {/* Basic Info */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="flex items-center gap-1.5 mb-1.5">
                  <User className="w-3.5 h-3.5" /> Full Name *
                </Label>
                <Input
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="e.g. Rahul Sharma"
                />
              </div>
              <div>
                <Label className="flex items-center gap-1.5 mb-1.5">
                  <Mail className="w-3.5 h-3.5" /> Email Address *
                </Label>
                <Input
                  type="email"
                  value={form.email}
                  onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                  placeholder="user@company.com"
                  disabled={!!editingUser}
                  className={editingUser ? "bg-gray-50 cursor-not-allowed" : ""}
                />
              </div>
            </div>

            {/* Role */}
            <div>
              <Label className="flex items-center gap-1.5 mb-1.5">
                <Shield className="w-3.5 h-3.5" /> Role *
              </Label>
              <Select value={form.role} onValueChange={handleRoleChange}>
                <SelectTrigger>
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent>
                  {ALL_ROLES.map(role => (
                    <SelectItem key={role} value={role}>
                      <div className="flex items-center gap-2">
                        {role === "super_admin" && <ShieldCheck className="w-3.5 h-3.5 text-purple-600" />}
                        {ROLE_LABELS[role]}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-gray-400 mt-1">
                Selecting a role pre-fills the module access below. You can customize it further.
              </p>
            </div>

            {/* Module Access Checkboxes */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <Label className="flex items-center gap-1.5">
                  <Key className="w-3.5 h-3.5 text-blue-500" />
                  Module Access
                  <span className="text-xs text-gray-400 font-normal ml-1">({form.moduleAccess.length} of {ALL_MODULES.length} selected)</span>
                </Label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={selectAllModules}
                    className="text-xs text-blue-600 hover:underline font-medium"
                  >
                    Select All
                  </button>
                  <span className="text-gray-300">|</span>
                  <button
                    type="button"
                    onClick={clearAllModules}
                    className="text-xs text-gray-500 hover:underline font-medium"
                  >
                    Clear
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 border rounded-xl p-3 bg-gray-50/60">
                {ALL_MODULES.map(mod => {
                  const Icon = MODULE_ICONS[mod];
                  const checked = form.moduleAccess.includes(mod);
                  const isAlwaysOn = mod === "dashboard" || (form.role === "super_admin");
                  return (
                    <button
                      key={mod}
                      type="button"
                      onClick={() => !isAlwaysOn && toggleModule(mod)}
                      className={cn(
                        "flex items-center gap-2.5 px-3 py-2.5 rounded-lg border text-sm font-medium transition-all text-left",
                        checked
                          ? "bg-blue-50 border-blue-300 text-blue-800"
                          : "bg-white border-gray-200 text-gray-500 hover:border-gray-300",
                        isAlwaysOn && "cursor-default opacity-75"
                      )}
                    >
                      <div className={cn(
                        "w-4 h-4 rounded border-2 flex items-center justify-center flex-shrink-0",
                        checked ? "bg-blue-600 border-blue-600" : "border-gray-300 bg-white"
                      )}>
                        {checked && (
                          <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 10 8">
                            <path d="M1 4l3 3 5-6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        )}
                      </div>
                      <Icon className={cn("w-3.5 h-3.5 flex-shrink-0", checked ? "text-blue-600" : "text-gray-400")} />
                      <span className="leading-none">{MODULE_LABELS[mod]}</span>
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-gray-400 mt-1.5">
                Dashboard is always enabled. Super Admin has unrestricted access.
              </p>
            </div>

            {/* Password */}
            <div>
              <Label className="flex items-center gap-1.5 mb-1.5">
                <Lock className="w-3.5 h-3.5 text-gray-500" />
                {editingUser ? "New Password" : "Password *"}
              </Label>
              <Input
                type="password"
                autoComplete="new-password"
                value={form.password}
                onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                placeholder={editingUser ? "Leave blank to keep current password" : "Minimum 8 characters"}
              />
              {editingUser && (
                <p className="text-xs text-gray-400 mt-1">Only fill this if you want to reset the user's password.</p>
              )}
            </div>

            <div>
              <Label className="mb-1.5 block">Profile Photo URL (optional)</Label>
              <Input
                type="url"
                value={form.profileImage}
                onChange={e => setForm(f => ({ ...f, profileImage: e.target.value }))}
                placeholder="https://..."
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? "Saving..." : editingUser ? "Save Changes" : "Create User"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

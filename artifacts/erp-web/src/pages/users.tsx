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
  Eye, EyeOff, ShieldCheck, Mail, User, KeyRound, Crown,
  CheckCircle2, XCircle, Users,
} from "lucide-react";
import { ROLE_LABELS, ROLE_COLORS, ALL_ROLES, isSuperAdmin } from "@/lib/permissions";

const MODULE_ACCESS: Record<string, string[]> = {
  super_admin: ["Dashboard", "Contacts CRM", "Products", "Inventory", "Sales", "Purchases", "Expenses", "Employees", "Company Setup", "User Management"],
  admin: ["Dashboard", "Contacts CRM", "Products", "Inventory", "Sales", "Purchases", "Expenses", "Employees", "Company Setup"],
  project_manager: ["Dashboard"],
  account_manager: ["Dashboard", "Contacts CRM", "Sales"],
  contact_manager: ["Dashboard", "Contacts CRM"],
  product_manager: ["Dashboard", "Products"],
  inventory_manager: ["Dashboard", "Products", "Inventory"],
  purchase_manager: ["Dashboard", "Products", "Inventory", "Purchases"],
  ca: ["Dashboard", "Contacts CRM", "Sales", "Purchases", "Expenses"],
  hr_manager: ["Dashboard", "Employees"],
};

function RoleBadge({ role }: { role: string }) {
  return (
    <span className={cn("text-xs font-semibold px-2.5 py-1 rounded-full", ROLE_COLORS[role] ?? "bg-gray-100 text-gray-600")}>
      {ROLE_LABELS[role] ?? role}
    </span>
  );
}

function ModuleList({ role }: { role: string }) {
  const modules = MODULE_ACCESS[role] ?? [];
  return (
    <div className="flex flex-wrap gap-1">
      {modules.map(m => (
        <span key={m} className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-md">
          {m}
        </span>
      ))}
    </div>
  );
}

type FormState = {
  name: string;
  email: string;
  password: string;
  role: string;
  profileImage: string;
};

const DEFAULT_FORM: FormState = { name: "", email: "", password: "", role: "admin", profileImage: "" };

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
  const [form, setForm] = useState<FormState>(DEFAULT_FORM);
  const [showPass, setShowPass] = useState(false);
  const [saving, setSaving] = useState(false);

  if (!isSuperAdmin(user?.role)) {
    return (
      <div className="p-8 flex flex-col items-center justify-center min-h-[400px] text-center">
        <Shield className="w-16 h-16 text-gray-200 mb-4" />
        <h2 className="text-xl font-bold text-gray-700">Access Restricted</h2>
        <p className="text-gray-500 mt-2 max-w-sm">
          Only the Super Admin can manage users and assign roles. Contact your Super Admin if you need access changes.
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
    setForm(DEFAULT_FORM);
    setShowPass(false);
    setShowDialog(true);
  }

  function openEdit(u: any) {
    setEditingUser(u);
    setForm({ name: u.name, email: u.email, password: "", role: u.role, profileImage: u.profileImage ?? "" });
    setShowPass(false);
    setShowDialog(true);
  }

  async function handleSave() {
    if (!form.name.trim() || !form.email.trim()) {
      return toast({ title: "Name and email are required", variant: "destructive" });
    }
    if (!editingUser && !form.password) {
      return toast({ title: "Password is required for new users", variant: "destructive" });
    }
    setSaving(true);
    try {
      if (editingUser) {
        const payload: any = { name: form.name, role: form.role };
        if (form.password) payload.password = form.password;
        if (form.profileImage) payload.profileImage = form.profileImage;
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
              <p className="text-gray-500 text-sm mt-0.5">Create managers and assign role-based module access</p>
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

      {/* Role Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {Object.entries(rolesDistribution).map(([role, count]) => (
          <div key={role} className={cn("rounded-xl border p-3", ROLE_COLORS[role]?.replace("text-", "border-").split(" ")[0] ?? "border-gray-200", "bg-white border")}>
            <div className="flex items-center justify-between">
              <RoleBadge role={role} />
              <span className="text-lg font-bold">{count as number}</span>
            </div>
          </div>
        ))}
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
              ) : filtered.map((u: any) => (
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
                    <ModuleList role={u.role} />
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
              ))}
            </TableBody>
          </Table>
        </div>
        <p className="text-xs text-gray-400">{filtered.length} user(s)</p>
      </div>

      {/* Role Permission Reference */}
      <div className="mt-6">
        <h3 className="text-sm font-semibold text-gray-700 mb-3">Role Permissions Reference</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {ALL_ROLES.map(role => (
            <div key={role} className="border rounded-xl p-4 bg-white">
              <div className="flex items-center gap-2 mb-2">
                {role === "super_admin" ? <ShieldCheck className="w-4 h-4 text-purple-600" /> : <Shield className="w-4 h-4 text-blue-500" />}
                <RoleBadge role={role} />
              </div>
              <ModuleList role={role} />
            </div>
          ))}
        </div>
      </div>

      {/* Create / Edit Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {editingUser ? <Pencil className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              {editingUser ? `Edit ${editingUser.name}` : "Add New User"}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-1">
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

            <div>
              <Label className="flex items-center gap-1.5 mb-1.5">
                <Shield className="w-3.5 h-3.5" /> Role *
              </Label>
              <Select value={form.role} onValueChange={v => setForm(f => ({ ...f, role: v }))}>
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

              {/* Module access preview */}
              {form.role && (
                <div className="mt-2 p-3 bg-gray-50 rounded-lg">
                  <p className="text-xs text-gray-500 font-medium mb-1.5">This role can access:</p>
                  <ModuleList role={form.role} />
                </div>
              )}
            </div>

            <div>
              <Label className="flex items-center gap-1.5 mb-1.5">
                <KeyRound className="w-3.5 h-3.5" />
                {editingUser ? "New Password (leave blank to keep current)" : "Password *"}
              </Label>
              <div className="relative">
                <Input
                  type={showPass ? "text" : "password"}
                  value={form.password}
                  onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                  placeholder={editingUser ? "••••••••" : "Minimum 8 characters"}
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(p => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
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

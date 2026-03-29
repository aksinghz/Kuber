import { useState, useEffect } from "react";
import { useGetCompanyUsers, useUpdateCompanyUser } from "@workspace/api-client-react";
import { useApp } from "@/context/AppContext";
import { useQueryClient } from "@tanstack/react-query";
import { getGetMeQueryKey } from "@workspace/api-client-react";
import {
  ALL_MODULES, MODULE_LABELS, ROLE_LABELS, ROLE_COLORS,
  getDefaultModulesForRole, type Module,
} from "@/lib/permissions";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { Save, Check, RefreshCw, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

type UserModuleState = Record<number, string[] | null>;

export default function ModuleAccessPage() {
  const { activeCompanyId } = useApp();
  const qc = useQueryClient();
  const { toast } = useToast();

  const { data: users = [], isLoading, refetch } = useGetCompanyUsers(activeCompanyId ?? 0, {
    query: { enabled: !!activeCompanyId },
  });

  const updateUser = useUpdateCompanyUser();

  const [moduleState, setModuleState] = useState<UserModuleState>({});
  const [savingUserId, setSavingUserId] = useState<number | null>(null);
  const [savedUserIds, setSavedUserIds] = useState<Set<number>>(new Set());

  useEffect(() => {
    if (users.length > 0) {
      const initial: UserModuleState = {};
      users.forEach(u => {
        if (u.role !== "super_admin") {
          // null = no explicit override (use role defaults); array = explicit
          initial[u.id] = (u.moduleAccess as string[] | null) ?? null;
        }
      });
      setModuleState(initial);
    }
  }, [users]);

  function getEffectiveModules(userId: number, userRole: string): string[] {
    const state = moduleState[userId];
    if (state === null || state === undefined) {
      return getDefaultModulesForRole(userRole);
    }
    return state;
  }

  function toggleModule(userId: number, userRole: string, module: Module) {
    setModuleState(prev => {
      const current = getEffectiveModules(userId, userRole);
      const updated = current.includes(module)
        ? current.filter(m => m !== module)
        : [...current, module];
      return { ...prev, [userId]: updated };
    });
    setSavedUserIds(prev => {
      const next = new Set(prev);
      next.delete(userId);
      return next;
    });
  }

  function resetToRoleDefaults(userId: number) {
    setModuleState(prev => ({ ...prev, [userId]: null }));
    setSavedUserIds(prev => {
      const next = new Set(prev);
      next.delete(userId);
      return next;
    });
  }

  async function saveUser(userId: number) {
    if (!activeCompanyId) return;
    setSavingUserId(userId);
    try {
      const moduleAccess = moduleState[userId];
      await updateUser.mutateAsync({
        companyId: activeCompanyId,
        userId,
        data: { moduleAccess: moduleAccess as string[] | undefined },
      });
      setSavedUserIds(prev => new Set(prev).add(userId));
      toast({ title: "Module access updated", description: "Changes will take effect on next navigation." });
      qc.invalidateQueries({ queryKey: getGetMeQueryKey() });
    } catch {
      toast({ title: "Failed to save", description: "Could not update module access.", variant: "destructive" });
    } finally {
      setSavingUserId(null);
    }
  }

  const nonSuperAdminUsers = users.filter(u => u.role !== "super_admin");

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Module Access Control</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Toggle which modules each user can access. Super Admin always has full access.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => refetch()} className="gap-2">
          <RefreshCw className="w-4 h-4" />
          Refresh
        </Button>
      </div>

      {isLoading ? (
        <div className="bg-card rounded-xl border border-border py-16 text-center text-muted-foreground text-sm">
          Loading users...
        </div>
      ) : nonSuperAdminUsers.length === 0 ? (
        <div className="bg-card rounded-xl border border-border py-16 text-center text-muted-foreground text-sm">
          No users to manage (Super Admin excluded)
        </div>
      ) : (
        <div className="space-y-4">
          {nonSuperAdminUsers.map(u => {
            const isExplicit = Array.isArray(moduleState[u.id]);
            const effectiveModules = getEffectiveModules(u.id, u.role);
            const isSaving = savingUserId === u.id;
            const isSaved = savedUserIds.has(u.id);

            return (
              <div key={u.id} className="bg-card rounded-xl border border-border overflow-hidden">
                <div className="px-5 py-4 border-b border-border flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold text-primary flex-shrink-0">
                      {u.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="font-semibold text-foreground">{u.name}</p>
                      <p className="text-xs text-muted-foreground">{u.email}</p>
                    </div>
                    <span className={cn(
                      "text-xs font-medium px-2.5 py-0.5 rounded-full",
                      ROLE_COLORS[u.role] ?? "bg-gray-100 text-gray-600"
                    )}>
                      {ROLE_LABELS[u.role] ?? u.role}
                    </span>
                    {!u.isActive && (
                      <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-red-100 text-red-700">
                        Inactive
                      </span>
                    )}
                    {!isExplicit && (
                      <span className="text-xs text-muted-foreground italic">Using role defaults</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">
                      {effectiveModules.length} / {ALL_MODULES.length} modules
                    </span>
                    {isExplicit && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => resetToRoleDefaults(u.id)}
                        title="Reset to role defaults"
                        className="gap-1.5 text-muted-foreground"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Reset
                      </Button>
                    )}
                    <Button
                      size="sm"
                      onClick={() => saveUser(u.id)}
                      disabled={isSaving || isSaved}
                      className={cn(
                        "gap-1.5 min-w-[80px]",
                        isSaved && "bg-green-600 hover:bg-green-600 text-white"
                      )}
                    >
                      {isSaving ? (
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      ) : isSaved ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          Saved
                        </>
                      ) : (
                        <>
                          <Save className="w-3.5 h-3.5" />
                          Save
                        </>
                      )}
                    </Button>
                  </div>
                </div>

                <div className="p-5">
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2">
                    {ALL_MODULES.map(module => {
                      const enabled = effectiveModules.includes(module);
                      return (
                        <button
                          key={module}
                          onClick={() => toggleModule(u.id, u.role, module)}
                          className={cn(
                            "flex items-center gap-2 px-3 py-2 rounded-lg border text-sm font-medium transition-all duration-150 text-left",
                            enabled
                              ? "border-primary bg-primary/10 text-primary"
                              : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground"
                          )}
                        >
                          <div className={cn(
                            "w-4 h-4 rounded flex items-center justify-center flex-shrink-0 border transition-colors",
                            enabled
                              ? "bg-primary border-primary"
                              : "border-border"
                          )}>
                            {enabled && (
                              <Check className="w-2.5 h-2.5 text-white" />
                            )}
                          </div>
                          <span className="truncate text-xs">{MODULE_LABELS[module]}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-3 text-sm text-blue-700">
        <strong>Note:</strong> Users showing "Using role defaults" inherit access based on their role. Toggle modules to set an explicit override. Use "Reset" to return to role defaults. Changes take effect on the user's next page navigation. Super Admin users always retain full access.
      </div>
    </div>
  );
}

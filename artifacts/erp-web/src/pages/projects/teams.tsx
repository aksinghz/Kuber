import { useState } from "react";
import { useApp } from "@/context/AppContext";
import {
  useGetTeams, useCreateTeam, useUpdateTeam, useDeleteTeam,
  useAddTeamMember, useRemoveTeamMember,
  getGetTeamsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Trash2, Users, Edit2, UserPlus, X } from "lucide-react";

const TEAM_COLORS = [
  "#6366f1", "#8b5cf6", "#ec4899", "#ef4444", "#f97316",
  "#f59e0b", "#10b981", "#14b8a6", "#06b6d4", "#3b82f6"
];

export default function TeamsPage() {
  const { activeCompanyId, user } = useApp();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingTeam, setEditingTeam] = useState<any>(null);
  const [addMemberTeam, setAddMemberTeam] = useState<any>(null);
  const [selectedColor, setSelectedColor] = useState(TEAM_COLORS[0]);
  const [memberUserId, setMemberUserId] = useState("");
  const [memberRole, setMemberRole] = useState("member");

  const { data: teams = [], isLoading } = useGetTeams(
    activeCompanyId as number,
    { query: { enabled: !!activeCompanyId } }
  );

  const createMutation = useCreateTeam({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetTeamsQueryKey(activeCompanyId!) });
        setIsCreateOpen(false);
        setSelectedColor(TEAM_COLORS[0]);
        toast({ title: "Team created successfully" });
      }
    }
  });

  const updateMutation = useUpdateTeam({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetTeamsQueryKey(activeCompanyId!) });
        setEditingTeam(null);
        toast({ title: "Team updated" });
      }
    }
  });

  const deleteMutation = useDeleteTeam({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetTeamsQueryKey(activeCompanyId!) });
        toast({ title: "Team deleted" });
      }
    }
  });

  const addMemberMutation = useAddTeamMember({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetTeamsQueryKey(activeCompanyId!) });
        setMemberUserId("");
        toast({ title: "Member added" });
      },
      onError: (e: any) => {
        toast({ title: "Failed to add member", description: e?.response?.data?.error, variant: "destructive" });
      }
    }
  });

  const removeMemberMutation = useRemoveTeamMember({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetTeamsQueryKey(activeCompanyId!) });
        toast({ title: "Member removed" });
      }
    }
  });

  const handleCreate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    createMutation.mutate({
      companyId: activeCompanyId!,
      data: {
        name: fd.get("name") as string,
        description: fd.get("description") as string || undefined,
        color: selectedColor,
      }
    });
  };

  const handleUpdate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    updateMutation.mutate({
      companyId: activeCompanyId!,
      teamId: editingTeam.id,
      data: {
        name: fd.get("name") as string,
        description: fd.get("description") as string || undefined,
        color: editingTeam.color,
      }
    });
  };

  const handleAddMember = () => {
    if (!memberUserId) return;
    addMemberMutation.mutate({
      companyId: activeCompanyId!,
      teamId: addMemberTeam.id,
      data: { userId: parseInt(memberUserId), role: memberRole }
    });
  };

  const ROLE_LABELS: Record<string, string> = {
    owner: "Owner",
    manager: "Manager",
    member: "Member",
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Teams"
        description="Organize your workforce into teams for better collaboration."
        action={
          <Button onClick={() => setIsCreateOpen(true)} className="rounded-xl shadow-lg shadow-primary/20">
            <Plus className="w-4 h-4 mr-2" /> New Team
          </Button>
        }
      />

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-48 rounded-2xl" />)}
        </div>
      ) : teams.length === 0 ? (
        <div className="text-center py-20 bg-card rounded-2xl border border-border/50">
          <Users className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-semibold mb-2">No teams yet</h3>
          <p className="text-muted-foreground mb-6">Create your first team to start collaborating.</p>
          <Button onClick={() => setIsCreateOpen(true)}><Plus className="w-4 h-4 mr-2" /> Create Team</Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {teams.map((team: any) => (
            <div key={team.id} className="bg-card rounded-2xl border border-border/50 shadow-sm hover:shadow-md transition-all overflow-hidden">
              <div className="h-2" style={{ backgroundColor: team.color }} />
              <div className="p-6">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-lg"
                      style={{ backgroundColor: team.color }}>
                      {team.name.charAt(0)}
                    </div>
                    <div>
                      <h3 className="font-semibold text-base">{team.name}</h3>
                      {team.description && <p className="text-sm text-muted-foreground mt-0.5 line-clamp-1">{team.description}</p>}
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setEditingTeam(team)}>
                      <Edit2 className="w-3.5 h-3.5" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:bg-destructive/10"
                      onClick={() => confirm(`Delete team "${team.name}"?`) && deleteMutation.mutate({ companyId: activeCompanyId!, teamId: team.id })}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>

                <div className="mt-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Members ({team.members?.length || 0})
                    </span>
                    <Button variant="ghost" size="sm" className="h-6 text-xs px-2 gap-1"
                      onClick={() => setAddMemberTeam(team)}>
                      <UserPlus className="w-3 h-3" /> Add
                    </Button>
                  </div>
                  <div className="space-y-1.5">
                    {team.members?.slice(0, 4).map((m: any) => (
                      <div key={m.id} className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-xs font-semibold text-primary">
                            {(m.userName || "U").charAt(0).toUpperCase()}
                          </div>
                          <span className="text-sm">{m.userName || `User #${m.userId}`}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Badge variant="secondary" className="text-xs px-1.5 py-0">{ROLE_LABELS[m.role] || m.role}</Badge>
                          <Button variant="ghost" size="icon" className="h-5 w-5 text-muted-foreground hover:text-destructive"
                            onClick={() => removeMemberMutation.mutate({ companyId: activeCompanyId!, teamId: team.id, memberId: m.id })}>
                            <X className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>
                    ))}
                    {(team.members?.length || 0) > 4 && (
                      <p className="text-xs text-muted-foreground">+{team.members.length - 4} more</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Create Team</DialogTitle></DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div><Label>Team Name *</Label><Input name="name" placeholder="e.g. Engineering" required className="mt-1" /></div>
            <div><Label>Description</Label><Input name="description" placeholder="What does this team do?" className="mt-1" /></div>
            <div>
              <Label>Color</Label>
              <div className="flex gap-2 mt-2 flex-wrap">
                {TEAM_COLORS.map(c => (
                  <button key={c} type="button"
                    className={`w-7 h-7 rounded-full border-2 transition-all ${selectedColor === c ? "border-foreground scale-110" : "border-transparent"}`}
                    style={{ backgroundColor: c }} onClick={() => setSelectedColor(c)} />
                ))}
              </div>
            </div>
            <Button type="submit" className="w-full" disabled={createMutation.isPending}>
              {createMutation.isPending ? "Creating..." : "Create Team"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!editingTeam} onOpenChange={() => setEditingTeam(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit Team</DialogTitle></DialogHeader>
          {editingTeam && (
            <form onSubmit={handleUpdate} className="space-y-4">
              <div><Label>Team Name *</Label><Input name="name" defaultValue={editingTeam.name} required className="mt-1" /></div>
              <div><Label>Description</Label><Input name="description" defaultValue={editingTeam.description || ""} className="mt-1" /></div>
              <Button type="submit" className="w-full" disabled={updateMutation.isPending}>
                {updateMutation.isPending ? "Saving..." : "Save Changes"}
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!addMemberTeam} onOpenChange={() => { setAddMemberTeam(null); setMemberUserId(""); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add Member to {addMemberTeam?.name}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>User ID</Label>
              <Input value={memberUserId} onChange={e => setMemberUserId(e.target.value)}
                placeholder="Enter user ID" className="mt-1" type="number" />
              <p className="text-xs text-muted-foreground mt-1">Find user IDs in User Management.</p>
            </div>
            <div>
              <Label>Role</Label>
              <select value={memberRole} onChange={e => setMemberRole(e.target.value)}
                className="mt-1 w-full border border-input bg-background rounded-md px-3 py-2 text-sm">
                <option value="member">Member</option>
                <option value="manager">Manager</option>
                <option value="owner">Owner</option>
              </select>
            </div>
            <Button onClick={handleAddMember} className="w-full" disabled={addMemberMutation.isPending || !memberUserId}>
              {addMemberMutation.isPending ? "Adding..." : "Add Member"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

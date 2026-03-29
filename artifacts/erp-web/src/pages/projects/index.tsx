import { useState } from "react";
import { useApp } from "@/context/AppContext";
import { Link } from "wouter";
import {
  useGetProjects, useGetTeams, useCreateProject, useDeleteProject,
  useSeedProjects, getGetProjectsQueryKey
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
import { Plus, Trash2, FolderKanban, Users, CheckSquare, ChevronRight, Database } from "lucide-react";
import { cn } from "@/lib/utils";

const PROJECT_COLORS = [
  "#6366f1", "#8b5cf6", "#ec4899", "#ef4444", "#f97316",
  "#f59e0b", "#10b981", "#14b8a6", "#06b6d4", "#3b82f6"
];

export default function ProjectsPage() {
  const { activeCompanyId } = useApp();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedColor, setSelectedColor] = useState(PROJECT_COLORS[0]);

  const { data: projects = [], isLoading } = useGetProjects(
    activeCompanyId as number,
    { query: { enabled: !!activeCompanyId } }
  );

  const { data: teams = [] } = useGetTeams(
    activeCompanyId as number,
    { query: { enabled: !!activeCompanyId } }
  );

  const seedMutation = useSeedProjects({
    mutation: {
      onSuccess: (data: any) => {
        if (data?.skipped) {
          toast({ title: "Demo data already exists" });
        } else {
          queryClient.invalidateQueries({ queryKey: getGetProjectsQueryKey(activeCompanyId!) });
          toast({ title: `Seeded ${data.projects} projects with ${data.tasks} tasks` });
        }
      }
    }
  });

  const createMutation = useCreateProject({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetProjectsQueryKey(activeCompanyId!) });
        setIsCreateOpen(false);
        setSelectedColor(PROJECT_COLORS[0]);
        toast({ title: "Project created successfully" });
      }
    }
  });

  const deleteMutation = useDeleteProject({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetProjectsQueryKey(activeCompanyId!) });
        toast({ title: "Project deleted" });
      }
    }
  });

  const handleCreate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const teamId = fd.get("teamId") as string;
    createMutation.mutate({
      companyId: activeCompanyId!,
      data: {
        name: fd.get("name") as string,
        description: fd.get("description") as string || undefined,
        teamId: teamId ? parseInt(teamId) : undefined,
        color: selectedColor,
      }
    });
  };

  const statusColors: Record<string, string> = {
    active: "bg-green-100 text-green-700",
    paused: "bg-amber-100 text-amber-700",
    completed: "bg-blue-100 text-blue-700",
    archived: "bg-gray-100 text-gray-600",
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Projects"
        description="Manage all your projects and track progress across teams."
        action={
          <div className="flex gap-2">
            <Button variant="outline" size="sm"
              onClick={() => seedMutation.mutate({ companyId: activeCompanyId! })}
              disabled={seedMutation.isPending}>
              <Database className="w-4 h-4 mr-2" />
              {seedMutation.isPending ? "Seeding..." : "Load Demo Data"}
            </Button>
            <Button onClick={() => setIsCreateOpen(true)} className="rounded-xl shadow-lg shadow-primary/20">
              <Plus className="w-4 h-4 mr-2" /> New Project
            </Button>
          </div>
        }
      />

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-44 rounded-2xl" />)}
        </div>
      ) : projects.length === 0 ? (
        <div className="text-center py-20 bg-card rounded-2xl border border-border/50">
          <FolderKanban className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-semibold mb-2">No projects yet</h3>
          <p className="text-muted-foreground mb-6">Create a project or load demo data to get started.</p>
          <div className="flex gap-3 justify-center">
            <Button variant="outline" onClick={() => seedMutation.mutate({ companyId: activeCompanyId! })}>
              <Database className="w-4 h-4 mr-2" /> Load Demo Data
            </Button>
            <Button onClick={() => setIsCreateOpen(true)}><Plus className="w-4 h-4 mr-2" /> New Project</Button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {projects.map((project: any) => (
            <div key={project.id} className="bg-card rounded-2xl border border-border/50 shadow-sm hover:shadow-md transition-all overflow-hidden group">
              <div className="h-1.5" style={{ backgroundColor: project.color }} />
              <div className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-lg flex-shrink-0"
                      style={{ backgroundColor: project.color }}>
                      {project.name.charAt(0)}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-semibold text-base truncate">{project.name}</h3>
                      {project.description && (
                        <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{project.description}</p>
                      )}
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:bg-destructive/10 opacity-0 group-hover:opacity-100 flex-shrink-0 ml-1"
                    onClick={() => confirm(`Delete project "${project.name}"?`) && deleteMutation.mutate({ companyId: activeCompanyId!, projectId: project.id })}>
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>

                <div className="flex items-center gap-4 text-sm text-muted-foreground mb-4">
                  <div className="flex items-center gap-1.5">
                    <CheckSquare className="w-4 h-4" />
                    <span>{project.taskCount} tasks</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Users className="w-4 h-4" />
                    <span>{project.members?.length || 0} members</span>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <Badge className={cn("text-xs", statusColors[project.status] || statusColors.active)}>
                    {project.status?.charAt(0).toUpperCase() + project.status?.slice(1) || "Active"}
                  </Badge>
                  <Link href={`/projects/${project.id}`}>
                    <Button variant="ghost" size="sm" className="h-7 text-xs gap-1 text-primary hover:text-primary">
                      Open <ChevronRight className="w-3.5 h-3.5" />
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>New Project</DialogTitle></DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div><Label>Project Name *</Label><Input name="name" placeholder="e.g. Website Redesign" required className="mt-1" /></div>
            <div><Label>Description</Label><Input name="description" placeholder="What is this project about?" className="mt-1" /></div>
            <div>
              <Label>Team (Optional)</Label>
              <select name="teamId" className="mt-1 w-full border border-input bg-background rounded-md px-3 py-2 text-sm">
                <option value="">No team</option>
                {teams.map((t: any) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>
            <div>
              <Label>Color</Label>
              <div className="flex gap-2 mt-2 flex-wrap">
                {PROJECT_COLORS.map(c => (
                  <button key={c} type="button"
                    className={`w-7 h-7 rounded-full border-2 transition-all ${selectedColor === c ? "border-foreground scale-110" : "border-transparent"}`}
                    style={{ backgroundColor: c }} onClick={() => setSelectedColor(c)} />
                ))}
              </div>
            </div>
            <Button type="submit" className="w-full" disabled={createMutation.isPending}>
              {createMutation.isPending ? "Creating..." : "Create Project"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

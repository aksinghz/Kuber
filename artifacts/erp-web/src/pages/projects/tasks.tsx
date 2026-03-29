import { useState } from "react";
import { useApp } from "@/context/AppContext";
import { useGetProjects, useGetTasks } from "@workspace/api-client-react";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { CheckSquare, Calendar, Flag, FolderKanban, AlertTriangle } from "lucide-react";
import { Link } from "wouter";
import { cn } from "@/lib/utils";
import { format } from "date-fns";

const STATUSES = [
  { key: "todo", label: "To Do", color: "bg-gray-100 text-gray-700 border-gray-200" },
  { key: "in_progress", label: "In Progress", color: "bg-blue-100 text-blue-700 border-blue-200" },
  { key: "review", label: "Review", color: "bg-amber-100 text-amber-700 border-amber-200" },
  { key: "done", label: "Done", color: "bg-green-100 text-green-700 border-green-200" },
];

const PRIORITIES = [
  { key: "low", label: "Low", color: "text-gray-500", bg: "bg-gray-100" },
  { key: "medium", label: "Medium", color: "text-amber-600", bg: "bg-amber-50" },
  { key: "high", label: "High", color: "text-red-600", bg: "bg-red-50" },
];

function ProjectTasksSection({ project, filterStatus, filterPriority }: {
  project: any;
  filterStatus: string;
  filterPriority: string;
}) {
  const { activeCompanyId } = useApp();
  const { data: tasks = [], isLoading } = useGetTasks(
    activeCompanyId as number,
    project.id,
    {
      status: filterStatus || undefined,
      priority: filterPriority || undefined,
    },
    { query: { enabled: !!activeCompanyId } }
  );

  if (isLoading) return <Skeleton className="h-16 w-full rounded-xl" />;
  if ((tasks as any[]).length === 0) return null;

  return (
    <div className="bg-card rounded-2xl border border-border/50 shadow-sm overflow-hidden">
      <div className="flex items-center gap-3 px-5 py-3 border-b border-border/50 bg-muted/30">
        <div className="w-6 h-6 rounded-md flex items-center justify-center text-white text-xs font-bold"
          style={{ backgroundColor: project.color || "#6366f1" }}>
          {project.name.charAt(0)}
        </div>
        <span className="font-semibold text-sm">{project.name}</span>
        <Badge variant="secondary" className="text-xs ml-auto">{(tasks as any[]).length} tasks</Badge>
        <Link href={`/projects/${project.id}`}>
          <span className="text-xs text-primary hover:underline cursor-pointer">Open project →</span>
        </Link>
      </div>
      <table className="w-full">
        <tbody>
          {(tasks as any[]).map((task: any) => {
            const status = STATUSES.find(s => s.key === task.status) || STATUSES[0];
            const priority = PRIORITIES.find(p => p.key === task.priority) || PRIORITIES[1];
            const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && task.status !== "done";
            return (
              <tr key={task.id} className="border-b border-border/40 last:border-0 hover:bg-muted/20">
                <td className="py-2.5 px-5">
                  <span className="text-sm">{task.title}</span>
                </td>
                <td className="py-2.5 px-3">
                  <Badge className={cn("text-xs border", status.color)}>{status.label}</Badge>
                </td>
                <td className="py-2.5 px-3">
                  <span className={cn("inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-medium", priority.bg, priority.color)}>
                    <Flag className="w-2.5 h-2.5" /> {priority.label}
                  </span>
                </td>
                <td className="py-2.5 px-3">
                  <div className="flex -space-x-1">
                    {task.assignees?.slice(0, 3).map((a: any) => (
                      <div key={a.id} title={a.userName}
                        className="w-6 h-6 rounded-full bg-primary/20 border-2 border-background flex items-center justify-center text-xs font-bold text-primary">
                        {(a.userName || "U").charAt(0).toUpperCase()}
                      </div>
                    ))}
                    {!task.assignees?.length && <span className="text-xs text-muted-foreground">—</span>}
                  </div>
                </td>
                <td className="py-2.5 px-5 text-right">
                  {task.dueDate ? (
                    <span className={cn("text-xs flex items-center justify-end gap-0.5", isOverdue ? "text-red-500 font-medium" : "text-muted-foreground")}>
                      {isOverdue && <AlertTriangle className="w-3 h-3" />}
                      <Calendar className="w-2.5 h-2.5" />
                      {format(new Date(task.dueDate), "MMM d, yyyy")}
                    </span>
                  ) : <span className="text-xs text-muted-foreground">No due date</span>}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default function AllTasksPage() {
  const { activeCompanyId } = useApp();
  const [filterStatus, setFilterStatus] = useState("");
  const [filterPriority, setFilterPriority] = useState("");

  const { data: projects = [], isLoading: projectsLoading } = useGetProjects(
    activeCompanyId as number,
    { query: { enabled: !!activeCompanyId } }
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <CheckSquare className="w-6 h-6 text-primary" /> All Tasks
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">Tasks across all your projects</p>
        </div>
      </div>

      <div className="bg-card rounded-2xl border border-border/50 p-4 flex gap-4 flex-wrap items-center">
        <div className="flex items-center gap-2">
          <label className="text-sm text-muted-foreground font-medium">Status:</label>
          <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
            className="text-sm border border-input bg-background rounded-lg px-2 py-1.5">
            <option value="">All statuses</option>
            {STATUSES.map(s => <option key={s.key} value={s.key}>{s.label}</option>)}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm text-muted-foreground font-medium">Priority:</label>
          <select value={filterPriority} onChange={e => setFilterPriority(e.target.value)}
            className="text-sm border border-input bg-background rounded-lg px-2 py-1.5">
            <option value="">All priorities</option>
            {PRIORITIES.map(p => <option key={p.key} value={p.key}>{p.label}</option>)}
          </select>
        </div>
        {(filterStatus || filterPriority) && (
          <button onClick={() => { setFilterStatus(""); setFilterPriority(""); }}
            className="text-xs text-muted-foreground hover:text-foreground underline">
            Clear filters
          </button>
        )}
      </div>

      {projectsLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-36 w-full rounded-2xl" />)}
        </div>
      ) : (projects as any[]).length === 0 ? (
        <div className="text-center py-20">
          <FolderKanban className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
          <p className="text-muted-foreground">No projects found.</p>
          <Link href="/projects">
            <span className="text-sm text-primary hover:underline cursor-pointer">Go to Projects →</span>
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {(projects as any[]).map((project: any) => (
            <ProjectTasksSection
              key={project.id}
              project={project}
              filterStatus={filterStatus}
              filterPriority={filterPriority}
            />
          ))}
        </div>
      )}
    </div>
  );
}

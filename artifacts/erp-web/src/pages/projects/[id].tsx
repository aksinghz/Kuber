import { useState } from "react";
import { useParams } from "wouter";
import { useApp } from "@/context/AppContext";
import {
  useGetProject, useGetTasks, useGetProjectCustomFields,
  useCreateTask, useUpdateTask, useDeleteTask,
  useCreateProjectCustomField, useUpdateProjectCustomField, useDeleteProjectCustomField,
  useAddProjectMember, useRemoveProjectMember,
  getGetTasksQueryKey, getGetProjectCustomFieldsQueryKey, getGetProjectQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ArrowLeft, Plus, List, Kanban, Settings2, Trash2,
  ChevronDown, ChevronUp, Calendar, Flag,
  AlertTriangle, Brain, Zap, GripVertical, MoveUp, MoveDown,
  UserPlus, X
} from "lucide-react";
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

function PriorityBadge({ priority }: { priority: string }) {
  const p = PRIORITIES.find(x => x.key === priority) || PRIORITIES[1];
  return (
    <span className={cn("inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium", p.bg, p.color)}>
      <Flag className="w-2.5 h-2.5" /> {p.label}
    </span>
  );
}

function StatusBadge({ status, onChange }: { status: string; onChange?: (s: string) => void }) {
  const s = STATUSES.find(x => x.key === status) || STATUSES[0];
  if (!onChange) return <Badge className={cn("text-xs border", s.color)}>{s.label}</Badge>;
  return (
    <select value={status} onChange={e => onChange(e.target.value)}
      className={cn("text-xs px-2 py-0.5 rounded-full border font-medium cursor-pointer bg-transparent", s.color)}
      onClick={e => e.stopPropagation()}>
      {STATUSES.map(st => <option key={st.key} value={st.key}>{st.label}</option>)}
    </select>
  );
}

function TaskRow({ task, customFields, onUpdate, onDelete }: {
  task: any;
  customFields: any[];
  onUpdate: (id: number, data: any) => void;
  onDelete: (id: number) => void;
}) {
  const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && task.status !== "done";

  return (
    <tr className="border-b border-border/50 hover:bg-muted/30 transition-colors group">
      <td className="py-3 px-4">
        <span className="font-medium text-sm">{task.title}</span>
      </td>
      <td className="py-3 px-4">
        <StatusBadge status={task.status} onChange={s => onUpdate(task.id, { status: s })} />
      </td>
      <td className="py-3 px-4">
        <PriorityBadge priority={task.priority} />
      </td>
      <td className="py-3 px-4">
        <div className="flex -space-x-1">
          {task.assignees?.slice(0, 3).map((a: any) => (
            <div key={a.id} title={a.userName}
              className="w-6 h-6 rounded-full bg-primary/20 border-2 border-background flex items-center justify-center text-xs font-semibold text-primary">
              {(a.userName || "U").charAt(0).toUpperCase()}
            </div>
          ))}
          {!task.assignees?.length && <span className="text-xs text-muted-foreground">—</span>}
        </div>
      </td>
      <td className="py-3 px-4">
        {task.dueDate ? (
          <span className={cn("text-xs flex items-center gap-0.5", isOverdue ? "text-red-500 font-medium" : "text-muted-foreground")}>
            {isOverdue && <AlertTriangle className="w-3 h-3" />}
            {format(new Date(task.dueDate), "MMM d")}
          </span>
        ) : <span className="text-xs text-muted-foreground">—</span>}
      </td>
      {customFields.filter((f: any) => f.isVisible).map((field: any) => {
        const cv = task.customValues?.find((v: any) => v.fieldId === field.id);
        return (
          <td key={field.id} className="py-3 px-4">
            <span className="text-xs text-muted-foreground">{cv?.value || "—"}</span>
          </td>
        );
      })}
      <td className="py-3 px-4">
        <Button variant="ghost" size="icon" className="h-6 w-6 opacity-0 group-hover:opacity-100 text-destructive hover:bg-destructive/10"
          onClick={() => confirm("Delete task?") && onDelete(task.id)}>
          <Trash2 className="w-3 h-3" />
        </Button>
      </td>
    </tr>
  );
}

function KanbanCard({ task, onUpdate, onDelete }: { task: any; onUpdate: (id: number, data: any) => void; onDelete: (id: number) => void }) {
  const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && task.status !== "done";
  return (
    <div className="bg-card rounded-xl p-3 border border-border/50 shadow-sm hover:shadow-md transition-all cursor-default group">
      <div className="flex items-start justify-between gap-2 mb-2">
        <p className="text-sm font-medium leading-tight">{task.title}</p>
        <Button variant="ghost" size="icon" className="h-5 w-5 flex-shrink-0 opacity-0 group-hover:opacity-100 text-destructive hover:bg-destructive/10"
          onClick={() => confirm("Delete task?") && onDelete(task.id)}>
          <Trash2 className="w-3 h-3" />
        </Button>
      </div>
      <div className="flex items-center justify-between flex-wrap gap-1">
        <PriorityBadge priority={task.priority} />
        <div className="flex items-center gap-1.5">
          {task.dueDate && (
            <span className={cn("text-xs flex items-center gap-0.5", isOverdue ? "text-red-500" : "text-muted-foreground")}>
              <Calendar className="w-2.5 h-2.5" />
              {format(new Date(task.dueDate), "MMM d")}
            </span>
          )}
          {task.assignees?.slice(0, 2).map((a: any) => (
            <div key={a.id} title={a.userName}
              className="w-5 h-5 rounded-full bg-primary/20 flex items-center justify-center text-xs font-semibold text-primary">
              {(a.userName || "U").charAt(0).toUpperCase()}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function AIPanel({ tasks }: { tasks: any[] }) {
  const overdue = tasks.filter(t => t.dueDate && new Date(t.dueDate) < new Date() && t.status !== "done");
  const highPri = tasks.filter(t => t.priority === "high" && t.status !== "done");
  const inProgress = tasks.filter(t => t.status === "in_progress");
  const review = tasks.filter(t => t.status === "review");
  const todo = tasks.filter(t => t.status === "todo");

  const insights: { type: string; text: string }[] = [];
  if (overdue.length > 0) insights.push({ type: "warning", text: `${overdue.length} task${overdue.length > 1 ? "s are" : " is"} overdue. Prioritize: "${overdue[0]?.title}"` });
  if (inProgress.length > 3) insights.push({ type: "warning", text: `${inProgress.length} tasks in progress — consider reducing WIP to improve focus.` });
  if (review.length > 2) insights.push({ type: "info", text: `${review.length} tasks awaiting review — team may be bottlenecked on approvals.` });
  if (highPri.length > 0) insights.push({ type: "action", text: `${highPri.length} high-priority task${highPri.length > 1 ? "s" : ""} pending: "${highPri[0]?.title}"` });
  if (todo.length > 5) insights.push({ type: "info", text: `${todo.length} tasks in backlog. Consider sprint planning.` });
  if (insights.length === 0) insights.push({ type: "success", text: "No critical bottlenecks. Keep the momentum going!" });

  return (
    <div className="w-72 flex-shrink-0 bg-card rounded-2xl border border-border/50 shadow-sm p-4 h-fit sticky top-4">
      <div className="flex items-center gap-2 mb-4">
        <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
          <Brain className="w-4 h-4 text-primary" />
        </div>
        <div>
          <h3 className="text-sm font-semibold">AI Assistant</h3>
          <p className="text-xs text-muted-foreground">Smart insights</p>
        </div>
      </div>

      <div className="space-y-3">
        {insights.map((ins, i) => (
          <div key={i} className={cn("p-3 rounded-xl text-xs leading-relaxed",
            ins.type === "warning" ? "bg-red-50 text-red-700 border border-red-100" :
            ins.type === "action" ? "bg-amber-50 text-amber-700 border border-amber-100" :
            ins.type === "success" ? "bg-green-50 text-green-700 border border-green-100" :
            "bg-blue-50 text-blue-700 border border-blue-100"
          )}>
            <div className="flex items-start gap-1.5">
              <Zap className="w-3 h-3 mt-0.5 flex-shrink-0" />
              {ins.text}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 pt-4 border-t border-border/50 space-y-2">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Load Distribution</p>
        {STATUSES.map(s => {
          const count = tasks.filter((t: any) => t.status === s.key).length;
          const pct = tasks.length > 0 ? Math.round((count / tasks.length) * 100) : 0;
          return (
            <div key={s.key} className="flex items-center gap-2">
              <span className="text-xs w-20 text-muted-foreground truncate">{s.label}</span>
              <div className="flex-1 bg-muted rounded-full h-1.5">
                <div className="h-1.5 rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} />
              </div>
              <span className="text-xs text-muted-foreground w-5 text-right">{count}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function ProjectDetailPage() {
  const params = useParams() as { id: string };
  const projectId = parseInt(params.id);
  const { activeCompanyId } = useApp();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [view, setView] = useState<"list" | "board" | "fields">("list");
  const [isCreateTaskOpen, setIsCreateTaskOpen] = useState(false);
  const [isCreateFieldOpen, setIsCreateFieldOpen] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [filterStatus, setFilterStatus] = useState("");
  const [filterPriority, setFilterPriority] = useState("");
  const [filterDueBefore, setFilterDueBefore] = useState("");
  const [filterDueAfter, setFilterDueAfter] = useState("");
  const [filterAssigneeId, setFilterAssigneeId] = useState("");
  const [filterCustomFieldId, setFilterCustomFieldId] = useState("");
  const [filterCustomFieldValue, setFilterCustomFieldValue] = useState("");
  const [sortBy, setSortBy] = useState("order");
  const [sortDir, setSortDir] = useState("asc");
  const [dragTask, setDragTask] = useState<any>(null);
  const [fieldOptions, setFieldOptions] = useState("");
  const [fieldTypeSelected, setFieldTypeSelected] = useState("text");
  const [shareUserId, setShareUserId] = useState("");

  const { data: project, isLoading: projectLoading } = useGetProject(
    activeCompanyId as number, projectId,
    { query: { enabled: !!activeCompanyId && !!projectId } }
  );

  const { data: tasks = [], isLoading: tasksLoading } = useGetTasks(
    activeCompanyId as number, projectId,
    {
      status: filterStatus || undefined,
      priority: filterPriority || undefined,
      sortBy,
      sortDir,
      ...(filterDueBefore && { dueBefore: filterDueBefore }),
      ...(filterDueAfter && { dueAfter: filterDueAfter }),
      ...(filterAssigneeId && { assigneeId: parseInt(filterAssigneeId) }),
      ...(filterCustomFieldId && filterCustomFieldValue && { customFieldId: parseInt(filterCustomFieldId), customFieldValue: filterCustomFieldValue }),
    },
    { query: { enabled: !!activeCompanyId && !!projectId } }
  );

  const { data: customFields = [] } = useGetProjectCustomFields(
    activeCompanyId as number, projectId,
    { query: { enabled: !!activeCompanyId && !!projectId } }
  );

  const invalidateTasks = () => queryClient.invalidateQueries({ queryKey: getGetTasksQueryKey(activeCompanyId!, projectId) });
  const invalidateFields = () => queryClient.invalidateQueries({ queryKey: getGetProjectCustomFieldsQueryKey(activeCompanyId!, projectId) });
  const invalidateProject = () => queryClient.invalidateQueries({ queryKey: getGetProjectQueryKey(activeCompanyId!, projectId) });

  const createTaskMutation = useCreateTask({
    mutation: {
      onSuccess: () => { invalidateTasks(); setIsCreateTaskOpen(false); toast({ title: "Task created" }); }
    }
  });

  const updateTaskMutation = useUpdateTask({
    mutation: { onSuccess: () => { invalidateTasks(); } }
  });

  const deleteTaskMutation = useDeleteTask({
    mutation: { onSuccess: () => { invalidateTasks(); toast({ title: "Task deleted" }); } }
  });

  const createFieldMutation = useCreateProjectCustomField({
    mutation: {
      onSuccess: () => {
        invalidateFields();
        setIsCreateFieldOpen(false);
        setFieldOptions("");
        setFieldTypeSelected("text");
        toast({ title: "Custom field added" });
      }
    }
  });

  const updateFieldMutation = useUpdateProjectCustomField({
    mutation: { onSuccess: () => invalidateFields() }
  });

  const deleteFieldMutation = useDeleteProjectCustomField({
    mutation: { onSuccess: () => { invalidateFields(); toast({ title: "Field deleted" }); } }
  });

  const addMemberMutation = useAddProjectMember({
    mutation: {
      onSuccess: () => {
        invalidateProject();
        setShareUserId("");
        toast({ title: "Member added" });
      }
    }
  });

  const removeMemberMutation = useRemoveProjectMember({
    mutation: { onSuccess: () => { invalidateProject(); toast({ title: "Member removed" }); } }
  });

  const handleCreateTask = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const dueDateVal = fd.get("dueDate") as string;
    createTaskMutation.mutate({
      companyId: activeCompanyId!,
      projectId,
      data: {
        title: fd.get("title") as string,
        description: fd.get("description") as string || undefined,
        status: fd.get("status") as string || "todo",
        priority: fd.get("priority") as string || "medium",
        dueDate: dueDateVal || undefined,
      }
    });
  };

  const handleCreateField = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const opts = fieldTypeSelected === "dropdown"
      ? fieldOptions.split(",").map(s => s.trim()).filter(Boolean)
      : [];
    createFieldMutation.mutate({
      companyId: activeCompanyId!,
      projectId,
      data: {
        name: fd.get("name") as string,
        fieldType: fieldTypeSelected,
        options: opts,
      }
    });
  };

  const handleDrop = (e: React.DragEvent, status: string) => {
    e.preventDefault();
    if (!dragTask || dragTask.status === status) return;
    updateTaskMutation.mutate({
      companyId: activeCompanyId!, projectId, taskId: dragTask.id,
      data: { status }
    });
    setDragTask(null);
  };

  const toggleSort = (col: string) => {
    if (sortBy === col) setSortDir(d => d === "asc" ? "desc" : "asc");
    else { setSortBy(col); setSortDir("asc"); }
  };

  const moveField = (field: any, direction: "up" | "down") => {
    const fields = customFields as any[];
    const idx = fields.findIndex((f: any) => f.id === field.id);
    const newOrder = direction === "up" ? idx - 1 : idx + 1;
    if (newOrder < 0 || newOrder >= fields.length) return;

    // Swap orders
    updateFieldMutation.mutate({
      companyId: activeCompanyId!, projectId, fieldId: field.id,
      data: { order: newOrder }
    });
    const swapField = fields[newOrder];
    updateFieldMutation.mutate({
      companyId: activeCompanyId!, projectId, fieldId: swapField.id,
      data: { order: idx }
    });
  };

  if (projectLoading) return <div className="flex items-center justify-center h-64"><Skeleton className="h-64 w-full rounded-2xl" /></div>;
  if (!project) return <div className="text-center py-20"><p className="text-muted-foreground">Project not found.</p></div>;

  const visibleFields = (customFields as any[]).filter((f: any) => f.isVisible);
  const sortedFields = [...(customFields as any[])].sort((a, b) => a.order - b.order);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/projects">
          <Button variant="ghost" size="icon" className="h-8 w-8">
            <ArrowLeft className="w-4 h-4" />
          </Button>
        </Link>
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-bold"
            style={{ backgroundColor: (project as any).color || "#6366f1" }}>
            {(project as any).name?.charAt(0)}
          </div>
          <div>
            <h1 className="text-xl font-bold">{(project as any).name}</h1>
            {(project as any).description && <p className="text-sm text-muted-foreground">{(project as any).description}</p>}
          </div>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <div className="flex rounded-xl border border-border overflow-hidden">
            {[
              { key: "list", icon: List, label: "List" },
              { key: "board", icon: Kanban, label: "Board" },
              { key: "fields", icon: Settings2, label: "Fields" },
            ].map(({ key, icon: Icon, label }) => (
              <button key={key} onClick={() => setView(key as any)}
                className={cn("flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium transition-colors",
                  view === key ? "bg-primary text-white" : "text-muted-foreground hover:bg-muted")}>
                <Icon className="w-3.5 h-3.5" /> {label}
              </button>
            ))}
          </div>
          <Button variant="outline" onClick={() => setIsShareOpen(true)} size="sm" className="rounded-xl">
            <UserPlus className="w-4 h-4 mr-1.5" />
            Share
            {(project as any).members?.length > 0 && (
              <span className="ml-1 bg-primary/10 text-primary text-xs px-1.5 py-0.5 rounded-full font-semibold">
                {(project as any).members.length}
              </span>
            )}
          </Button>
          <Button onClick={() => setIsCreateTaskOpen(true)} size="sm" className="rounded-xl">
            <Plus className="w-4 h-4 mr-1.5" /> Task
          </Button>
        </div>
      </div>

      {view === "list" && (
        <>
          <div className="bg-card rounded-2xl border border-border/50 p-4 flex gap-3 flex-wrap items-center">
            <div className="flex items-center gap-2">
              <Label className="text-sm text-muted-foreground">Status:</Label>
              <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
                className="text-sm border border-input bg-background rounded-lg px-2 py-1">
                <option value="">All</option>
                {STATUSES.map(s => <option key={s.key} value={s.key}>{s.label}</option>)}
              </select>
            </div>
            <div className="flex items-center gap-2">
              <Label className="text-sm text-muted-foreground">Priority:</Label>
              <select value={filterPriority} onChange={e => setFilterPriority(e.target.value)}
                className="text-sm border border-input bg-background rounded-lg px-2 py-1">
                <option value="">All</option>
                {PRIORITIES.map(p => <option key={p.key} value={p.key}>{p.label}</option>)}
              </select>
            </div>
            <div className="flex items-center gap-2">
              <Label className="text-sm text-muted-foreground">Assignee:</Label>
              <select value={filterAssigneeId} onChange={e => setFilterAssigneeId(e.target.value)}
                className="text-sm border border-input bg-background rounded-lg px-2 py-1">
                <option value="">All</option>
                {(project as any).members?.filter((m: any) => m.userId).map((m: any) => (
                  <option key={m.userId} value={m.userId}>{m.userName || `User #${m.userId}`}</option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2">
              <Label className="text-sm text-muted-foreground">Due after:</Label>
              <input type="date" value={filterDueAfter} onChange={e => setFilterDueAfter(e.target.value)}
                className="text-sm border border-input bg-background rounded-lg px-2 py-1" />
            </div>
            <div className="flex items-center gap-2">
              <Label className="text-sm text-muted-foreground">Due before:</Label>
              <input type="date" value={filterDueBefore} onChange={e => setFilterDueBefore(e.target.value)}
                className="text-sm border border-input bg-background rounded-lg px-2 py-1" />
            </div>
            {(customFields as any[]).filter((f: any) => f.fieldType === "dropdown" || f.fieldType === "text" || f.fieldType === "checkbox").length > 0 && (
              <>
                <div className="flex items-center gap-2">
                  <Label className="text-sm text-muted-foreground">Field:</Label>
                  <select value={filterCustomFieldId} onChange={e => { setFilterCustomFieldId(e.target.value); setFilterCustomFieldValue(""); }}
                    className="text-sm border border-input bg-background rounded-lg px-2 py-1">
                    <option value="">None</option>
                    {(customFields as any[]).map((f: any) => (
                      <option key={f.id} value={f.id}>{f.name}</option>
                    ))}
                  </select>
                </div>
                {filterCustomFieldId && (
                  <div className="flex items-center gap-2">
                    <Label className="text-sm text-muted-foreground">Value:</Label>
                    {(() => {
                      const field = (customFields as any[]).find((f: any) => f.id === parseInt(filterCustomFieldId));
                      if (field?.fieldType === "dropdown" && field.options?.length > 0) {
                        return (
                          <select value={filterCustomFieldValue} onChange={e => setFilterCustomFieldValue(e.target.value)}
                            className="text-sm border border-input bg-background rounded-lg px-2 py-1">
                            <option value="">Any</option>
                            {field.options.map((opt: string) => <option key={opt} value={opt}>{opt}</option>)}
                          </select>
                        );
                      }
                      if (field?.fieldType === "checkbox") {
                        return (
                          <select value={filterCustomFieldValue} onChange={e => setFilterCustomFieldValue(e.target.value)}
                            className="text-sm border border-input bg-background rounded-lg px-2 py-1">
                            <option value="">Any</option>
                            <option value="true">Checked</option>
                            <option value="false">Unchecked</option>
                          </select>
                        );
                      }
                      return (
                        <input value={filterCustomFieldValue} onChange={e => setFilterCustomFieldValue(e.target.value)}
                          placeholder="Filter value..."
                          className="text-sm border border-input bg-background rounded-lg px-2 py-1 w-28" />
                      );
                    })()}
                  </div>
                )}
              </>
            )}
            {(filterStatus || filterPriority || filterDueAfter || filterDueBefore || filterAssigneeId || filterCustomFieldId) && (
              <Button variant="ghost" size="sm" onClick={() => {
                setFilterStatus(""); setFilterPriority(""); setFilterDueAfter(""); setFilterDueBefore("");
                setFilterAssigneeId(""); setFilterCustomFieldId(""); setFilterCustomFieldValue("");
              }}>Clear filters</Button>
            )}
            <span className="text-sm text-muted-foreground ml-auto">{(tasks as any[]).length} tasks</span>
          </div>

          <div className="bg-card rounded-2xl border border-border/50 shadow-sm overflow-hidden">
            {tasksLoading ? (
              <div className="p-8 space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border/50 bg-muted/30">
                      {[
                        { key: "title", label: "Task" },
                        { key: "status", label: "Status" },
                        { key: "priority", label: "Priority" },
                        { key: "assignees", label: "Assignees", sortable: false },
                        { key: "dueDate", label: "Due Date" },
                      ].map(col => (
                        <th key={col.key}
                          className={cn("py-3 px-4 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap",
                            col.sortable !== false && "cursor-pointer hover:text-foreground")}
                          onClick={() => col.sortable !== false && toggleSort(col.key)}>
                          <div className="flex items-center gap-1">
                            {col.label}
                            {col.sortable !== false && sortBy === col.key && (
                              sortDir === "asc" ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />
                            )}
                          </div>
                        </th>
                      ))}
                      {visibleFields.map((f: any) => (
                        <th key={f.id} className="py-3 px-4 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                          {f.name}
                        </th>
                      ))}
                      <th className="py-3 px-4 w-10" />
                    </tr>
                  </thead>
                  <tbody>
                    {(tasks as any[]).length === 0 ? (
                      <tr><td colSpan={6 + visibleFields.length} className="py-16 text-center text-muted-foreground">
                        No tasks match the filters. Try changing filters or click "+ Task" to create one.
                      </td></tr>
                    ) : (tasks as any[]).map((task: any) => (
                      <TaskRow key={task.id} task={task} customFields={visibleFields}
                        onUpdate={(id, data) => updateTaskMutation.mutate({ companyId: activeCompanyId!, projectId, taskId: id, data })}
                        onDelete={(id) => deleteTaskMutation.mutate({ companyId: activeCompanyId!, projectId, taskId: id })} />
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {view === "board" && (
        <div className="flex gap-4 items-start">
          <div className="flex-1 flex gap-4 min-w-0 overflow-x-auto">
            {STATUSES.map(status => {
              const statusTasks = (tasks as any[]).filter((t: any) => t.status === status.key);
              return (
                <div key={status.key}
                  className="flex-1 min-w-52 max-w-xs"
                  onDragOver={e => e.preventDefault()}
                  onDrop={e => handleDrop(e, status.key)}>
                  <div className={cn("flex items-center justify-between mb-3 px-3 py-2 rounded-xl border", status.color)}>
                    <span className="text-xs font-semibold">{status.label}</span>
                    <Badge variant="secondary" className="text-xs h-5 min-w-5 flex items-center justify-center">
                      {statusTasks.length}
                    </Badge>
                  </div>
                  <div className="space-y-2 min-h-24">
                    {statusTasks.map((task: any) => (
                      <div key={task.id} draggable
                        onDragStart={() => setDragTask(task)}
                        onDragEnd={() => setDragTask(null)}>
                        <KanbanCard task={task}
                          onUpdate={(id, data) => updateTaskMutation.mutate({ companyId: activeCompanyId!, projectId, taskId: id, data })}
                          onDelete={(id) => deleteTaskMutation.mutate({ companyId: activeCompanyId!, projectId, taskId: id })} />
                      </div>
                    ))}
                    {statusTasks.length === 0 && (
                      <div className="h-24 rounded-xl border-2 border-dashed border-border/40 flex items-center justify-center text-xs text-muted-foreground">
                        Drop here
                      </div>
                    )}
                  </div>
                  <button className="mt-2 w-full text-xs text-muted-foreground hover:text-foreground py-1.5 rounded-lg hover:bg-muted/50 flex items-center justify-center gap-1"
                    onClick={() => setIsCreateTaskOpen(true)}>
                    <Plus className="w-3 h-3" /> Add task
                  </button>
                </div>
              );
            })}
          </div>
          <AIPanel tasks={tasks as any[]} />
        </div>
      )}

      {view === "fields" && (
        <div className="bg-card rounded-2xl border border-border/50 shadow-sm p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="font-semibold">Custom Fields</h2>
              <p className="text-sm text-muted-foreground">Add and configure fields to capture extra info on tasks. Drag to reorder.</p>
            </div>
            <Button size="sm" onClick={() => setIsCreateFieldOpen(true)}>
              <Plus className="w-4 h-4 mr-1.5" /> Add Field
            </Button>
          </div>

          {sortedFields.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Settings2 className="w-10 h-10 mx-auto mb-3" />
              <p>No custom fields yet. Add your first field above.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {sortedFields.map((field: any, idx: number) => (
                <div key={field.id} className="flex items-center gap-3 p-3 rounded-xl border border-border/50 hover:bg-muted/30">
                  <GripVertical className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <span className="font-medium text-sm">{field.name}</span>
                    <span className="ml-2 text-xs text-muted-foreground capitalize bg-muted px-1.5 py-0.5 rounded">{field.fieldType}</span>
                    {field.options?.length > 0 && (
                      <span className="ml-2 text-xs text-muted-foreground">({field.options.join(", ")})</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <div className="flex flex-col gap-0.5">
                      <button
                        disabled={idx === 0}
                        onClick={() => moveField(field, "up")}
                        className="p-0.5 rounded hover:bg-muted disabled:opacity-30 disabled:cursor-not-allowed">
                        <MoveUp className="w-3 h-3 text-muted-foreground" />
                      </button>
                      <button
                        disabled={idx === sortedFields.length - 1}
                        onClick={() => moveField(field, "down")}
                        className="p-0.5 rounded hover:bg-muted disabled:opacity-30 disabled:cursor-not-allowed">
                        <MoveDown className="w-3 h-3 text-muted-foreground" />
                      </button>
                    </div>
                    <label className="flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer">
                      <input type="checkbox" checked={field.isVisible}
                        onChange={e => updateFieldMutation.mutate({
                          companyId: activeCompanyId!, projectId, fieldId: field.id,
                          data: { isVisible: e.target.checked }
                        })} />
                      Visible in list
                    </label>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:bg-destructive/10"
                      onClick={() => confirm(`Delete field "${field.name}"?`) && deleteFieldMutation.mutate({
                        companyId: activeCompanyId!, projectId, fieldId: field.id
                      })}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="mt-6 pt-4 border-t border-border/50">
            <p className="text-xs text-muted-foreground">
              Fields marked as "Visible in list" will appear as columns in the List view.
              Use the up/down arrows to reorder fields.
            </p>
          </div>
        </div>
      )}

      <Dialog open={isCreateTaskOpen} onOpenChange={setIsCreateTaskOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>New Task</DialogTitle></DialogHeader>
          <form onSubmit={handleCreateTask} className="space-y-4">
            <div><Label>Title *</Label><Input name="title" placeholder="Task title" required className="mt-1" autoFocus /></div>
            <div><Label>Description</Label><Input name="description" placeholder="Optional details" className="mt-1" /></div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Status</Label>
                <select name="status" defaultValue="todo" className="mt-1 w-full border border-input bg-background rounded-md px-3 py-2 text-sm">
                  {STATUSES.map(s => <option key={s.key} value={s.key}>{s.label}</option>)}
                </select>
              </div>
              <div>
                <Label>Priority</Label>
                <select name="priority" defaultValue="medium" className="mt-1 w-full border border-input bg-background rounded-md px-3 py-2 text-sm">
                  {PRIORITIES.map(p => <option key={p.key} value={p.key}>{p.label}</option>)}
                </select>
              </div>
            </div>
            <div><Label>Due Date</Label><Input name="dueDate" type="date" className="mt-1" /></div>
            <Button type="submit" className="w-full" disabled={createTaskMutation.isPending}>
              {createTaskMutation.isPending ? "Creating..." : "Create Task"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={isCreateFieldOpen} onOpenChange={(v) => { setIsCreateFieldOpen(v); if (!v) { setFieldOptions(""); setFieldTypeSelected("text"); } }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add Custom Field</DialogTitle></DialogHeader>
          <form onSubmit={handleCreateField} className="space-y-4">
            <div><Label>Field Name *</Label><Input name="name" placeholder="e.g. Story Points" required className="mt-1" autoFocus /></div>
            <div>
              <Label>Field Type</Label>
              <select value={fieldTypeSelected} onChange={e => setFieldTypeSelected(e.target.value)}
                className="mt-1 w-full border border-input bg-background rounded-md px-3 py-2 text-sm">
                <option value="text">Text</option>
                <option value="number">Number</option>
                <option value="date">Date</option>
                <option value="dropdown">Dropdown (select)</option>
                <option value="checkbox">Checkbox</option>
              </select>
            </div>
            {fieldTypeSelected === "dropdown" && (
              <div>
                <Label>Options (comma-separated)</Label>
                <Input value={fieldOptions} onChange={e => setFieldOptions(e.target.value)}
                  placeholder="Option A, Option B, Option C" className="mt-1" />
              </div>
            )}
            <Button type="submit" className="w-full" disabled={createFieldMutation.isPending}>
              {createFieldMutation.isPending ? "Adding..." : "Add Field"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={isShareOpen} onOpenChange={setIsShareOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Share Project</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">Add team members to give them access to this project.</p>

            <div className="space-y-2">
              <Label>Current Members</Label>
              {(project as any).members?.length === 0 ? (
                <p className="text-sm text-muted-foreground py-2">No members yet.</p>
              ) : (
                <div className="space-y-1.5">
                  {(project as any).members?.map((member: any) => (
                    <div key={member.id} className="flex items-center justify-between p-2.5 rounded-lg border border-border/50 bg-muted/20">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center text-xs font-bold text-primary">
                          {(member.userName || "U").charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="text-sm font-medium">{member.userName || `User #${member.userId}`}</p>
                          <p className="text-xs text-muted-foreground capitalize">{member.role}</p>
                        </div>
                      </div>
                      {member.role !== "owner" && (
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-destructive"
                          onClick={() => removeMemberMutation.mutate({ companyId: activeCompanyId!, projectId, memberId: member.id })}>
                          <X className="w-3.5 h-3.5" />
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2 pt-2 border-t border-border/50">
              <Label>Add by User ID</Label>
              <p className="text-xs text-muted-foreground">Enter the numeric user ID of the person to add.</p>
              <div className="flex gap-2">
                <Input
                  type="number"
                  placeholder="User ID"
                  value={shareUserId}
                  onChange={e => setShareUserId(e.target.value)}
                  className="flex-1"
                />
                <Button
                  onClick={() => {
                    if (!shareUserId) return;
                    addMemberMutation.mutate({
                      companyId: activeCompanyId!, projectId,
                      data: { userId: parseInt(shareUserId), role: "member" }
                    });
                  }}
                  disabled={!shareUserId || addMemberMutation.isPending}>
                  {addMemberMutation.isPending ? "Adding..." : "Add"}
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

import { useState } from "react";
import { useGetActivityLogs, useGetCompanyUsers } from "@workspace/api-client-react";
import { useApp } from "@/context/AppContext";
import { format } from "date-fns";
import { ChevronLeft, ChevronRight, Monitor, Smartphone, Globe } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { MODULE_LABELS, ALL_MODULES } from "@/lib/permissions";

const ACTION_COLORS: Record<string, string> = {
  login: "bg-green-100 text-green-800",
  logout: "bg-gray-100 text-gray-700",
  create: "bg-blue-100 text-blue-800",
  update: "bg-yellow-100 text-yellow-800",
  delete: "bg-red-100 text-red-800",
};

function getDeviceIcon(userAgent: string | null | undefined) {
  if (!userAgent) return Globe;
  const ua = userAgent.toLowerCase();
  if (ua.includes("mobile") || ua.includes("android") || ua.includes("iphone")) return Smartphone;
  return Monitor;
}

function formatUserAgent(userAgent: string | null | undefined) {
  if (!userAgent) return "Unknown";
  if (userAgent.toLowerCase().includes("chrome")) return "Chrome";
  if (userAgent.toLowerCase().includes("firefox")) return "Firefox";
  if (userAgent.toLowerCase().includes("safari")) return "Safari";
  if (userAgent.toLowerCase().includes("edge")) return "Edge";
  return "Browser";
}

export default function ActivityLogsPage() {
  const { activeCompanyId } = useApp();
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({
    userId: "",
    module: "",
    action: "",
    dateFrom: "",
    dateTo: "",
  });

  const { data: usersData } = useGetCompanyUsers(activeCompanyId ?? 0, {
    query: { enabled: !!activeCompanyId },
  });
  const users = usersData ?? [];

  const params = {
    page,
    limit: 50,
    ...(filters.userId && { userId: parseInt(filters.userId) }),
    ...(filters.module && filters.module !== "__all__" && { module: filters.module }),
    ...(filters.action && filters.action !== "__all__" && { action: filters.action }),
    ...(filters.dateFrom && { dateFrom: filters.dateFrom }),
    ...(filters.dateTo && { dateTo: filters.dateTo }),
  };

  const { data, isLoading } = useGetActivityLogs(params);

  const logs = data?.data ?? [];
  const pagination = data?.pagination;

  function handleFilter(key: string, value: string) {
    setFilters(f => ({ ...f, [key]: value }));
    setPage(1);
  }

  function clearFilters() {
    setFilters({ userId: "", module: "", action: "", dateFrom: "", dateTo: "" });
    setPage(1);
  }

  const hasFilters = Object.values(filters).some(v => v !== "");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">User Activity Logs</h1>
        <p className="text-muted-foreground text-sm mt-1">Track all user actions across the system</p>
      </div>

      <div className="bg-card rounded-xl border border-border p-4">
        <div className="flex flex-wrap gap-3 items-end">
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-muted-foreground">User</label>
            <Select value={filters.userId || "__all__"} onValueChange={v => handleFilter("userId", v === "__all__" ? "" : v)}>
              <SelectTrigger className="w-44 h-9 text-sm">
                <SelectValue placeholder="All users" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">All users</SelectItem>
                {users.map(u => (
                  <SelectItem key={u.id} value={String(u.id)}>{u.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-muted-foreground">Module</label>
            <Select value={filters.module || "__all__"} onValueChange={v => handleFilter("module", v === "__all__" ? "" : v)}>
              <SelectTrigger className="w-44 h-9 text-sm">
                <SelectValue placeholder="All modules" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">All modules</SelectItem>
                {ALL_MODULES.map(m => (
                  <SelectItem key={m} value={m}>{MODULE_LABELS[m]}</SelectItem>
                ))}
                <SelectItem value="bank-accounts">Bank Accounts</SelectItem>
                <SelectItem value="income">Income</SelectItem>
                <SelectItem value="chart-of-accounts">Chart of Accounts</SelectItem>
                <SelectItem value="money-transfers">Money Transfers</SelectItem>
                <SelectItem value="purchase-returns">Purchase Returns</SelectItem>
                <SelectItem value="leave">Leave Management</SelectItem>
                <SelectItem value="payroll">Payroll</SelectItem>
                <SelectItem value="attendance">Attendance</SelectItem>
                <SelectItem value="hr">HR Operations</SelectItem>
                <SelectItem value="auth">Authentication</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-muted-foreground">Action</label>
            <Select value={filters.action || "__all__"} onValueChange={v => handleFilter("action", v === "__all__" ? "" : v)}>
              <SelectTrigger className="w-36 h-9 text-sm">
                <SelectValue placeholder="All actions" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">All actions</SelectItem>
                <SelectItem value="login">Login</SelectItem>
                <SelectItem value="logout">Logout</SelectItem>
                <SelectItem value="create">Create</SelectItem>
                <SelectItem value="update">Update</SelectItem>
                <SelectItem value="delete">Delete</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-muted-foreground">From</label>
            <Input
              type="date"
              value={filters.dateFrom}
              onChange={e => handleFilter("dateFrom", e.target.value)}
              className="h-9 text-sm w-36"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-muted-foreground">To</label>
            <Input
              type="date"
              value={filters.dateTo}
              onChange={e => handleFilter("dateTo", e.target.value)}
              className="h-9 text-sm w-36"
            />
          </div>

          {hasFilters && (
            <Button variant="ghost" size="sm" onClick={clearFilters} className="h-9 text-muted-foreground">
              Clear filters
            </Button>
          )}
        </div>
      </div>

      <div className="bg-card rounded-xl border border-border overflow-hidden">
        {isLoading ? (
          <div className="py-16 text-center text-muted-foreground text-sm">Loading activity logs...</div>
        ) : logs.length === 0 ? (
          <div className="py-16 text-center text-muted-foreground text-sm">No activity logs found</div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/50">
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Time</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">User</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Action</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Module</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Entity</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">IP Address</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Device</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {logs.map(log => {
                    const DeviceIcon = getDeviceIcon(log.userAgent);
                    return (
                      <tr key={log.id} className="hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-3 text-muted-foreground whitespace-nowrap text-xs">
                          {format(new Date(log.createdAt), "dd MMM yyyy, HH:mm:ss")}
                        </td>
                        <td className="px-4 py-3">
                          <div>
                            <p className="font-medium text-foreground">{log.userName || "System"}</p>
                            {log.userEmail && <p className="text-xs text-muted-foreground">{log.userEmail}</p>}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className={cn(
                            "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium",
                            ACTION_COLORS[log.action] ?? "bg-gray-100 text-gray-700"
                          )}>
                            {log.action}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground text-sm capitalize">
                          {log.module ? (MODULE_LABELS[log.module as keyof typeof MODULE_LABELS] ?? log.module) : "—"}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground text-sm">
                          {log.entityType ? (
                            <span>{log.entityType}{log.entityId ? ` #${log.entityId}` : ""}</span>
                          ) : "—"}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground font-mono text-xs">
                          {log.ipAddress || "—"}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5 text-muted-foreground">
                            <DeviceIcon className="w-3.5 h-3.5 flex-shrink-0" />
                            <span className="text-xs">{formatUserAgent(log.userAgent)}</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {pagination && pagination.totalPages > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-border">
                <p className="text-sm text-muted-foreground">
                  Showing {((pagination.page - 1) * pagination.limit) + 1}–{Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total} entries
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page === 1}
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </Button>
                  <span className="text-sm text-muted-foreground">
                    Page {pagination.page} of {pagination.totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage(p => Math.min(pagination.totalPages, p + 1))}
                    disabled={page === pagination.totalPages}
                  >
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

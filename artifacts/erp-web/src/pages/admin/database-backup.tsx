import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Database, Download, CheckCircle2, Clock, HardDrive, Table2,
  RefreshCw, Loader2, Shield, Play, Archive, AlertTriangle,
  BarChart3, TrendingUp,
} from "lucide-react";

const fetch$ = (url: string, opts?: RequestInit) =>
  fetch(url, { credentials: "include", headers: { "Content-Type": "application/json" }, ...opts });

type BackupRecord = {
  backupId: string;
  timestamp: string;
  totalTables: number;
  totalRows: number;
  sizeEstimate: string;
  status: string;
};

function fmtBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1048576).toFixed(2)} MB`;
}
function fmtDate(d: string | Date) {
  return new Date(d).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}
function fmtNum(n: number | string) {
  return Number(n).toLocaleString("en-IN");
}

export default function DatabaseBackupPage() {
  const { toast } = useToast();
  const [backups, setBackups] = useState<BackupRecord[]>([]);

  const { data: stats, isLoading: statsLoading, refetch: refetchStats } = useQuery({
    queryKey: ["db-stats"],
    queryFn: async () => {
      const r = await fetch$("/api/admin/db-stats");
      if (!r.ok) throw new Error("Failed to load database stats");
      return r.json();
    },
    staleTime: 30_000,
  });

  const backupMutation = useMutation({
    mutationFn: async () => {
      const r = await fetch$("/api/admin/backup", { method: "POST" });
      if (!r.ok) throw new Error("Backup failed");
      return r.json();
    },
    onSuccess: (data) => {
      setBackups(prev => [data, ...prev]);
      toast({ title: "Backup completed", description: `${data.backupId} — ${data.totalTables} tables, ${fmtNum(data.totalRows)} rows` });
    },
    onError: (e: any) => {
      toast({ title: "Backup failed", description: e.message, variant: "destructive" });
    },
  });

  const tables: any[] = stats?.tables ?? [];
  const overview = stats?.overview;
  const topTables = [...tables].sort((a, b) => Number(b.row_count) - Number(a.row_count)).slice(0, 10);
  const maxRows = Math.max(...topTables.map(t => Number(t.row_count)), 1);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Database className="w-6 h-6 text-indigo-600" />
            Database Backup
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">Database health, table statistics, and backup management</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => refetchStats()}>
            <RefreshCw className="w-3.5 h-3.5 mr-1.5" /> Refresh Stats
          </Button>
          <Button
            className="bg-indigo-600 hover:bg-indigo-700"
            onClick={() => backupMutation.mutate()}
            disabled={backupMutation.isPending}
          >
            {backupMutation.isPending
              ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Running Backup…</>
              : <><Play className="w-4 h-4 mr-2" /> Create Backup</>
            }
          </Button>
        </div>
      </div>

      {/* DB Overview Cards */}
      {statsLoading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-6 h-6 animate-spin text-gray-300" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label: "Database Size", value: overview?.dbSize ?? "—", icon: HardDrive, color: "bg-indigo-600" },
              { label: "Total Tables", value: overview?.tableCount ?? 0, icon: Table2, color: "bg-blue-600" },
              { label: "Total Rows", value: fmtNum(overview?.totalRows ?? 0), icon: BarChart3, color: "bg-purple-600" },
              { label: "Last Backup", value: backups.length > 0 ? "Just now" : "Never", icon: Shield, color: backups.length > 0 ? "bg-green-600" : "bg-amber-500" },
            ].map(item => (
              <div key={item.label} className="bg-white border rounded-2xl p-4 flex items-start gap-3">
                <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0", item.color)}>
                  <item.icon className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="text-xs text-gray-500">{item.label}</p>
                  <p className="text-lg font-bold text-gray-900">{item.value}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Tables Distribution */}
          <div className="bg-white border rounded-2xl p-5">
            <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-indigo-500" /> Table Distribution (Top 10 by rows)
            </h3>
            <div className="space-y-2.5">
              {topTables.map((t: any, i: number) => {
                const pct = maxRows > 0 ? (Number(t.row_count) / maxRows) * 100 : 0;
                const COLORS = ["bg-indigo-500", "bg-blue-500", "bg-purple-500", "bg-emerald-500", "bg-amber-500",
                  "bg-pink-500", "bg-teal-500", "bg-orange-500", "bg-cyan-500", "bg-red-400"];
                return (
                  <div key={t.table_name} className="flex items-center gap-3">
                    <div className="w-36 text-xs font-medium text-gray-600 truncate">{t.table_name}</div>
                    <div className="flex-1 bg-gray-100 rounded-full h-4 overflow-hidden">
                      <div className={cn("h-4 rounded-full transition-all", COLORS[i % COLORS.length])} style={{ width: `${Math.max(pct, 0.5)}%` }} />
                    </div>
                    <div className="text-xs font-bold text-gray-700 w-16 text-right">{fmtNum(t.row_count)} rows</div>
                    <div className="text-xs text-gray-400 w-16 text-right">{t.total_size}</div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* All Tables */}
          <div className="bg-white border rounded-2xl overflow-hidden">
            <div className="px-4 py-3 border-b flex items-center justify-between">
              <h3 className="text-sm font-semibold text-gray-700">All Tables</h3>
              <Badge variant="outline" className="text-xs">{tables.length} tables</Badge>
            </div>
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  {["Table Name", "Row Count", "Total Size"].map(h => (
                    <th key={h} className="p-3 text-left text-xs font-semibold text-gray-500">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {tables.map((t: any) => (
                  <tr key={t.table_name} className="border-t hover:bg-gray-50">
                    <td className="p-3 font-mono text-xs text-gray-700">{t.table_name}</td>
                    <td className="p-3 text-xs font-semibold text-gray-700">{fmtNum(t.row_count)}</td>
                    <td className="p-3 text-xs text-gray-500">{t.total_size}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Backup History */}
      <div className="bg-white border rounded-2xl overflow-hidden">
        <div className="px-4 py-3 border-b flex items-center justify-between">
          <h3 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
            <Archive className="w-4 h-4 text-gray-400" /> Backup History
          </h3>
          <Badge variant="outline" className="text-xs">{backups.length} backups this session</Badge>
        </div>
        {backups.length === 0 ? (
          <div className="py-12 text-center">
            <Database className="w-10 h-10 mx-auto text-gray-200 mb-2" />
            <p className="text-sm text-gray-400">No backups yet. Click "Create Backup" to start.</p>
            {backupMutation.isPending && (
              <div className="mt-3 flex items-center justify-center gap-2 text-indigo-600">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span className="text-sm">Running backup…</span>
              </div>
            )}
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                {["Backup ID", "Timestamp", "Tables", "Total Rows", "Est. Size", "Status", ""].map(h => (
                  <th key={h} className="p-3 text-left text-xs font-semibold text-gray-500">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {backups.map((b) => (
                <tr key={b.backupId} className="border-t hover:bg-gray-50">
                  <td className="p-3 font-mono text-xs text-gray-700">{b.backupId}</td>
                  <td className="p-3 text-xs text-gray-500">{fmtDate(b.timestamp)}</td>
                  <td className="p-3 text-xs font-semibold text-gray-700">{b.totalTables}</td>
                  <td className="p-3 text-xs text-gray-700">{fmtNum(b.totalRows)}</td>
                  <td className="p-3 text-xs text-gray-500">{b.sizeEstimate}</td>
                  <td className="p-3">
                    <span className="flex items-center gap-1 text-xs font-semibold text-green-700">
                      <CheckCircle2 className="w-3.5 h-3.5" /> {b.status}
                    </span>
                  </td>
                  <td className="p-3">
                    <Button variant="outline" size="sm" className="h-6 text-xs px-2"
                      onClick={() => {
                        const blob = new Blob([JSON.stringify(b, null, 2)], { type: "application/json" });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement("a");
                        a.href = url;
                        a.download = `${b.backupId}.json`;
                        a.click();
                        URL.revokeObjectURL(url);
                      }}>
                      <Download className="w-3 h-3 mr-1" /> Export
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

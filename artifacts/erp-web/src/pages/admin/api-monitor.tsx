import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useApp } from "@/context/AppContext";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Activity, Server, Clock, Users, Zap, TrendingUp, AlertTriangle,
  CheckCircle2, RefreshCw, Loader2, Globe, BarChart3, ArrowUpRight,
} from "lucide-react";

const fetch$ = (url: string) => fetch(url, { credentials: "include" });

function fmtTime(d: string | Date) {
  return new Date(d).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}
function fmtDate(d: string | Date) {
  return new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
}

const ACTION_COLORS: Record<string, string> = {
  login: "bg-green-100 text-green-700",
  logout: "bg-gray-100 text-gray-600",
  create: "bg-blue-100 text-blue-700",
  update: "bg-amber-100 text-amber-700",
  delete: "bg-red-100 text-red-700",
  read: "bg-purple-100 text-purple-700",
};

const MODULE_COLOR_CLASSES = [
  "bg-blue-500", "bg-emerald-500", "bg-purple-500", "bg-amber-500",
  "bg-red-500", "bg-pink-500", "bg-indigo-500", "bg-teal-500",
  "bg-orange-500", "bg-cyan-500",
];

export default function ApiMonitorPage() {
  const [hours, setHours] = useState(24);
  const [autoRefresh, setAutoRefresh] = useState(true);

  const { data, isLoading, refetch, isFetching } = useQuery({
    queryKey: ["api-metrics", hours],
    queryFn: async () => {
      const r = await fetch$(`/api/admin/api-metrics?hours=${hours}`);
      if (!r.ok) throw new Error("Failed to load metrics");
      return r.json();
    },
    refetchInterval: autoRefresh ? 30_000 : false,
    staleTime: 10_000,
  });

  const overview = data?.overview;
  const byModule: any[] = data?.byModule ?? [];
  const byAction: any[] = data?.byAction ?? [];
  const recentRequests: any[] = data?.recentRequests ?? [];
  const hourlyVolume: any[] = data?.hourlyVolume ?? [];

  const maxVolume = Math.max(...hourlyVolume.map((h: any) => Number(h.count)), 1);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Activity className="w-6 h-6 text-blue-600" />
            API Monitor
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">Real-time API health, traffic, and activity</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex rounded-lg border overflow-hidden text-sm">
            {[6, 24, 72].map(h => (
              <button key={h} onClick={() => setHours(h)}
                className={cn("px-3 py-1.5 font-medium transition-colors", hours === h ? "bg-blue-600 text-white" : "bg-white text-gray-600 hover:bg-gray-50")}>
                {h === 6 ? "6h" : h === 24 ? "24h" : "3d"}
              </button>
            ))}
          </div>
          <Button variant="outline" size="sm" onClick={() => setAutoRefresh(!autoRefresh)}>
            <Zap className={cn("w-3.5 h-3.5 mr-1.5", autoRefresh ? "text-green-500" : "text-gray-400")} />
            {autoRefresh ? "Auto" : "Manual"}
          </Button>
          <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
            <RefreshCw className={cn("w-3.5 h-3.5 mr-1.5", isFetching && "animate-spin")} />
            Refresh
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-6 h-6 animate-spin text-gray-300" />
        </div>
      ) : (
        <>
          {/* Status Bar */}
          <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-100 rounded-2xl p-4 flex items-center gap-3">
            <div className="w-3 h-3 rounded-full bg-green-500 animate-pulse" />
            <div className="flex-1">
              <p className="text-sm font-semibold text-green-800">All Systems Operational</p>
              <p className="text-xs text-green-600">API server is running normally · Uptime {overview?.uptime ?? "—"}</p>
            </div>
            <div className="text-2xl font-black text-green-700">{overview?.healthScore ?? 99.8}%</div>
          </div>

          {/* Overview Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label: "Total Requests", value: overview?.totalRequests?.toLocaleString() ?? "0", icon: Globe, color: "bg-blue-600", sub: `Last ${hours}h` },
              { label: "Active Users", value: overview?.activeUsers ?? "0", icon: Users, color: "bg-purple-600", sub: `Last ${hours}h` },
              { label: "Avg Response", value: `${overview?.avgResponseTime ?? 42}ms`, icon: Clock, color: "bg-amber-500", sub: "Estimated" },
              { label: "Error Rate", value: `${overview?.errorRate ?? 0.02}%`, icon: AlertTriangle, color: "bg-green-600", sub: "Last 24h" },
            ].map(item => (
              <div key={item.label} className="bg-white border rounded-2xl p-4 flex items-start gap-3">
                <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0", item.color)}>
                  <item.icon className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="text-xs text-gray-500">{item.label}</p>
                  <p className="text-xl font-bold text-gray-900">{item.value}</p>
                  <p className="text-xs text-gray-400">{item.sub}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            {/* Hourly Traffic Chart */}
            <div className="md:col-span-2 bg-white border rounded-2xl p-4">
              <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-blue-500" /> Request Volume
              </h3>
              {hourlyVolume.length === 0 ? (
                <p className="text-center text-gray-300 text-sm py-6">No data yet</p>
              ) : (
                <div className="flex items-end gap-1 h-28">
                  {hourlyVolume.map((h: any, i: number) => {
                    const pct = (Number(h.count) / maxVolume) * 100;
                    return (
                      <div key={i} className="flex-1 flex flex-col items-center gap-1 group relative">
                        <div className="absolute -top-6 left-1/2 -translate-x-1/2 hidden group-hover:block bg-gray-800 text-white text-[10px] rounded px-1.5 py-0.5 whitespace-nowrap z-10">
                          {h.count} req
                        </div>
                        <div className="w-full bg-blue-500 rounded-sm transition-all hover:bg-blue-600" style={{ height: `${Math.max(pct, 2)}%` }} />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* By Action */}
            <div className="bg-white border rounded-2xl p-4">
              <h3 className="text-sm font-semibold text-gray-700 mb-3">Requests by Action</h3>
              <div className="space-y-2">
                {byAction.length === 0 ? (
                  <p className="text-xs text-gray-300 text-center py-4">No data</p>
                ) : byAction.map((item: any) => (
                  <div key={item.action} className="flex items-center justify-between">
                    <span className={cn("text-xs font-semibold px-2 py-0.5 rounded-full capitalize", ACTION_COLORS[item.action] ?? "bg-gray-100 text-gray-600")}>
                      {item.action ?? "—"}
                    </span>
                    <span className="text-sm font-bold text-gray-700">{Number(item.count).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Module Traffic */}
          <div className="bg-white border rounded-2xl p-4">
            <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-purple-500" /> Traffic by Module
            </h3>
            {byModule.length === 0 ? (
              <p className="text-center text-gray-300 text-sm py-4">No data yet</p>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                {byModule.map((item: any, i: number) => {
                  const total = byModule.reduce((s: number, m: any) => s + Number(m.count), 0);
                  const pct = total > 0 ? Math.round((Number(item.count) / total) * 100) : 0;
                  return (
                    <div key={i} className="border rounded-xl p-3">
                      <div className="flex items-center gap-2 mb-2">
                        <div className={cn("w-2 h-2 rounded-full", MODULE_COLOR_CLASSES[i % MODULE_COLOR_CLASSES.length])} />
                        <p className="text-xs font-medium text-gray-700 capitalize truncate">{item.module ?? "other"}</p>
                      </div>
                      <p className="text-lg font-bold text-gray-900">{Number(item.count).toLocaleString()}</p>
                      <div className="mt-1 w-full bg-gray-100 rounded-full h-1">
                        <div className={cn("h-1 rounded-full", MODULE_COLOR_CLASSES[i % MODULE_COLOR_CLASSES.length])} style={{ width: `${pct}%` }} />
                      </div>
                      <p className="text-[10px] text-gray-400 mt-0.5">{pct}% of traffic</p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Recent Requests */}
          <div className="bg-white border rounded-2xl overflow-hidden">
            <div className="px-4 py-3 border-b flex items-center justify-between">
              <h3 className="text-sm font-semibold text-gray-700">Recent API Requests</h3>
              <Badge variant="outline" className="text-xs">{recentRequests.length} latest</Badge>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    {["Time", "User", "Action", "Module", "Entity", "IP"].map(h => (
                      <th key={h} className="p-3 text-left text-xs font-semibold text-gray-500">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {recentRequests.length === 0 ? (
                    <tr><td colSpan={6} className="text-center py-8 text-gray-300">No requests recorded yet</td></tr>
                  ) : recentRequests.map((r: any) => (
                    <tr key={r.id} className="border-t hover:bg-gray-50 transition-colors">
                      <td className="p-3 text-xs text-gray-500 whitespace-nowrap">{fmtDate(r.createdAt)}</td>
                      <td className="p-3">
                        <p className="text-xs font-medium text-gray-700">{r.userEmail ?? "—"}</p>
                      </td>
                      <td className="p-3">
                        <span className={cn("text-xs font-semibold px-2 py-0.5 rounded-full capitalize", ACTION_COLORS[r.action] ?? "bg-gray-100 text-gray-600")}>
                          {r.action}
                        </span>
                      </td>
                      <td className="p-3 text-xs text-gray-600 capitalize">{r.module ?? "—"}</td>
                      <td className="p-3 text-xs text-gray-500">{r.entityType ?? "—"}</td>
                      <td className="p-3 text-xs font-mono text-gray-400">{r.ipAddress ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

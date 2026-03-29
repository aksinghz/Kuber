import { useState } from "react";
import { useApp } from "@/context/AppContext";
import { useQuery } from "@tanstack/react-query";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Brain, Zap, AlertTriangle, CheckCircle, RefreshCw, Loader2, TrendingUp, Users } from "lucide-react";

async function apiFetch(path: string, options?: RequestInit) {
  const res = await fetch(`/api${path}`, { credentials: "include", headers: { "Content-Type": "application/json" }, ...options });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export default function AIProductivityPage() {
  const { activeCompanyId } = useApp();
  const [enabled, setEnabled] = useState(false);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["ai-productivity", activeCompanyId],
    queryFn: () => apiFetch(`/companies/${activeCompanyId}/ai/productivity/insights`),
    enabled: !!activeCompanyId && enabled,
    staleTime: 5 * 60 * 1000,
  });

  const insights = data?.insights || {};
  const summary = data?.summary || {};

  const efficiency = insights.efficiencyScore || 0;
  const efficiencyColor = efficiency >= 70 ? "text-green-600" : efficiency >= 50 ? "text-yellow-600" : "text-red-600";

  return (
    <div className="space-y-6">
      <PageHeader title="AI Productivity Engine" description="Task vs output tracking, employee efficiency scoring, workload distribution, and burnout detection." />

      {!enabled ? (
        <div className="bg-card rounded-2xl p-12 border border-border/50 shadow-sm text-center">
          <div className="w-16 h-16 rounded-2xl bg-orange-100 flex items-center justify-center mx-auto mb-4">
            <Zap className="w-8 h-8 text-orange-600" />
          </div>
          <h3 className="text-lg font-semibold mb-2">AI Productivity Analytics</h3>
          <p className="text-muted-foreground mb-6 max-w-sm mx-auto">Track task vs output ratios, score employee efficiency, distribute workloads intelligently, and detect burnout risks.</p>
          <Button onClick={() => setEnabled(true)} className="rounded-xl shadow-lg shadow-primary/20">
            <Zap className="w-4 h-4 mr-2" />Generate Productivity Report
          </Button>
        </div>
      ) : isLoading ? (
        <div className="bg-card rounded-2xl p-12 border border-border/50 text-center">
          <Loader2 className="w-10 h-10 mx-auto mb-3 text-primary animate-spin" />
          <p className="text-muted-foreground">AI is analyzing productivity data...</p>
        </div>
      ) : error ? (
        <div className="bg-red-50 rounded-2xl p-6 border border-red-200 text-center">
          <AlertTriangle className="w-8 h-8 mx-auto mb-2 text-red-500" />
          <p className="text-red-700 text-sm">Failed to generate insights. Please check your AI integration.</p>
          <Button variant="outline" size="sm" className="mt-4" onClick={() => refetch()}>Retry</Button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button variant="outline" size="sm" onClick={() => refetch()} className="rounded-xl"><RefreshCw className="w-4 h-4 mr-2" />Refresh</Button>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: "Total Tasks", value: summary.total || 0, color: "text-blue-600", bg: "bg-blue-50" },
              { label: "Completed", value: summary.completed || 0, color: "text-green-600", bg: "bg-green-50" },
              { label: "Pending", value: summary.pending || 0, color: "text-yellow-600", bg: "bg-yellow-50" },
              { label: "Overdue", value: summary.overdue || 0, color: "text-red-600", bg: "bg-red-50" },
            ].map(s => (
              <div key={s.label} className={`rounded-2xl p-4 border border-border/50 ${s.bg}`}>
                <p className="text-xs text-muted-foreground">{s.label}</p>
                <p className={`text-2xl font-bold mt-1 ${s.color}`}>{s.value}</p>
              </div>
            ))}
          </div>

          {insights.efficiencyScore !== undefined && (
            <div className="bg-card rounded-2xl p-5 border border-border/50 shadow-sm">
              <h4 className="font-semibold flex items-center gap-2 mb-4"><TrendingUp className="w-4 h-4 text-purple-500" />Employee Efficiency Score</h4>
              <div className="flex items-center gap-4">
                <div className={`text-5xl font-bold ${efficiencyColor}`}>{efficiency}</div>
                <div className="flex-1">
                  <div className="h-3 bg-muted rounded-full overflow-hidden">
                    <div className="h-full rounded-full bg-gradient-to-r from-red-500 via-yellow-500 to-green-500 transition-all duration-700" style={{ width: `${efficiency}%` }} />
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">Overall team efficiency out of 100</p>
                </div>
              </div>
            </div>
          )}

          {insights.productivityTrends && (
            <div className="bg-card rounded-2xl p-5 border border-border/50 shadow-sm">
              <h4 className="font-semibold flex items-center gap-2 mb-3"><TrendingUp className="w-4 h-4 text-blue-500" />Productivity Trends</h4>
              <p className="text-sm text-muted-foreground">{insights.productivityTrends}</p>
            </div>
          )}

          {insights.burnoutAlerts?.length > 0 && (
            <div className="bg-red-50 rounded-2xl p-5 border border-red-200 shadow-sm">
              <h4 className="font-semibold flex items-center gap-2 mb-3 text-red-800"><AlertTriangle className="w-4 h-4" />Burnout Detection Alerts</h4>
              <ul className="space-y-2">
                {insights.burnoutAlerts.map((a: string, i: number) => (
                  <li key={i} className="text-sm text-red-700 flex items-start gap-2"><AlertTriangle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />{a}</li>
                ))}
              </ul>
            </div>
          )}

          {insights.distributionSuggestions?.length > 0 && (
            <div className="bg-blue-50 rounded-2xl p-5 border border-blue-200 shadow-sm">
              <h4 className="font-semibold flex items-center gap-2 mb-3 text-blue-800"><Users className="w-4 h-4" />Smart Workload Distribution</h4>
              <ul className="space-y-2">
                {insights.distributionSuggestions.map((s: string, i: number) => (
                  <li key={i} className="text-sm text-blue-700 flex items-start gap-2"><CheckCircle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />{s}</li>
                ))}
              </ul>
            </div>
          )}

          {insights.topPerformers?.length > 0 && (
            <div className="bg-green-50 rounded-2xl p-5 border border-green-200 shadow-sm">
              <h4 className="font-semibold flex items-center gap-2 mb-3 text-green-800"><Zap className="w-4 h-4" />Top Performers</h4>
              <ul className="space-y-2">
                {insights.topPerformers.map((p: string, i: number) => (
                  <li key={i} className="text-sm text-green-700 flex items-start gap-2"><Zap className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />{p}</li>
                ))}
              </ul>
            </div>
          )}

          {insights.improvementAreas?.length > 0 && (
            <div className="bg-yellow-50 rounded-2xl p-5 border border-yellow-200 shadow-sm">
              <h4 className="font-semibold flex items-center gap-2 mb-3 text-yellow-800"><Brain className="w-4 h-4" />Areas for Improvement</h4>
              <ul className="space-y-2">
                {insights.improvementAreas.map((a: string, i: number) => (
                  <li key={i} className="text-sm text-yellow-700 flex items-start gap-2"><AlertTriangle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />{a}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

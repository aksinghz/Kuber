import { useState } from "react";
import { useApp } from "@/context/AppContext";
import { useQuery } from "@tanstack/react-query";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Brain, TrendingDown, AlertTriangle, Clock, RefreshCw, Loader2, CheckCircle } from "lucide-react";

async function apiFetch(path: string, options?: RequestInit) {
  const res = await fetch(`/api${path}`, { credentials: "include", headers: { "Content-Type": "application/json" }, ...options });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export default function AIAttendancePage() {
  const { activeCompanyId } = useApp();
  const [enabled, setEnabled] = useState(false);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["ai-attendance", activeCompanyId],
    queryFn: () => apiFetch(`/companies/${activeCompanyId}/ai/attendance/insights`),
    enabled: !!activeCompanyId && enabled,
    staleTime: 5 * 60 * 1000,
  });

  const insights = data?.insights || {};
  const summary = data?.summary || {};

  return (
    <div className="space-y-6">
      <PageHeader title="AI Attendance Intelligence" description="Machine learning insights for attendance patterns, absenteeism, and workforce analytics." />

      {!enabled ? (
        <div className="bg-card rounded-2xl p-12 border border-border/50 shadow-sm text-center">
          <div className="w-16 h-16 rounded-2xl bg-purple-100 flex items-center justify-center mx-auto mb-4">
            <Brain className="w-8 h-8 text-purple-600" />
          </div>
          <h3 className="text-lg font-semibold mb-2">AI Attendance Analytics</h3>
          <p className="text-muted-foreground mb-6 max-w-sm mx-auto">Analyze attendance patterns, predict absenteeism, detect late-coming trends, and get work pattern insights powered by AI.</p>
          <Button onClick={() => setEnabled(true)} className="rounded-xl shadow-lg shadow-primary/20">
            <Brain className="w-4 h-4 mr-2" />Generate Insights
          </Button>
        </div>
      ) : isLoading ? (
        <div className="bg-card rounded-2xl p-12 border border-border/50 text-center">
          <Loader2 className="w-10 h-10 mx-auto mb-3 text-primary animate-spin" />
          <p className="text-muted-foreground">AI is analyzing attendance data...</p>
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
              { label: "Total Records", value: summary.totalRecords || 0, color: "text-blue-600", bg: "bg-blue-50" },
              { label: "Late Today", value: summary.lateCount || 0, color: "text-yellow-600", bg: "bg-yellow-50" },
              { label: "Absent", value: summary.absentCount || 0, color: "text-red-600", bg: "bg-red-50" },
              { label: "Present", value: summary.presentCount || 0, color: "text-green-600", bg: "bg-green-50" },
            ].map(s => (
              <div key={s.label} className={`rounded-2xl p-4 border border-border/50 ${s.bg}`}>
                <p className="text-xs text-muted-foreground">{s.label}</p>
                <p className={`text-2xl font-bold mt-1 ${s.color}`}>{s.value}</p>
              </div>
            ))}
          </div>

          {insights.latePatterns && (
            <div className="bg-card rounded-2xl p-5 border border-border/50 shadow-sm">
              <h4 className="font-semibold flex items-center gap-2 mb-3"><Clock className="w-4 h-4 text-yellow-500" />Late-Coming Patterns</h4>
              <p className="text-sm text-muted-foreground">{insights.latePatterns}</p>
            </div>
          )}

          {insights.absenteeismRisk && (
            <div className="bg-card rounded-2xl p-5 border border-border/50 shadow-sm">
              <h4 className="font-semibold flex items-center gap-2 mb-3"><TrendingDown className="w-4 h-4 text-red-500" />Absenteeism Risk</h4>
              <p className="text-sm text-muted-foreground">{insights.absenteeismRisk}</p>
            </div>
          )}

          {insights.workPatternSummary && (
            <div className="bg-card rounded-2xl p-5 border border-border/50 shadow-sm">
              <h4 className="font-semibold flex items-center gap-2 mb-3"><Brain className="w-4 h-4 text-purple-500" />Work Pattern Analysis</h4>
              <p className="text-sm text-muted-foreground">{insights.workPatternSummary}</p>
            </div>
          )}

          {insights.alerts?.length > 0 && (
            <div className="bg-yellow-50 rounded-2xl p-5 border border-yellow-200 shadow-sm">
              <h4 className="font-semibold flex items-center gap-2 mb-3 text-yellow-800"><AlertTriangle className="w-4 h-4" />Alerts</h4>
              <ul className="space-y-2">
                {insights.alerts.map((a: string, i: number) => (
                  <li key={i} className="text-sm text-yellow-700 flex items-start gap-2">
                    <AlertTriangle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />{a}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {insights.recommendations?.length > 0 && (
            <div className="bg-green-50 rounded-2xl p-5 border border-green-200 shadow-sm">
              <h4 className="font-semibold flex items-center gap-2 mb-3 text-green-800"><CheckCircle className="w-4 h-4" />Recommendations</h4>
              <ul className="space-y-2">
                {insights.recommendations.map((r: string, i: number) => (
                  <li key={i} className="text-sm text-green-700 flex items-start gap-2">
                    <CheckCircle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />{r}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

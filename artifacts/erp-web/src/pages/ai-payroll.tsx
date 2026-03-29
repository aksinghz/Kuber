import { useState } from "react";
import { useApp } from "@/context/AppContext";
import { useQuery } from "@tanstack/react-query";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Brain, DollarSign, AlertTriangle, CheckCircle, RefreshCw, Loader2, TrendingUp } from "lucide-react";

async function apiFetch(path: string, options?: RequestInit) {
  const res = await fetch(`/api${path}`, { credentials: "include", headers: { "Content-Type": "application/json" }, ...options });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

const formatCurrency = (v: any) => `₹${parseFloat(v || 0).toLocaleString("en-IN")}`;

export default function AIPayrollPage() {
  const { activeCompanyId } = useApp();
  const [enabled, setEnabled] = useState(false);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["ai-payroll", activeCompanyId],
    queryFn: () => apiFetch(`/companies/${activeCompanyId}/ai/payroll/insights`),
    enabled: !!activeCompanyId && enabled,
    staleTime: 5 * 60 * 1000,
  });

  const insights = data?.insights || {};
  const summary = data?.summary || {};

  return (
    <div className="space-y-6">
      <PageHeader title="AI Payroll Intelligence" description="Auto salary calculation, tax prediction, benchmarking, and error detection." />

      {!enabled ? (
        <div className="bg-card rounded-2xl p-12 border border-border/50 shadow-sm text-center">
          <div className="w-16 h-16 rounded-2xl bg-green-100 flex items-center justify-center mx-auto mb-4">
            <Brain className="w-8 h-8 text-green-600" />
          </div>
          <h3 className="text-lg font-semibold mb-2">AI Payroll Analytics</h3>
          <p className="text-muted-foreground mb-6 max-w-sm mx-auto">Auto salary calculation synced with attendance/leave, tax predictions, salary benchmarking, and payroll error detection.</p>
          <Button onClick={() => setEnabled(true)} className="rounded-xl shadow-lg shadow-primary/20">
            <Brain className="w-4 h-4 mr-2" />Analyze Payroll Data
          </Button>
        </div>
      ) : isLoading ? (
        <div className="bg-card rounded-2xl p-12 border border-border/50 text-center">
          <Loader2 className="w-10 h-10 mx-auto mb-3 text-primary animate-spin" />
          <p className="text-muted-foreground">AI is analyzing payroll data...</p>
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
              { label: "Payroll Records", value: summary.totalRecords || 0, color: "text-blue-600", bg: "bg-blue-50" },
              { label: "Total Gross", value: formatCurrency(summary.totalGross), color: "text-green-600", bg: "bg-green-50" },
              { label: "Total Net", value: formatCurrency(summary.totalNet), color: "text-purple-600", bg: "bg-purple-50" },
              { label: "Avg Net", value: formatCurrency(summary.avgNet), color: "text-orange-600", bg: "bg-orange-50" },
            ].map(s => (
              <div key={s.label} className={`rounded-2xl p-4 border border-border/50 ${s.bg}`}>
                <p className="text-xs text-muted-foreground">{s.label}</p>
                <p className={`text-xl font-bold mt-1 ${s.color}`}>{s.value}</p>
              </div>
            ))}
          </div>

          {insights.taxPrediction && (
            <div className="bg-card rounded-2xl p-5 border border-border/50 shadow-sm">
              <h4 className="font-semibold flex items-center gap-2 mb-3"><TrendingUp className="w-4 h-4 text-green-500" />Tax Prediction Estimates</h4>
              <p className="text-sm text-muted-foreground">{insights.taxPrediction}</p>
            </div>
          )}

          {insights.benchmarkInsights && (
            <div className="bg-card rounded-2xl p-5 border border-border/50 shadow-sm">
              <h4 className="font-semibold flex items-center gap-2 mb-3"><DollarSign className="w-4 h-4 text-blue-500" />Salary Benchmarking</h4>
              <p className="text-sm text-muted-foreground">{insights.benchmarkInsights}</p>
            </div>
          )}

          {insights.errorFlags?.length > 0 && (
            <div className="bg-red-50 rounded-2xl p-5 border border-red-200 shadow-sm">
              <h4 className="font-semibold flex items-center gap-2 mb-3 text-red-800"><AlertTriangle className="w-4 h-4" />Error Flags Detected</h4>
              <ul className="space-y-2">
                {insights.errorFlags.map((f: string, i: number) => (
                  <li key={i} className="text-sm text-red-700 flex items-start gap-2"><AlertTriangle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />{f}</li>
                ))}
              </ul>
            </div>
          )}

          {insights.complianceAlerts?.length > 0 && (
            <div className="bg-yellow-50 rounded-2xl p-5 border border-yellow-200 shadow-sm">
              <h4 className="font-semibold flex items-center gap-2 mb-3 text-yellow-800"><AlertTriangle className="w-4 h-4" />Compliance Alerts</h4>
              <ul className="space-y-2">
                {insights.complianceAlerts.map((a: string, i: number) => (
                  <li key={i} className="text-sm text-yellow-700 flex items-start gap-2"><AlertTriangle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />{a}</li>
                ))}
              </ul>
            </div>
          )}

          {insights.automationSuggestions?.length > 0 && (
            <div className="bg-green-50 rounded-2xl p-5 border border-green-200 shadow-sm">
              <h4 className="font-semibold flex items-center gap-2 mb-3 text-green-800"><CheckCircle className="w-4 h-4" />Automation Suggestions</h4>
              <ul className="space-y-2">
                {insights.automationSuggestions.map((s: string, i: number) => (
                  <li key={i} className="text-sm text-green-700 flex items-start gap-2"><CheckCircle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />{s}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

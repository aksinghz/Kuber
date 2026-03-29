import { useState } from "react";
import { useApp } from "@/context/AppContext";
import { useMutation } from "@tanstack/react-query";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Brain, Upload, Star, CheckCircle, AlertCircle, Users, Loader2 } from "lucide-react";

async function apiFetch(path: string, options?: RequestInit) {
  const res = await fetch(`/api${path}`, { credentials: "include", headers: { "Content-Type": "application/json" }, ...options });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

const ScoreBar = ({ score, label, color }: { score: number; label: string; color: string }) => (
  <div className="space-y-1">
    <div className="flex justify-between text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-semibold" style={{ color }}>{score}%</span>
    </div>
    <div className="h-2 bg-muted rounded-full overflow-hidden">
      <div className="h-full rounded-full transition-all duration-500" style={{ width: `${score}%`, backgroundColor: color }} />
    </div>
  </div>
);

const RECOMMENDATION_CONFIG: Record<string, { label: string; color: string; bg: string; icon: React.ElementType }> = {
  hire: { label: "Recommend Hire", color: "text-green-700", bg: "bg-green-50 border-green-200", icon: CheckCircle },
  maybe: { label: "Consider", color: "text-yellow-700", bg: "bg-yellow-50 border-yellow-200", icon: AlertCircle },
  reject: { label: "Not Suitable", color: "text-red-700", bg: "bg-red-50 border-red-200", icon: AlertCircle },
};

export default function AIRecruitmentPage() {
  const { activeCompanyId } = useApp();
  const { toast } = useToast();
  const [candidateName, setCandidateName] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [resumeText, setResumeText] = useState("");
  const [result, setResult] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);

  const screenMutation = useMutation({
    mutationFn: (data: any) => apiFetch(`/companies/${activeCompanyId}/ai/recruitment/screen`, { method: "POST", body: JSON.stringify(data) }),
    onSuccess: (data) => { setResult(data); setHistory(h => [data, ...h].slice(0, 10)); },
    onError: (e: any) => toast({ title: "Screening failed", description: e.message, variant: "destructive" }),
  });

  const handleScreen = (e: React.FormEvent) => {
    e.preventDefault();
    if (!jobDescription || !resumeText) return;
    screenMutation.mutate({ candidateName, jobDescription, resumeText });
  };

  return (
    <div className="space-y-6">
      <PageHeader title="AI Recruitment" description="AI-powered resume screening, candidate scoring, and hiring predictions." />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-card rounded-2xl p-6 border border-border/50 shadow-sm">
          <div className="flex items-center gap-2 mb-5">
            <div className="w-8 h-8 rounded-lg bg-purple-100 flex items-center justify-center">
              <Brain className="w-4 h-4 text-purple-600" />
            </div>
            <h3 className="font-semibold text-foreground">Resume Screener</h3>
          </div>
          <form onSubmit={handleScreen} className="space-y-4">
            <div className="space-y-2">
              <Label>Candidate Name</Label>
              <Input value={candidateName} onChange={e => setCandidateName(e.target.value)} className="h-11 rounded-xl" placeholder="John Doe" />
            </div>
            <div className="space-y-2">
              <Label>Job Description *</Label>
              <Textarea value={jobDescription} onChange={e => setJobDescription(e.target.value)} required className="rounded-xl" rows={5} placeholder="Paste the full job description here..." />
            </div>
            <div className="space-y-2">
              <Label>Resume Text *</Label>
              <Textarea value={resumeText} onChange={e => setResumeText(e.target.value)} required className="rounded-xl" rows={8} placeholder="Paste the candidate's resume text here..." />
            </div>
            <Button type="submit" className="w-full h-11 rounded-xl" disabled={screenMutation.isPending}>
              {screenMutation.isPending ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Analyzing...</> : <><Brain className="w-4 h-4 mr-2" />Screen Candidate</>}
            </Button>
          </form>
        </div>

        <div className="space-y-4">
          {screenMutation.isPending && (
            <div className="bg-card rounded-2xl p-8 border border-border/50 shadow-sm text-center">
              <Loader2 className="w-10 h-10 mx-auto mb-3 text-primary animate-spin" />
              <p className="text-muted-foreground">AI is analyzing the candidate profile...</p>
            </div>
          )}

          {result && !screenMutation.isPending && (
            <div className="bg-card rounded-2xl p-6 border border-border/50 shadow-sm space-y-5">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-foreground">{result.candidateName || "Candidate"} — Analysis</h3>
                {result.recommendation && (() => {
                  const cfg = RECOMMENDATION_CONFIG[result.recommendation] || RECOMMENDATION_CONFIG.maybe;
                  const Icon = cfg.icon;
                  return (
                    <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-sm font-medium ${cfg.bg} ${cfg.color}`}>
                      <Icon className="w-4 h-4" />{cfg.label}
                    </div>
                  );
                })()}
              </div>

              <div className="space-y-3">
                <ScoreBar score={result.matchScore || 0} label="JD Match Score" color="#7C3AED" />
                <ScoreBar score={result.hiringScore || 0} label="Predictive Hiring Score" color="#2563EB" />
              </div>

              {result.summary && (
                <div className="bg-muted/30 rounded-xl p-4">
                  <p className="text-sm text-foreground">{result.summary}</p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                {result.skills?.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-green-700 mb-2 uppercase tracking-wider">Matched Skills</p>
                    <div className="flex flex-wrap gap-1.5">
                      {result.skills.map((s: string) => <Badge key={s} className="bg-green-100 text-green-800 text-xs">{s}</Badge>)}
                    </div>
                  </div>
                )}
                {result.gaps?.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-red-700 mb-2 uppercase tracking-wider">Skill Gaps</p>
                    <div className="flex flex-wrap gap-1.5">
                      {result.gaps.map((g: string) => <Badge key={g} className="bg-red-100 text-red-800 text-xs">{g}</Badge>)}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {history.length > 0 && (
            <div className="bg-card rounded-2xl p-5 border border-border/50 shadow-sm">
              <h4 className="font-semibold text-sm text-foreground mb-3 flex items-center gap-2"><Users className="w-4 h-4" />Screened Candidates</h4>
              <div className="space-y-2">
                {history.map((h, i) => {
                  const cfg = RECOMMENDATION_CONFIG[h.recommendation] || RECOMMENDATION_CONFIG.maybe;
                  return (
                    <div key={i} className="flex items-center justify-between p-3 rounded-xl bg-muted/30 cursor-pointer hover:bg-muted/50 transition-colors" onClick={() => setResult(h)}>
                      <div>
                        <p className="text-sm font-medium">{h.candidateName || "Candidate"}</p>
                        <p className="text-xs text-muted-foreground">Match: {h.matchScore}% • Hire Score: {h.hiringScore}%</p>
                      </div>
                      <span className={`text-xs font-medium ${cfg.color}`}>{cfg.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {!result && !screenMutation.isPending && (
            <div className="bg-card rounded-2xl p-8 border border-dashed border-border text-center">
              <Brain className="w-12 h-12 mx-auto mb-3 text-primary/30" />
              <p className="text-muted-foreground text-sm">Enter a job description and resume to get AI-powered screening insights.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

import { useState } from "react";
import { useApp } from "@/context/AppContext";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Plus, Trash2, Sun } from "lucide-react";

async function apiFetch(path: string, options?: RequestInit) {
  const res = await fetch(`/api${path}`, { credentials: "include", headers: { "Content-Type": "application/json" }, ...options });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

const TYPE_COLORS: Record<string, string> = {
  national: "bg-blue-100 text-blue-800",
  optional: "bg-purple-100 text-purple-800",
  regional: "bg-green-100 text-green-800",
  company: "bg-orange-100 text-orange-800",
};

export default function HolidayCalendarPage() {
  const { activeCompanyId } = useApp();
  const qc = useQueryClient();
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [year, setYear] = useState(new Date().getFullYear());
  const [form, setForm] = useState({ name: "", date: "", type: "national", description: "" });

  const { data: holidays = [], isLoading } = useQuery({
    queryKey: ["holidays", activeCompanyId, year],
    queryFn: () => apiFetch(`/companies/${activeCompanyId}/holidays?year=${year}`),
    enabled: !!activeCompanyId,
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => apiFetch(`/companies/${activeCompanyId}/holidays`, { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["holidays"] }); setIsOpen(false); setForm({ name: "", date: "", type: "national", description: "" }); toast({ title: "Holiday added" }); },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiFetch(`/companies/${activeCompanyId}/holidays/${id}`, { method: "DELETE" }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["holidays"] }); toast({ title: "Holiday removed" }); },
  });

  const months = Array.from({ length: 12 }, (_, i) => new Date(year, i, 1).toLocaleString("default", { month: "long" }));
  const byMonth = months.map((month, idx) => ({
    month,
    holidays: holidays.filter((h: any) => new Date(h.date).getMonth() === idx),
  }));

  return (
    <div className="space-y-6">
      <PageHeader title="Holiday Calendar" description="Manage company-wide and regional holidays for the year."
        action={<Button onClick={() => setIsOpen(true)} className="rounded-xl shadow-lg shadow-primary/20"><Plus className="w-4 h-4 mr-2" />Add Holiday</Button>} />

      <div className="flex items-center gap-3">
        <Button variant="outline" size="sm" onClick={() => setYear(y => y - 1)}>← {year - 1}</Button>
        <span className="font-bold text-lg px-3">{year}</span>
        <Button variant="outline" size="sm" onClick={() => setYear(y => y + 1)}>{year + 1} →</Button>
        <Badge variant="secondary" className="ml-2">{holidays.length} holidays</Badge>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {byMonth.map(({ month, holidays: mHolidays }) => (
          <div key={month} className="bg-card rounded-2xl p-4 border border-border/50 shadow-sm">
            <h4 className="font-semibold text-sm text-foreground mb-3 pb-2 border-b border-border">{month}</h4>
            {mHolidays.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-3 opacity-50">No holidays</p>
            ) : (
              <div className="space-y-2">
                {mHolidays.map((h: any) => (
                  <div key={h.id} className="flex items-center justify-between group">
                    <div>
                      <p className="text-xs font-medium text-foreground">{h.name}</p>
                      <p className="text-xs text-muted-foreground">{new Date(h.date).toLocaleDateString("en-IN", { day: "numeric", weekday: "short" })}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${TYPE_COLORS[h.type] || "bg-gray-100 text-gray-600"}`}>{h.type}</span>
                      <Button variant="ghost" size="icon" className="h-6 w-6 opacity-0 group-hover:opacity-100 text-destructive" onClick={() => confirm("Remove?") && deleteMutation.mutate(h.id)}><Trash2 className="w-3 h-3" /></Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="sm:max-w-[420px] rounded-2xl">
          <DialogHeader><DialogTitle>Add Holiday</DialogTitle></DialogHeader>
          <form onSubmit={e => { e.preventDefault(); createMutation.mutate({ ...form, year }); }} className="space-y-4 mt-2">
            <div className="space-y-2">
              <Label>Holiday Name *</Label>
              <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required className="h-11 rounded-xl" placeholder="e.g. Republic Day" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Date *</Label>
                <Input type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} required className="h-11 rounded-xl" />
              </div>
              <div className="space-y-2">
                <Label>Type</Label>
                <Select value={form.type} onValueChange={v => setForm(f => ({ ...f, type: v }))}>
                  <SelectTrigger className="h-11 rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="national">National</SelectItem>
                    <SelectItem value="regional">Regional</SelectItem>
                    <SelectItem value="optional">Optional</SelectItem>
                    <SelectItem value="company">Company</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Input value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} className="h-11 rounded-xl" />
            </div>
            <div className="flex justify-end gap-3 pt-4 border-t border-border">
              <Button type="button" variant="ghost" onClick={() => setIsOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={createMutation.isPending}>Add Holiday</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

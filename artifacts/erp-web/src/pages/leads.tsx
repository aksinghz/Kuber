import { useState, useMemo } from "react";
import { useApp } from "@/context/AppContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  useGetLeads, useCreateLead, useUpdateLead, useDeleteLead,
  useGetLeadActivities, useAddLeadActivity,
  useGetLeadQuotations, useCreateQuotation,
  useConvertLead,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  Target, Plus, Search, Phone, Mail, Building2, User, Calendar,
  TrendingUp, Trophy, XCircle, Clock, ChevronRight, Star,
  MessageSquare, PhoneCall, Users, FileText, LayoutGrid, List,
  IndianRupee, Tag, AlertTriangle, CheckCircle2, Circle,
  ArrowRight, Pencil, Trash2, Loader2, RefreshCw,
} from "lucide-react";
import { Textarea } from "@/components/ui/textarea";

const PIPELINE_STAGES = [
  { key: "new",               label: "New Lead",         color: "bg-gray-100 text-gray-700",    dot: "bg-gray-400",     border: "border-gray-200" },
  { key: "contacted",         label: "Contacted",        color: "bg-blue-100 text-blue-700",    dot: "bg-blue-400",     border: "border-blue-200" },
  { key: "followup_scheduled",label: "Follow-up",        color: "bg-indigo-100 text-indigo-700",dot: "bg-indigo-400",   border: "border-indigo-200" },
  { key: "qualified",         label: "Qualified",        color: "bg-violet-100 text-violet-700",dot: "bg-violet-400",   border: "border-violet-200" },
  { key: "quotation_sent",    label: "Quotation Sent",   color: "bg-orange-100 text-orange-700",dot: "bg-orange-400",   border: "border-orange-200" },
  { key: "negotiation",       label: "Negotiation",      color: "bg-yellow-100 text-yellow-700",dot: "bg-yellow-400",   border: "border-yellow-200" },
  { key: "won",               label: "Won ✓",            color: "bg-green-100 text-green-700",  dot: "bg-green-500",    border: "border-green-200" },
  { key: "lost",              label: "Lost",             color: "bg-red-100 text-red-700",      dot: "bg-red-400",      border: "border-red-200" },
] as const;

const SOURCES = ["website","referral","cold_call","email_campaign","social_media","trade_show","advertisement","walk_in","other"];
const PRIORITIES = ["low","medium","high"];

const PRIORITY_COLORS: Record<string, string> = {
  low: "text-gray-500",
  medium: "text-amber-500",
  high: "text-red-500",
};

const ACTIVITY_TYPES = [
  { key: "call",    label: "Phone Call",  icon: PhoneCall },
  { key: "meeting", label: "Meeting",     icon: Users },
  { key: "email",   label: "Email",       icon: Mail },
  { key: "whatsapp",label: "WhatsApp",    icon: MessageSquare },
  { key: "note",    label: "Note",        icon: FileText },
];

function statusStage(key: string) {
  return PIPELINE_STAGES.find(s => s.key === key) ?? PIPELINE_STAGES[0];
}

function PriorityIcon({ priority }: { priority: string }) {
  if (priority === "high") return <AlertTriangle className="w-3 h-3 text-red-500" />;
  if (priority === "medium") return <Star className="w-3 h-3 text-amber-500" />;
  return <Circle className="w-3 h-3 text-gray-400" />;
}

function formatINR(v: number) {
  return `₹${Number(v).toLocaleString("en-IN")}`;
}

function fmtDate(d: string | null | undefined) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

type LeadFormState = {
  title: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  contactCompany: string;
  source: string;
  status: string;
  priority: string;
  value: string;
  notes: string;
  nextFollowupDate: string;
  assignedToName: string;
  tags: string;
};

const DEFAULT_LEAD_FORM: LeadFormState = {
  title: "", contactName: "", contactEmail: "", contactPhone: "",
  contactCompany: "", source: "other", status: "new", priority: "medium",
  value: "", notes: "", nextFollowupDate: "", assignedToName: "", tags: "",
};

type QuotationItemForm = {
  productName: string;
  quantity: string;
  rate: string;
  discount: string;
  gstRate: string;
  unit: string;
};

export default function LeadsPage() {
  const { user, activeCompanyId } = useApp();
  const { toast } = useToast();
  const qc = useQueryClient();
  const companyId = activeCompanyId!;

  const [view, setView] = useState<"pipeline" | "list">("pipeline");
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("all");

  // Selected lead for detail panel
  const [selectedLead, setSelectedLead] = useState<any>(null);
  const [detailTab, setDetailTab] = useState<"info" | "activities" | "quotations" | "qualify">("info");

  // Dialogs
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [editingLead, setEditingLead] = useState<any>(null);
  const [leadForm, setLeadForm] = useState<LeadFormState>(DEFAULT_LEAD_FORM);
  const [savingLead, setSavingLead] = useState(false);

  // Activity
  const [showActivityDialog, setShowActivityDialog] = useState(false);
  const [activityForm, setActivityForm] = useState({ type: "call", title: "", description: "", nextFollowupDate: "" });
  const [savingActivity, setSavingActivity] = useState(false);

  // Quotation
  const [showQuotationDialog, setShowQuotationDialog] = useState(false);
  const [quotationItems, setQuotationItems] = useState<QuotationItemForm[]>([
    { productName: "", quantity: "1", rate: "", discount: "0", gstRate: "18", unit: "pcs" }
  ]);
  const [quotationNotes, setQuotationNotes] = useState("");
  const [quotationValidity, setQuotationValidity] = useState("");
  const [savingQuotation, setSavingQuotation] = useState(false);

  // Convert dialog
  const [showConvertDialog, setShowConvertDialog] = useState(false);
  const [convertForm, setConvertForm] = useState({ gstin: "", address: "", city: "", state: "" });
  const [converting, setConverting] = useState(false);

  // Queries
  const { data: allLeads = [], isLoading, refetch } = useGetLeads(companyId, {});
  const { data: activities = [] } = useGetLeadActivities(
    companyId, selectedLead?.id ?? 0,
    { query: { enabled: !!selectedLead } }
  );
  const { data: quotations = [] } = useGetLeadQuotations(
    companyId, selectedLead?.id ?? 0,
    { query: { enabled: !!selectedLead } }
  );

  const createLead = useCreateLead();
  const updateLead = useUpdateLead();
  const deleteLead = useDeleteLead();
  const addActivity = useAddLeadActivity();
  const createQuotation = useCreateQuotation();
  const convertLead = useConvertLead();

  const leads = useMemo(() => {
    let l = allLeads as any[];
    if (search) l = l.filter(ld =>
      ld.title?.toLowerCase().includes(search.toLowerCase()) ||
      ld.contactName?.toLowerCase().includes(search.toLowerCase()) ||
      ld.contactCompany?.toLowerCase().includes(search.toLowerCase())
    );
    if (filterStatus !== "all") l = l.filter(ld => ld.status === filterStatus);
    return l;
  }, [allLeads, search, filterStatus]);

  const stats = useMemo(() => {
    const total = (allLeads as any[]).length;
    const won = (allLeads as any[]).filter((l: any) => l.status === "won").length;
    const active = (allLeads as any[]).filter((l: any) => !["won", "lost"].includes(l.status)).length;
    const totalValue = (allLeads as any[]).reduce((s: number, l: any) => s + (parseFloat(l.value) || 0), 0);
    return { total, won, active, totalValue, convRate: total ? Math.round((won / total) * 100) : 0 };
  }, [allLeads]);

  function openCreate() {
    setEditingLead(null);
    setLeadForm(DEFAULT_LEAD_FORM);
    setShowCreateDialog(true);
  }

  function openEdit(lead: any) {
    setEditingLead(lead);
    setLeadForm({
      title: lead.title, contactName: lead.contactName,
      contactEmail: lead.contactEmail || "", contactPhone: lead.contactPhone || "",
      contactCompany: lead.contactCompany || "", source: lead.source || "other",
      status: lead.status, priority: lead.priority, value: lead.value?.toString() || "",
      notes: lead.notes || "", nextFollowupDate: lead.nextFollowupDate?.slice(0, 10) || "",
      assignedToName: lead.assignedToName || "",
      tags: Array.isArray(lead.tags) ? lead.tags.join(", ") : "",
    });
    setShowCreateDialog(true);
  }

  async function handleSaveLead() {
    if (!leadForm.title.trim() || !leadForm.contactName.trim()) {
      return toast({ title: "Lead title and contact name are required", variant: "destructive" });
    }
    setSavingLead(true);
    try {
      const payload: any = {
        title: leadForm.title.trim(),
        contactName: leadForm.contactName.trim(),
        contactEmail: leadForm.contactEmail || null,
        contactPhone: leadForm.contactPhone || null,
        contactCompany: leadForm.contactCompany || null,
        source: leadForm.source,
        status: leadForm.status,
        priority: leadForm.priority,
        value: leadForm.value ? parseFloat(leadForm.value) : 0,
        notes: leadForm.notes || null,
        nextFollowupDate: leadForm.nextFollowupDate || null,
        assignedToName: leadForm.assignedToName || null,
        tags: leadForm.tags ? leadForm.tags.split(",").map(t => t.trim()).filter(Boolean) : [],
        createdById: user?.id,
        createdByName: user?.name,
      };

      if (editingLead) {
        await updateLead.mutateAsync({ companyId, leadId: editingLead.id, data: payload });
        toast({ title: "Lead updated" });
        if (selectedLead?.id === editingLead.id) {
          setSelectedLead({ ...selectedLead, ...payload });
        }
      } else {
        const newLead = await createLead.mutateAsync({ companyId, data: payload });
        toast({ title: "Lead created" });
        setSelectedLead(newLead);
      }
      qc.invalidateQueries({ queryKey: [`/companies/${companyId}/leads`] });
      setShowCreateDialog(false);
    } catch (e: any) {
      toast({ title: e?.response?.data?.error ?? "Failed to save lead", variant: "destructive" });
    } finally { setSavingLead(false); }
  }

  async function handleStatusChange(lead: any, status: string) {
    try {
      const updated = await updateLead.mutateAsync({ companyId, leadId: lead.id, data: { status } });
      qc.invalidateQueries({ queryKey: [`/companies/${companyId}/leads`] });
      if (selectedLead?.id === lead.id) setSelectedLead(updated);
      toast({ title: `Lead moved to "${statusStage(status).label}"` });
    } catch {
      toast({ title: "Failed to update status", variant: "destructive" });
    }
  }

  async function handleDeleteLead(lead: any) {
    if (!confirm(`Delete lead "${lead.title}"?`)) return;
    try {
      await deleteLead.mutateAsync({ companyId, leadId: lead.id });
      qc.invalidateQueries({ queryKey: [`/companies/${companyId}/leads`] });
      if (selectedLead?.id === lead.id) setSelectedLead(null);
      toast({ title: "Lead deleted" });
    } catch {
      toast({ title: "Failed to delete lead", variant: "destructive" });
    }
  }

  async function handleSaveActivity() {
    if (!activityForm.title.trim()) return toast({ title: "Activity title required", variant: "destructive" });
    setSavingActivity(true);
    try {
      await addActivity.mutateAsync({
        companyId, leadId: selectedLead.id,
        data: {
          type: activityForm.type,
          title: activityForm.title.trim(),
          description: activityForm.description || null,
          nextFollowupDate: activityForm.nextFollowupDate || null,
          performedById: user?.id,
          performedByName: user?.name,
        }
      });
      qc.invalidateQueries({ queryKey: [`/companies/${companyId}/leads/${selectedLead.id}/activities`] });
      qc.invalidateQueries({ queryKey: [`/companies/${companyId}/leads`] });
      setActivityForm({ type: "call", title: "", description: "", nextFollowupDate: "" });
      setShowActivityDialog(false);
      toast({ title: "Activity logged" });
    } catch {
      toast({ title: "Failed to log activity", variant: "destructive" });
    } finally { setSavingActivity(false); }
  }

  function calcQuotationTotals() {
    let sub = 0, tax = 0, disc = 0;
    quotationItems.forEach(item => {
      const qty = parseFloat(item.quantity) || 0;
      const rate = parseFloat(item.rate) || 0;
      const d = parseFloat(item.discount) || 0;
      const gst = parseFloat(item.gstRate) || 18;
      const lineBase = qty * rate;
      const lineDisc = (lineBase * d) / 100;
      const lineAfter = lineBase - lineDisc;
      const lineTax = (lineAfter * gst) / 100;
      sub += lineBase;
      disc += lineDisc;
      tax += lineTax;
    });
    return { sub, disc, tax, total: sub - disc + tax };
  }

  async function handleSaveQuotation() {
    if (!selectedLead) return;
    setSavingQuotation(true);
    try {
      const totals = calcQuotationTotals();
      await createQuotation.mutateAsync({
        companyId, leadId: selectedLead.id,
        data: {
          contactName: selectedLead.contactName,
          contactEmail: selectedLead.contactEmail || null,
          contactPhone: selectedLead.contactPhone || null,
          contactCompany: selectedLead.contactCompany || null,
          notes: quotationNotes || null,
          validityDate: quotationValidity || null,
          items: quotationItems.map(i => ({
            productName: i.productName || "Item",
            quantity: parseFloat(i.quantity) || 1,
            rate: parseFloat(i.rate) || 0,
            discount: parseFloat(i.discount) || 0,
            gstRate: parseFloat(i.gstRate) || 18,
            unit: i.unit,
          })),
        }
      });
      qc.invalidateQueries({ queryKey: [`/companies/${companyId}/leads/${selectedLead.id}/quotations`] });
      qc.invalidateQueries({ queryKey: [`/companies/${companyId}/leads`] });
      setShowQuotationDialog(false);
      setQuotationItems([{ productName: "", quantity: "1", rate: "", discount: "0", gstRate: "18", unit: "pcs" }]);
      toast({ title: "Quotation created & lead moved to Quotation Sent" });
    } catch {
      toast({ title: "Failed to create quotation", variant: "destructive" });
    } finally { setSavingQuotation(false); }
  }

  async function handleConvert() {
    if (!selectedLead) return;
    setConverting(true);
    try {
      await convertLead.mutateAsync({ companyId, leadId: selectedLead.id, data: convertForm });
      qc.invalidateQueries({ queryKey: [`/companies/${companyId}/leads`] });
      qc.invalidateQueries({ queryKey: [`/companies/${companyId}/contacts`] });
      setShowConvertDialog(false);
      setSelectedLead(null);
      toast({ title: "Lead converted to customer! Contact created in CRM." });
    } catch {
      toast({ title: "Conversion failed", variant: "destructive" });
    } finally { setConverting(false); }
  }

  async function handleQualToggle(field: string, val: boolean) {
    if (!selectedLead) return;
    try {
      const updated = await updateLead.mutateAsync({ companyId, leadId: selectedLead.id, data: { [field]: val } });
      setSelectedLead(updated);
      qc.invalidateQueries({ queryKey: [`/companies/${companyId}/leads`] });
    } catch {}
  }

  const qualScore = selectedLead
    ? [selectedLead.qualBudget, selectedLead.qualRequirement, selectedLead.qualDecisionMaker, selectedLead.qualTimeline].filter(Boolean).length
    : 0;

  return (
    <div className="flex h-[calc(100vh-56px)] overflow-hidden">
      {/* Main content */}
      <div className={cn("flex flex-col flex-1 overflow-hidden transition-all duration-300", selectedLead ? "mr-0" : "")}>
        {/* Header */}
        <div className="px-6 py-4 border-b bg-white flex-shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-orange-100 flex items-center justify-center">
                <Target className="w-5 h-5 text-orange-600" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">Lead Management</h1>
                <p className="text-xs text-gray-500">{stats.total} leads · {stats.active} active · {stats.convRate}% conversion</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => refetch()} className="h-8 w-8 p-0">
                <RefreshCw className="w-3.5 h-3.5" />
              </Button>
              <Button size="sm" onClick={openCreate} className="flex items-center gap-1.5">
                <Plus className="w-4 h-4" /> Add Lead
              </Button>
            </div>
          </div>

          {/* Stats row */}
          <div className="grid grid-cols-4 gap-3 mt-4">
            <div className="bg-blue-50 border border-blue-100 rounded-xl p-3">
              <p className="text-xs text-blue-600 font-medium">Total Leads</p>
              <p className="text-xl font-bold text-blue-700">{stats.total}</p>
            </div>
            <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-3">
              <p className="text-xs text-indigo-600 font-medium">Active Pipeline</p>
              <p className="text-xl font-bold text-indigo-700">{stats.active}</p>
            </div>
            <div className="bg-green-50 border border-green-100 rounded-xl p-3">
              <p className="text-xs text-green-600 font-medium">Won / Closed</p>
              <p className="text-xl font-bold text-green-700">{stats.won}</p>
            </div>
            <div className="bg-orange-50 border border-orange-100 rounded-xl p-3">
              <p className="text-xs text-orange-600 font-medium">Pipeline Value</p>
              <p className="text-xl font-bold text-orange-700">{formatINR(stats.totalValue)}</p>
            </div>
          </div>

          {/* Filters + view toggle */}
          <div className="flex items-center gap-3 mt-3">
            <div className="relative flex-1 max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
              <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search leads..." className="pl-8 h-8 text-sm" />
            </div>
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-40 h-8 text-sm">
                <SelectValue placeholder="All statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                {PIPELINE_STAGES.map(s => (
                  <SelectItem key={s.key} value={s.key}>{s.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="flex border rounded-lg overflow-hidden">
              <button onClick={() => setView("pipeline")} className={cn("px-3 py-1.5 text-xs font-medium flex items-center gap-1", view === "pipeline" ? "bg-blue-600 text-white" : "bg-white text-gray-600 hover:bg-gray-50")}>
                <LayoutGrid className="w-3 h-3" /> Pipeline
              </button>
              <button onClick={() => setView("list")} className={cn("px-3 py-1.5 text-xs font-medium flex items-center gap-1", view === "list" ? "bg-blue-600 text-white" : "bg-white text-gray-600 hover:bg-gray-50")}>
                <List className="w-3 h-3" /> List
              </button>
            </div>
          </div>
        </div>

        {/* Pipeline / List view */}
        <div className="flex-1 overflow-auto p-4">
          {isLoading ? (
            <div className="flex items-center justify-center h-full"><Loader2 className="w-8 h-8 animate-spin text-gray-300" /></div>
          ) : view === "pipeline" ? (
            <PipelineView leads={leads} onSelect={setSelectedLead} selectedId={selectedLead?.id} onStatusChange={handleStatusChange} />
          ) : (
            <ListView leads={leads} onSelect={setSelectedLead} selectedId={selectedLead?.id} onEdit={openEdit} onDelete={handleDeleteLead} />
          )}
        </div>
      </div>

      {/* Detail Panel */}
      {selectedLead && (
        <div className="w-[440px] border-l bg-white flex flex-col flex-shrink-0 overflow-hidden">
          {/* Panel header */}
          <div className="px-5 py-4 border-b flex-shrink-0">
            <div className="flex items-start justify-between">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className={cn("text-xs font-semibold px-2 py-0.5 rounded-full", statusStage(selectedLead.status).color)}>
                    {statusStage(selectedLead.status).label}
                  </span>
                  <PriorityIcon priority={selectedLead.priority} />
                </div>
                <h2 className="font-bold text-gray-900 text-base leading-tight truncate">{selectedLead.title}</h2>
                <p className="text-sm text-gray-500 mt-0.5">{selectedLead.contactName}
                  {selectedLead.contactCompany && <span className="text-gray-400"> · {selectedLead.contactCompany}</span>}
                </p>
              </div>
              <div className="flex items-center gap-1 ml-2">
                <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => openEdit(selectedLead)}><Pencil className="w-3.5 h-3.5" /></Button>
                <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-red-400" onClick={() => handleDeleteLead(selectedLead)}><Trash2 className="w-3.5 h-3.5" /></Button>
                <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => setSelectedLead(null)}><XCircle className="w-3.5 h-3.5" /></Button>
              </div>
            </div>

            {/* Quick actions */}
            <div className="flex gap-2 mt-3">
              <Select value={selectedLead.status} onValueChange={s => handleStatusChange(selectedLead, s)}>
                <SelectTrigger className="h-7 text-xs flex-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PIPELINE_STAGES.map(s => (
                    <SelectItem key={s.key} value={s.key}>{s.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button size="sm" className="h-7 text-xs bg-orange-500 hover:bg-orange-600" onClick={() => setShowActivityDialog(true)}>
                <Phone className="w-3 h-3 mr-1" /> Log Activity
              </Button>
            </div>

            {/* Pipeline progress */}
            <div className="mt-3">
              <div className="flex gap-0.5">
                {PIPELINE_STAGES.slice(0, 6).map((s, i) => {
                  const currentIdx = PIPELINE_STAGES.findIndex(x => x.key === selectedLead.status);
                  const done = i <= currentIdx && !["won","lost"].includes(selectedLead.status);
                  return (
                    <div key={s.key} className={cn("h-1.5 flex-1 rounded-full", done ? "bg-blue-500" : "bg-gray-200")} />
                  );
                })}
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex border-b flex-shrink-0">
            {[
              { key: "info", label: "Info" },
              { key: "activities", label: `Activities (${(activities as any[]).length})` },
              { key: "quotations", label: `Quotes (${(quotations as any[]).length})` },
              { key: "qualify", label: `Qualify (${qualScore}/4)` },
            ].map(t => (
              <button key={t.key} onClick={() => setDetailTab(t.key as any)}
                className={cn("flex-1 py-2.5 text-xs font-medium border-b-2 transition-colors",
                  detailTab === t.key ? "border-blue-500 text-blue-600" : "border-transparent text-gray-500 hover:text-gray-700"
                )}>
                {t.label}
              </button>
            ))}
          </div>

          {/* Tab content */}
          <div className="flex-1 overflow-y-auto">
            {detailTab === "info" && <InfoTab lead={selectedLead} />}
            {detailTab === "activities" && <ActivitiesTab activities={activities as any[]} />}
            {detailTab === "quotations" && (
              <QuotationsTab
                quotations={quotations as any[]}
                onNew={() => setShowQuotationDialog(true)}
                lead={selectedLead}
                onConvert={() => setShowConvertDialog(true)}
              />
            )}
            {detailTab === "qualify" && (
              <QualifyTab lead={selectedLead} onToggle={handleQualToggle} onConvert={() => setShowConvertDialog(true)} />
            )}
          </div>
        </div>
      )}

      {/* Create/Edit Lead Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Target className="w-4 h-4 text-orange-500" />
              {editingLead ? "Edit Lead" : "Create New Lead"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-1">
            <div>
              <Label className="mb-1 block text-sm">Lead Title *</Label>
              <Input value={leadForm.title} onChange={e => setLeadForm(f => ({ ...f, title: e.target.value }))} placeholder="e.g. Website Revamp for Sharma Traders" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="mb-1 block text-sm">Contact Name *</Label>
                <Input value={leadForm.contactName} onChange={e => setLeadForm(f => ({ ...f, contactName: e.target.value }))} placeholder="Full name" />
              </div>
              <div>
                <Label className="mb-1 block text-sm">Company</Label>
                <Input value={leadForm.contactCompany} onChange={e => setLeadForm(f => ({ ...f, contactCompany: e.target.value }))} placeholder="Company name" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="mb-1 block text-sm">Phone</Label>
                <Input value={leadForm.contactPhone} onChange={e => setLeadForm(f => ({ ...f, contactPhone: e.target.value }))} placeholder="+91 XXXXX XXXXX" />
              </div>
              <div>
                <Label className="mb-1 block text-sm">Email</Label>
                <Input type="email" value={leadForm.contactEmail} onChange={e => setLeadForm(f => ({ ...f, contactEmail: e.target.value }))} placeholder="email@company.com" />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <Label className="mb-1 block text-sm">Status</Label>
                <Select value={leadForm.status} onValueChange={v => setLeadForm(f => ({ ...f, status: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {PIPELINE_STAGES.map(s => <SelectItem key={s.key} value={s.key}>{s.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="mb-1 block text-sm">Priority</Label>
                <Select value={leadForm.priority} onValueChange={v => setLeadForm(f => ({ ...f, priority: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {PRIORITIES.map(p => <SelectItem key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="mb-1 block text-sm">Source</Label>
                <Select value={leadForm.source} onValueChange={v => setLeadForm(f => ({ ...f, source: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {SOURCES.map(s => <SelectItem key={s} value={s}>{s.replace("_", " ")}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="mb-1 block text-sm flex items-center gap-1"><IndianRupee className="w-3 h-3" /> Deal Value (₹)</Label>
                <Input type="number" value={leadForm.value} onChange={e => setLeadForm(f => ({ ...f, value: e.target.value }))} placeholder="0" />
              </div>
              <div>
                <Label className="mb-1 block text-sm">Assigned To</Label>
                <Input value={leadForm.assignedToName} onChange={e => setLeadForm(f => ({ ...f, assignedToName: e.target.value }))} placeholder="Name of sales person" />
              </div>
            </div>
            <div>
              <Label className="mb-1 block text-sm">Next Follow-up Date</Label>
              <Input type="date" value={leadForm.nextFollowupDate} onChange={e => setLeadForm(f => ({ ...f, nextFollowupDate: e.target.value }))} />
            </div>
            <div>
              <Label className="mb-1 block text-sm flex items-center gap-1"><Tag className="w-3 h-3" /> Tags (comma-separated)</Label>
              <Input value={leadForm.tags} onChange={e => setLeadForm(f => ({ ...f, tags: e.target.value }))} placeholder="e.g. hot, enterprise, q1" />
            </div>
            <div>
              <Label className="mb-1 block text-sm">Notes</Label>
              <Textarea value={leadForm.notes} onChange={e => setLeadForm(f => ({ ...f, notes: e.target.value }))} placeholder="Any additional notes..." rows={3} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateDialog(false)}>Cancel</Button>
            <Button onClick={handleSaveLead} disabled={savingLead}>
              {savingLead ? "Saving..." : editingLead ? "Save Changes" : "Create Lead"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Log Activity Dialog */}
      <Dialog open={showActivityDialog} onOpenChange={setShowActivityDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Log Activity</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-1">
            <div>
              <Label className="mb-1.5 block text-sm">Activity Type</Label>
              <div className="grid grid-cols-5 gap-1">
                {ACTIVITY_TYPES.map(t => {
                  const Icon = t.icon;
                  return (
                    <button key={t.key} type="button"
                      onClick={() => setActivityForm(f => ({ ...f, type: t.key }))}
                      className={cn("flex flex-col items-center gap-1 p-2 rounded-lg border text-xs font-medium transition-all",
                        activityForm.type === t.key ? "bg-blue-50 border-blue-400 text-blue-700" : "border-gray-200 text-gray-600 hover:border-gray-300"
                      )}>
                      <Icon className="w-4 h-4" />
                      {t.label.split(" ")[0]}
                    </button>
                  );
                })}
              </div>
            </div>
            <div>
              <Label className="mb-1 block text-sm">Title / Summary *</Label>
              <Input value={activityForm.title} onChange={e => setActivityForm(f => ({ ...f, title: e.target.value }))} placeholder="e.g. Called client, discussed budget" />
            </div>
            <div>
              <Label className="mb-1 block text-sm">Notes / Details</Label>
              <Textarea value={activityForm.description} onChange={e => setActivityForm(f => ({ ...f, description: e.target.value }))} rows={3} placeholder="Detailed notes..." />
            </div>
            <div>
              <Label className="mb-1 block text-sm">Next Follow-up Date</Label>
              <Input type="date" value={activityForm.nextFollowupDate} onChange={e => setActivityForm(f => ({ ...f, nextFollowupDate: e.target.value }))} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowActivityDialog(false)}>Cancel</Button>
            <Button onClick={handleSaveActivity} disabled={savingActivity}>
              {savingActivity ? "Saving..." : "Log Activity"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create Quotation Dialog */}
      <Dialog open={showQuotationDialog} onOpenChange={setShowQuotationDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-blue-500" /> Create Quotation
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-1">
            {/* Items */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <Label className="text-sm font-semibold">Line Items</Label>
                <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => setQuotationItems(i => [...i, { productName: "", quantity: "1", rate: "", discount: "0", gstRate: "18", unit: "pcs" }])}>
                  <Plus className="w-3 h-3 mr-1" /> Add Row
                </Button>
              </div>
              <div className="border rounded-lg overflow-hidden">
                <table className="w-full text-xs">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="p-2 text-left font-medium">Product / Service</th>
                      <th className="p-2 w-16 text-center font-medium">Qty</th>
                      <th className="p-2 w-24 text-center font-medium">Rate (₹)</th>
                      <th className="p-2 w-16 text-center font-medium">Disc%</th>
                      <th className="p-2 w-16 text-center font-medium">GST%</th>
                      <th className="p-2 w-8"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {quotationItems.map((item, idx) => (
                      <tr key={idx} className="border-t">
                        <td className="p-1"><Input value={item.productName} onChange={e => setQuotationItems(items => items.map((it, i) => i === idx ? { ...it, productName: e.target.value } : it))} placeholder="Product / Service" className="h-7 text-xs" /></td>
                        <td className="p-1"><Input value={item.quantity} onChange={e => setQuotationItems(items => items.map((it, i) => i === idx ? { ...it, quantity: e.target.value } : it))} className="h-7 text-xs text-center" /></td>
                        <td className="p-1"><Input value={item.rate} onChange={e => setQuotationItems(items => items.map((it, i) => i === idx ? { ...it, rate: e.target.value } : it))} placeholder="0" className="h-7 text-xs" /></td>
                        <td className="p-1"><Input value={item.discount} onChange={e => setQuotationItems(items => items.map((it, i) => i === idx ? { ...it, discount: e.target.value } : it))} className="h-7 text-xs text-center" /></td>
                        <td className="p-1"><Input value={item.gstRate} onChange={e => setQuotationItems(items => items.map((it, i) => i === idx ? { ...it, gstRate: e.target.value } : it))} className="h-7 text-xs text-center" /></td>
                        <td className="p-1 text-center"><button onClick={() => setQuotationItems(i => i.filter((_, j) => j !== idx))} className="text-red-400 hover:text-red-600"><XCircle className="w-4 h-4" /></button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Totals */}
              {(() => { const t = calcQuotationTotals(); return (
                <div className="mt-3 bg-gray-50 rounded-lg p-3 text-sm space-y-1 text-right">
                  <div className="flex justify-between text-gray-500"><span>Subtotal</span><span>{formatINR(t.sub)}</span></div>
                  <div className="flex justify-between text-gray-500"><span>Discount</span><span>-{formatINR(t.disc)}</span></div>
                  <div className="flex justify-between text-gray-500"><span>GST</span><span>+{formatINR(t.tax)}</span></div>
                  <div className="flex justify-between font-bold text-gray-900 border-t pt-1"><span>Total</span><span>{formatINR(t.total)}</span></div>
                </div>
              )})()}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="mb-1 block text-sm">Valid Until</Label>
                <Input type="date" value={quotationValidity} onChange={e => setQuotationValidity(e.target.value)} />
              </div>
            </div>
            <div>
              <Label className="mb-1 block text-sm">Notes / Terms</Label>
              <Textarea value={quotationNotes} onChange={e => setQuotationNotes(e.target.value)} rows={2} placeholder="Payment terms, delivery notes..." />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowQuotationDialog(false)}>Cancel</Button>
            <Button onClick={handleSaveQuotation} disabled={savingQuotation}>
              {savingQuotation ? "Saving..." : "Create Quotation"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Convert Lead Dialog */}
      <Dialog open={showConvertDialog} onOpenChange={setShowConvertDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-green-500" /> Convert Lead to Customer
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-1">
            <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-sm text-green-800">
              <p className="font-medium">Converting: {selectedLead?.contactName}</p>
              <p className="text-xs mt-0.5 text-green-600">A new customer contact will be created in your CRM.</p>
            </div>
            <div>
              <Label className="mb-1 block text-sm">GSTIN (optional)</Label>
              <Input value={convertForm.gstin} onChange={e => setConvertForm(f => ({ ...f, gstin: e.target.value }))} placeholder="e.g. 27XXXXX1234Z1Z1" />
            </div>
            <div>
              <Label className="mb-1 block text-sm">Address</Label>
              <Input value={convertForm.address} onChange={e => setConvertForm(f => ({ ...f, address: e.target.value }))} placeholder="Billing address" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="mb-1 block text-sm">City</Label>
                <Input value={convertForm.city} onChange={e => setConvertForm(f => ({ ...f, city: e.target.value }))} placeholder="City" />
              </div>
              <div>
                <Label className="mb-1 block text-sm">State</Label>
                <Input value={convertForm.state} onChange={e => setConvertForm(f => ({ ...f, state: e.target.value }))} placeholder="State" />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowConvertDialog(false)}>Cancel</Button>
            <Button onClick={handleConvert} disabled={converting} className="bg-green-600 hover:bg-green-700">
              {converting ? "Converting..." : "Convert to Customer"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ── Pipeline View ─────────────────────────────────────────────────────────
function PipelineView({ leads, onSelect, selectedId, onStatusChange }: {
  leads: any[]; onSelect: (l: any) => void; selectedId?: number;
  onStatusChange: (lead: any, status: string) => void;
}) {
  return (
    <div className="flex gap-3 h-full overflow-x-auto pb-2">
      {PIPELINE_STAGES.map(stage => {
        const stageLeads = leads.filter(l => l.status === stage.key);
        const stageValue = stageLeads.reduce((s: number, l: any) => s + (parseFloat(l.value) || 0), 0);
        return (
          <div key={stage.key} className="flex-shrink-0 w-60 flex flex-col">
            <div className={cn("rounded-t-xl px-3 py-2 flex items-center justify-between", stage.color)}>
              <div className="flex items-center gap-1.5">
                <div className={cn("w-2 h-2 rounded-full", stage.dot)} />
                <span className="text-xs font-semibold">{stage.label}</span>
              </div>
              <div className="text-right">
                <span className="text-xs font-bold">{stageLeads.length}</span>
                {stageValue > 0 && <div className="text-[10px] opacity-70">₹{(stageValue/1000).toFixed(0)}k</div>}
              </div>
            </div>
            <div className={cn("flex-1 overflow-y-auto rounded-b-xl border-x border-b bg-gray-50/50 p-2 space-y-2", stage.border)}>
              {stageLeads.length === 0 ? (
                <p className="text-center text-xs text-gray-300 py-6">No leads</p>
              ) : stageLeads.map(lead => (
                <LeadCard key={lead.id} lead={lead} selected={lead.id === selectedId} onClick={() => onSelect(lead)} />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function LeadCard({ lead, selected, onClick }: { lead: any; selected: boolean; onClick: () => void }) {
  return (
    <div onClick={onClick} className={cn(
      "bg-white border rounded-xl p-3 cursor-pointer transition-all hover:shadow-md",
      selected ? "ring-2 ring-blue-400 border-blue-300" : "border-gray-200 hover:border-gray-300"
    )}>
      <div className="flex items-start justify-between gap-1">
        <p className="text-xs font-semibold text-gray-900 leading-snug line-clamp-2">{lead.title}</p>
        <PriorityIcon priority={lead.priority} />
      </div>
      <div className="mt-2 space-y-1">
        <div className="flex items-center gap-1 text-gray-500">
          <User className="w-3 h-3 flex-shrink-0" />
          <span className="text-xs truncate">{lead.contactName}</span>
        </div>
        {lead.contactCompany && (
          <div className="flex items-center gap-1 text-gray-400">
            <Building2 className="w-3 h-3 flex-shrink-0" />
            <span className="text-xs truncate">{lead.contactCompany}</span>
          </div>
        )}
      </div>
      <div className="flex items-center justify-between mt-2">
        {parseFloat(lead.value) > 0 ? (
          <span className="text-xs font-semibold text-green-700 bg-green-50 px-1.5 py-0.5 rounded-md">
            ₹{Number(lead.value).toLocaleString("en-IN")}
          </span>
        ) : <span />}
        {lead.nextFollowupDate && (
          <div className="flex items-center gap-0.5 text-orange-500">
            <Clock className="w-3 h-3" />
            <span className="text-[10px]">{new Date(lead.nextFollowupDate).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span>
          </div>
        )}
      </div>
      {lead.assignedToName && (
        <div className="mt-1.5 flex items-center gap-1 text-gray-400">
          <div className="w-4 h-4 rounded-full bg-blue-100 flex items-center justify-center text-[9px] font-bold text-blue-700 flex-shrink-0">
            {lead.assignedToName.charAt(0).toUpperCase()}
          </div>
          <span className="text-[10px] truncate">{lead.assignedToName}</span>
        </div>
      )}
    </div>
  );
}

// ── List View ─────────────────────────────────────────────────────────────
function ListView({ leads, onSelect, selectedId, onEdit, onDelete }: {
  leads: any[]; onSelect: (l: any) => void; selectedId?: number;
  onEdit: (l: any) => void; onDelete: (l: any) => void;
}) {
  return (
    <div className="bg-white border rounded-xl overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-gray-50">
          <tr>
            <th className="p-3 text-left font-medium text-gray-600 text-xs">Lead</th>
            <th className="p-3 text-left font-medium text-gray-600 text-xs">Contact</th>
            <th className="p-3 text-left font-medium text-gray-600 text-xs">Status</th>
            <th className="p-3 text-left font-medium text-gray-600 text-xs">Value</th>
            <th className="p-3 text-left font-medium text-gray-600 text-xs">Follow-up</th>
            <th className="p-3 text-left font-medium text-gray-600 text-xs">Assigned</th>
            <th className="p-3"></th>
          </tr>
        </thead>
        <tbody>
          {leads.length === 0 ? (
            <tr><td colSpan={7} className="text-center py-12 text-gray-400 text-sm">No leads found</td></tr>
          ) : leads.map(lead => {
            const stage = statusStage(lead.status);
            return (
              <tr key={lead.id} onClick={() => onSelect(lead)}
                className={cn("border-t cursor-pointer hover:bg-gray-50 transition-colors", lead.id === selectedId && "bg-blue-50/50")}>
                <td className="p-3">
                  <div className="flex items-center gap-2">
                    <PriorityIcon priority={lead.priority} />
                    <span className="font-medium text-gray-900 text-xs">{lead.title}</span>
                  </div>
                </td>
                <td className="p-3">
                  <p className="text-xs font-medium text-gray-700">{lead.contactName}</p>
                  {lead.contactCompany && <p className="text-[10px] text-gray-400">{lead.contactCompany}</p>}
                </td>
                <td className="p-3">
                  <span className={cn("text-xs font-semibold px-2 py-0.5 rounded-full", stage.color)}>{stage.label}</span>
                </td>
                <td className="p-3">
                  <span className="text-xs font-semibold text-green-700">
                    {parseFloat(lead.value) > 0 ? formatINR(parseFloat(lead.value)) : "—"}
                  </span>
                </td>
                <td className="p-3 text-xs text-gray-500">{lead.nextFollowupDate ? fmtDate(lead.nextFollowupDate) : "—"}</td>
                <td className="p-3 text-xs text-gray-500">{lead.assignedToName || "—"}</td>
                <td className="p-3">
                  <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
                    <Button size="sm" variant="ghost" className="h-6 w-6 p-0" onClick={() => onEdit(lead)}><Pencil className="w-3 h-3" /></Button>
                    <Button size="sm" variant="ghost" className="h-6 w-6 p-0 text-red-400" onClick={() => onDelete(lead)}><Trash2 className="w-3 h-3" /></Button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// ── Info Tab ─────────────────────────────────────────────────────────────
function InfoTab({ lead }: { lead: any }) {
  return (
    <div className="p-4 space-y-4">
      <div className="grid grid-cols-2 gap-3">
        {lead.contactPhone && (
          <a href={`tel:${lead.contactPhone}`} className="flex items-center gap-2 p-2.5 bg-blue-50 rounded-lg text-sm text-blue-700 hover:bg-blue-100 transition-colors">
            <Phone className="w-4 h-4" /> {lead.contactPhone}
          </a>
        )}
        {lead.contactEmail && (
          <a href={`mailto:${lead.contactEmail}`} className="flex items-center gap-2 p-2.5 bg-green-50 rounded-lg text-sm text-green-700 hover:bg-green-100 transition-colors">
            <Mail className="w-4 h-4" /> {lead.contactEmail}
          </a>
        )}
      </div>

      <div className="space-y-2 text-sm">
        <Row label="Source" value={lead.source?.replace("_", " ") || "—"} />
        <Row label="Deal Value" value={parseFloat(lead.value) > 0 ? formatINR(parseFloat(lead.value)) : "—"} />
        <Row label="Priority" value={<span className={PRIORITY_COLORS[lead.priority]}>{lead.priority?.toUpperCase()}</span>} />
        <Row label="Assigned To" value={lead.assignedToName || "—"} />
        <Row label="Created By" value={lead.createdByName || "—"} />
        <Row label="Last Follow-up" value={lead.lastFollowupByName || "—"} />
        <Row label="Next Follow-up" value={fmtDate(lead.nextFollowupDate)} />
        <Row label="Created" value={fmtDate(lead.createdAt)} />
      </div>

      {lead.tags && (Array.isArray(lead.tags) ? lead.tags : []).length > 0 && (
        <div>
          <p className="text-xs font-medium text-gray-500 mb-1.5">Tags</p>
          <div className="flex flex-wrap gap-1">
            {(Array.isArray(lead.tags) ? lead.tags : []).map((t: string) => (
              <span key={t} className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{t}</span>
            ))}
          </div>
        </div>
      )}

      {lead.notes && (
        <div>
          <p className="text-xs font-medium text-gray-500 mb-1.5">Notes</p>
          <p className="text-sm text-gray-700 bg-gray-50 rounded-lg p-3">{lead.notes}</p>
        </div>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: any }) {
  return (
    <div className="flex items-center justify-between py-1 border-b border-gray-50 last:border-0">
      <span className="text-gray-500 text-xs">{label}</span>
      <span className="text-gray-800 text-xs font-medium">{value}</span>
    </div>
  );
}

// ── Activities Tab ────────────────────────────────────────────────────────
function ActivitiesTab({ activities }: { activities: any[] }) {
  const typeConfig: Record<string, { icon: any; color: string }> = {
    call:     { icon: PhoneCall, color: "bg-blue-100 text-blue-600" },
    meeting:  { icon: Users, color: "bg-purple-100 text-purple-600" },
    email:    { icon: Mail, color: "bg-green-100 text-green-600" },
    whatsapp: { icon: MessageSquare, color: "bg-teal-100 text-teal-600" },
    note:     { icon: FileText, color: "bg-gray-100 text-gray-600" },
  };

  if (activities.length === 0) {
    return (
      <div className="p-6 text-center text-gray-400">
        <PhoneCall className="w-8 h-8 mx-auto mb-2 opacity-30" />
        <p className="text-sm">No activities yet</p>
        <p className="text-xs mt-1">Log a call, meeting, or note to track progress</p>
      </div>
    );
  }

  return (
    <div className="p-4">
      <div className="relative">
        <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-gray-100" />
        <div className="space-y-4">
          {activities.map((a: any) => {
            const cfg = typeConfig[a.type] ?? typeConfig.note;
            const Icon = cfg.icon;
            return (
              <div key={a.id} className="flex gap-3 relative">
                <div className={cn("w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 z-10", cfg.color)}>
                  <Icon className="w-3.5 h-3.5" />
                </div>
                <div className="flex-1 bg-white border rounded-lg p-3 shadow-sm">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-medium text-gray-900">{a.title}</p>
                    <p className="text-[10px] text-gray-400 flex-shrink-0">{new Date(a.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</p>
                  </div>
                  {a.description && <p className="text-xs text-gray-500 mt-1">{a.description}</p>}
                  <div className="flex items-center justify-between mt-2">
                    {a.performedByName && <span className="text-[10px] text-gray-400">by {a.performedByName}</span>}
                    {a.nextFollowupDate && (
                      <span className="text-[10px] text-orange-500 flex items-center gap-0.5">
                        <Calendar className="w-2.5 h-2.5" /> Follow-up: {fmtDate(a.nextFollowupDate)}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ── Quotations Tab ────────────────────────────────────────────────────────
function QuotationsTab({ quotations, onNew, lead, onConvert }: {
  quotations: any[]; onNew: () => void; lead: any; onConvert: () => void;
}) {
  const statusColors: Record<string, string> = {
    draft: "bg-gray-100 text-gray-600",
    sent: "bg-blue-100 text-blue-700",
    revised: "bg-orange-100 text-orange-700",
    approved: "bg-green-100 text-green-700",
    rejected: "bg-red-100 text-red-700",
  };

  return (
    <div className="p-4 space-y-3">
      <div className="flex gap-2">
        <Button size="sm" variant="outline" className="flex-1 h-8 text-xs" onClick={onNew}>
          <Plus className="w-3 h-3 mr-1" /> New Quotation
        </Button>
        {lead.status !== "won" && (
          <Button size="sm" className="flex-1 h-8 text-xs bg-green-600 hover:bg-green-700" onClick={onConvert}>
            <Trophy className="w-3 h-3 mr-1" /> Convert to Customer
          </Button>
        )}
      </div>

      {quotations.length === 0 ? (
        <div className="text-center py-8 text-gray-400">
          <FileText className="w-8 h-8 mx-auto mb-2 opacity-30" />
          <p className="text-sm">No quotations yet</p>
        </div>
      ) : quotations.map((q: any) => (
        <div key={q.id} className="border rounded-xl p-3 bg-white">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-bold text-gray-900">{q.quotationNumber}</p>
              <p className="text-xs text-gray-500 mt-0.5">v{q.version} · {fmtDate(q.createdAt)}</p>
            </div>
            <span className={cn("text-xs font-semibold px-2 py-0.5 rounded-full", statusColors[q.status] ?? "bg-gray-100 text-gray-600")}>{q.status}</span>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-2 text-xs">
            <div className="bg-gray-50 rounded p-1.5 text-center">
              <p className="text-gray-400">Subtotal</p>
              <p className="font-semibold text-gray-700">₹{q.subtotal.toLocaleString("en-IN")}</p>
            </div>
            <div className="bg-gray-50 rounded p-1.5 text-center">
              <p className="text-gray-400">GST</p>
              <p className="font-semibold text-gray-700">₹{q.totalTax.toLocaleString("en-IN")}</p>
            </div>
            <div className="bg-green-50 rounded p-1.5 text-center">
              <p className="text-green-600">Total</p>
              <p className="font-bold text-green-700">₹{q.total.toLocaleString("en-IN")}</p>
            </div>
          </div>
          {q.validityDate && (
            <p className="text-[10px] text-gray-400 mt-2">Valid till: {fmtDate(q.validityDate)}</p>
          )}
        </div>
      ))}
    </div>
  );
}

// ── Qualify Tab ───────────────────────────────────────────────────────────
function QualifyTab({ lead, onToggle, onConvert }: {
  lead: any;
  onToggle: (field: string, val: boolean) => void;
  onConvert: () => void;
}) {
  const criteria = [
    { field: "qualBudget",       label: "Budget Confirmed",      desc: "Customer has confirmed budget availability",     value: lead.qualBudget },
    { field: "qualRequirement",  label: "Requirement Clear",     desc: "Business requirement is well-defined",           value: lead.qualRequirement },
    { field: "qualDecisionMaker",label: "Decision-Maker Identified", desc: "Key decision-maker is engaged in discussions", value: lead.qualDecisionMaker },
    { field: "qualTimeline",     label: "Timeline Defined",      desc: "Customer has given a purchase timeline",         value: lead.qualTimeline },
  ];

  const score = criteria.filter(c => c.value).length;
  const pct = (score / criteria.length) * 100;

  return (
    <div className="p-4 space-y-4">
      <div className="bg-white border rounded-xl p-4">
        <div className="flex items-center justify-between mb-2">
          <p className="text-sm font-semibold text-gray-800">Qualification Score</p>
          <span className={cn("text-lg font-bold", score === 4 ? "text-green-600" : score >= 2 ? "text-amber-500" : "text-gray-400")}>{score}/4</span>
        </div>
        <div className="w-full bg-gray-100 rounded-full h-2">
          <div className={cn("h-2 rounded-full transition-all", score === 4 ? "bg-green-500" : score >= 2 ? "bg-amber-400" : "bg-gray-300")} style={{ width: `${pct}%` }} />
        </div>
        <p className="text-xs text-gray-500 mt-2">
          {score === 4 ? "Ready to convert! Move to Quotation stage." : `${4 - score} criteria remaining before qualification`}
        </p>
      </div>

      <div className="space-y-2">
        {criteria.map(c => (
          <div key={c.field}
            onClick={() => onToggle(c.field, !c.value)}
            className={cn("flex items-center gap-3 p-3 border rounded-xl cursor-pointer transition-all",
              c.value ? "bg-green-50 border-green-200" : "bg-white border-gray-200 hover:border-gray-300"
            )}>
            <div className={cn("w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all",
              c.value ? "bg-green-500 border-green-500" : "border-gray-300")}>
              {c.value && <CheckCircle2 className="w-3 h-3 text-white" />}
            </div>
            <div>
              <p className={cn("text-sm font-medium", c.value ? "text-green-800" : "text-gray-700")}>{c.label}</p>
              <p className="text-xs text-gray-400">{c.desc}</p>
            </div>
          </div>
        ))}
      </div>

      {score === 4 && (
        <Button className="w-full bg-green-600 hover:bg-green-700" onClick={onConvert}>
          <Trophy className="w-4 h-4 mr-2" /> Convert Lead to Customer
        </Button>
      )}
    </div>
  );
}

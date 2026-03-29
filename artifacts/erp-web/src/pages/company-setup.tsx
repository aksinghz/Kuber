import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { useApp } from "@/context/AppContext";
import { useGetCompany, useUpdateCompany, getGetCompanyQueryKey, getGetCompaniesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import {
  Building2, FileText, MapPin, Landmark, Settings2,
  BadgeCheck, Globe, Phone, Mail, Receipt, Save, Loader2
} from "lucide-react";

type FormValues = {
  name: string;
  legalName: string;
  phone: string;
  email: string;
  website: string;
  gstin: string;
  pan: string;
  cin: string;
  msmeNumber: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
  currency: string;
  financialYearStart: string;
  invoicePrefix: string;
  invoiceNotes: string;
  bankName: string;
  bankAccountHolder: string;
  bankAccountNumber: string;
  bankIfsc: string;
  bankBranch: string;
  upiId: string;
};

function SectionCard({ icon: Icon, title, children }: { icon: any; title: string; children: React.ReactNode }) {
  return (
    <div className="bg-card rounded-2xl shadow-sm border border-border/50 overflow-hidden">
      <div className="flex items-center gap-3 px-6 py-4 border-b border-border bg-secondary/30">
        <div className="p-2 bg-primary/10 rounded-lg text-primary">
          <Icon className="w-4 h-4" />
        </div>
        <h2 className="font-semibold text-base text-foreground">{title}</h2>
      </div>
      <div className="p-6">{children}</div>
    </div>
  );
}

function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-sm font-medium text-foreground/80">{label}</Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

const INDIAN_STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh",
  "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka",
  "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram",
  "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu",
  "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal",
  "Delhi", "Jammu and Kashmir", "Ladakh", "Puducherry", "Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu", "Lakshadweep", "Andaman and Nicobar Islands"
];

export default function CompanySetup() {
  const { activeCompanyId } = useApp();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: company, isLoading } = useGetCompany(activeCompanyId as number, {
    query: { enabled: !!activeCompanyId }
  });

  const { register, handleSubmit, reset, formState: { isDirty, isSubmitting } } = useForm<FormValues>({
    defaultValues: {
      name: "", legalName: "", phone: "", email: "", website: "",
      gstin: "", pan: "", cin: "", msmeNumber: "",
      address: "", city: "", state: "", pincode: "", country: "India",
      currency: "INR", financialYearStart: "04-01",
      invoicePrefix: "INV", invoiceNotes: "",
      bankName: "", bankAccountHolder: "", bankAccountNumber: "",
      bankIfsc: "", bankBranch: "", upiId: "",
    }
  });

  useEffect(() => {
    if (company) {
      reset({
        name: company.name || "",
        legalName: company.legalName || "",
        phone: company.phone || "",
        email: company.email || "",
        website: (company as any).website || "",
        gstin: company.gstin || "",
        pan: company.pan || "",
        cin: (company as any).cin || "",
        msmeNumber: (company as any).msmeNumber || "",
        address: company.address || "",
        city: company.city || "",
        state: company.state || "",
        pincode: company.pincode || "",
        country: company.country || "India",
        currency: company.currency || "INR",
        financialYearStart: company.financialYearStart || "04-01",
        invoicePrefix: (company as any).invoicePrefix || "INV",
        invoiceNotes: (company as any).invoiceNotes || "",
        bankName: (company as any).bankName || "",
        bankAccountHolder: (company as any).bankAccountHolder || "",
        bankAccountNumber: (company as any).bankAccountNumber || "",
        bankIfsc: (company as any).bankIfsc || "",
        bankBranch: (company as any).bankBranch || "",
        upiId: (company as any).upiId || "",
      });
    }
  }, [company, reset]);

  const updateMutation = useUpdateCompany({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetCompanyQueryKey(activeCompanyId!) });
        queryClient.invalidateQueries({ queryKey: getGetCompaniesQueryKey() });
        toast({ title: "Company settings saved", description: "All changes have been saved successfully." });
      },
      onError: (e: any) => toast({ title: "Failed to save", description: e.message, variant: "destructive" })
    }
  });

  const onSubmit = (values: FormValues) => {
    updateMutation.mutate({
      companyId: activeCompanyId!,
      data: {
        name: values.name,
        legalName: values.legalName || null,
        phone: values.phone || null,
        email: values.email || null,
        website: values.website || null,
        gstin: values.gstin || null,
        pan: values.pan || null,
        cin: values.cin || null,
        msmeNumber: values.msmeNumber || null,
        address: values.address || null,
        city: values.city || null,
        state: values.state || null,
        pincode: values.pincode || null,
        country: values.country || "India",
        currency: values.currency || "INR",
        financialYearStart: values.financialYearStart || "04-01",
        invoicePrefix: values.invoicePrefix || "INV",
        invoiceNotes: values.invoiceNotes || null,
        bankName: values.bankName || null,
        bankAccountHolder: values.bankAccountHolder || null,
        bankAccountNumber: values.bankAccountNumber || null,
        bankIfsc: values.bankIfsc || null,
        bankBranch: values.bankBranch || null,
        upiId: values.upiId || null,
      } as any
    });
  };

  if (isLoading) {
    return (
      <div className="space-y-6 pb-10">
        <Skeleton className="h-14 w-72 rounded-2xl" />
        {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-64 w-full rounded-2xl" />)}
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 pb-10">
      <PageHeader
        title="Company Setup"
        description="Manage your business profile, tax details, bank accounts, and invoice preferences."
        action={
          <Button
            type="submit"
            disabled={updateMutation.isPending}
            className="rounded-xl shadow-lg shadow-primary/20 hover:-translate-y-0.5 transition-all h-10 px-6"
          >
            {updateMutation.isPending ? (
              <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Saving...</>
            ) : (
              <><Save className="w-4 h-4 mr-2" /> Save Changes</>
            )}
          </Button>
        }
      />

      {/* Basic Info */}
      <SectionCard icon={Building2} title="Business Information">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <Field label="Company / Trade Name *">
            <Input {...register("name", { required: true })} className="h-11 rounded-xl" placeholder="Sharma Traders" />
          </Field>
          <Field label="Legal / Registered Name" hint="As per GST registration">
            <Input {...register("legalName")} className="h-11 rounded-xl" placeholder="Sharma Traders Pvt Ltd" />
          </Field>
          <Field label="Business Phone">
            <div className="relative">
              <Phone className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input {...register("phone")} className="h-11 rounded-xl pl-9" placeholder="+91 9876543210" />
            </div>
          </Field>
          <Field label="Business Email">
            <div className="relative">
              <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input {...register("email")} type="email" className="h-11 rounded-xl pl-9" placeholder="accounts@sharma.com" />
            </div>
          </Field>
          <Field label="Website" hint="Optional">
            <div className="relative">
              <Globe className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input {...register("website")} className="h-11 rounded-xl pl-9" placeholder="https://sharma.com" />
            </div>
          </Field>
        </div>
      </SectionCard>

      {/* Tax & Legal */}
      <SectionCard icon={BadgeCheck} title="Tax & Legal Registrations">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <Field label="GSTIN" hint="15-character GST Identification Number">
            <Input {...register("gstin")} className="h-11 rounded-xl font-mono uppercase tracking-widest" placeholder="22AAAAA0000A1Z5" maxLength={15} />
          </Field>
          <Field label="PAN" hint="10-character Permanent Account Number">
            <Input {...register("pan")} className="h-11 rounded-xl font-mono uppercase tracking-widest" placeholder="ABCDE1234F" maxLength={10} />
          </Field>
          <Field label="CIN" hint="Company Identification Number (for Pvt Ltd / Ltd)">
            <Input {...register("cin")} className="h-11 rounded-xl font-mono uppercase" placeholder="U74999MH2023PTC123456" />
          </Field>
          <Field label="MSME/Udyam Registration Number" hint="If registered under MSME">
            <Input {...register("msmeNumber")} className="h-11 rounded-xl font-mono" placeholder="UDYAM-MH-00-0000000" />
          </Field>
        </div>
      </SectionCard>

      {/* Address */}
      <SectionCard icon={MapPin} title="Registered Business Address">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <Field label="Street Address" hint="Building, Street, Area">
            <Input {...register("address")} className="h-11 rounded-xl col-span-2" placeholder="123, MG Road, Connaught Place" />
          </Field>
          <Field label="City">
            <Input {...register("city")} className="h-11 rounded-xl" placeholder="New Delhi" />
          </Field>
          <Field label="State">
            <select
              {...register("state")}
              className="flex h-11 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="">Select State</option>
              {INDIAN_STATES.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </Field>
          <Field label="PIN Code">
            <Input {...register("pincode")} className="h-11 rounded-xl font-mono" placeholder="110001" maxLength={6} />
          </Field>
          <Field label="Country">
            <Input {...register("country")} className="h-11 rounded-xl" placeholder="India" defaultValue="India" />
          </Field>
        </div>
      </SectionCard>

      {/* Bank Details */}
      <SectionCard icon={Landmark} title="Bank Account Details">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <Field label="Bank Name">
            <Input {...register("bankName")} className="h-11 rounded-xl" placeholder="State Bank of India" />
          </Field>
          <Field label="Account Holder Name" hint="Name as per bank records">
            <Input {...register("bankAccountHolder")} className="h-11 rounded-xl" placeholder="Sharma Traders Pvt Ltd" />
          </Field>
          <Field label="Account Number">
            <Input {...register("bankAccountNumber")} className="h-11 rounded-xl font-mono tracking-wider" placeholder="00000011223344" />
          </Field>
          <Field label="IFSC Code">
            <Input {...register("bankIfsc")} className="h-11 rounded-xl font-mono uppercase tracking-widest" placeholder="SBIN0001234" maxLength={11} />
          </Field>
          <Field label="Branch Name">
            <Input {...register("bankBranch")} className="h-11 rounded-xl" placeholder="Connaught Place, New Delhi" />
          </Field>
          <Field label="UPI ID" hint="For QR code payment on invoices">
            <Input {...register("upiId")} className="h-11 rounded-xl" placeholder="sharma@okaxis" />
          </Field>
        </div>
      </SectionCard>

      {/* Invoice & Business Settings */}
      <SectionCard icon={Settings2} title="Business & Invoice Settings">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <Field label="Currency" hint="Default currency for transactions">
            <select
              {...register("currency")}
              className="flex h-11 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="INR">INR — Indian Rupee (₹)</option>
              <option value="USD">USD — US Dollar ($)</option>
              <option value="EUR">EUR — Euro (€)</option>
              <option value="GBP">GBP — British Pound (£)</option>
              <option value="AED">AED — UAE Dirham</option>
              <option value="SGD">SGD — Singapore Dollar</option>
            </select>
          </Field>
          <Field label="Financial Year Start" hint="Most Indian businesses: April 1st">
            <select
              {...register("financialYearStart")}
              className="flex h-11 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="04-01">April 1 (Indian FY: Apr–Mar)</option>
              <option value="01-01">January 1 (Calendar Year)</option>
              <option value="07-01">July 1</option>
              <option value="10-01">October 1</option>
            </select>
          </Field>
          <Field label="Invoice Number Prefix" hint="Auto-appended before invoice number">
            <Input {...register("invoicePrefix")} className="h-11 rounded-xl font-mono uppercase" placeholder="INV" maxLength={10} />
          </Field>
        </div>
        <div className="mt-5">
          <Field label="Default Invoice Notes / Terms & Conditions" hint="Printed at the bottom of every invoice">
            <textarea
              {...register("invoiceNotes")}
              rows={3}
              className="flex w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-none"
              placeholder="Thank you for your business. Payment due within 30 days. Subject to Delhi jurisdiction."
            />
          </Field>
        </div>
      </SectionCard>

      {/* Save Button — bottom sticky bar */}
      <div className="sticky bottom-4 z-10">
        <div className="bg-card/80 backdrop-blur-sm border border-border/50 rounded-2xl shadow-xl px-6 py-4 flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            {isDirty ? "You have unsaved changes" : "All changes are saved"}
          </p>
          <Button
            type="submit"
            disabled={updateMutation.isPending || !isDirty}
            className="rounded-xl shadow-lg shadow-primary/20 h-10 px-8"
          >
            {updateMutation.isPending ? (
              <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Saving...</>
            ) : (
              <><Save className="w-4 h-4 mr-2" /> Save All Changes</>
            )}
          </Button>
        </div>
      </div>
    </form>
  );
}

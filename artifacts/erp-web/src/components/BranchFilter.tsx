import { useApp } from "@/context/AppContext";
import { useGetBranches } from "@workspace/api-client-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { GitBranch } from "lucide-react";

interface BranchFilterProps {
  value: string;
  onChange: (value: string) => void;
  className?: string;
}

export function BranchFilter({ value, onChange, className }: BranchFilterProps) {
  const { activeCompanyId } = useApp();

  const { data: branches } = useGetBranches(activeCompanyId as number, {
    query: { enabled: !!activeCompanyId },
  });

  const activeBranches = branches?.filter(b => b.isActive) ?? [];

  if (activeBranches.length === 0) return null;

  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className={`h-9 rounded-xl text-sm ${className ?? "w-40"}`}>
        <GitBranch className="w-3.5 h-3.5 mr-1.5 text-muted-foreground" />
        <SelectValue placeholder="All Branches" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">All Branches</SelectItem>
        {activeBranches.map(b => (
          <SelectItem key={b.id} value={String(b.id)}>
            {b.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

interface BranchSelectProps {
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  className?: string;
}

export function BranchSelect({ value, onChange, required, className }: BranchSelectProps) {
  const { activeCompanyId } = useApp();

  const { data: branches } = useGetBranches(activeCompanyId as number, {
    query: { enabled: !!activeCompanyId },
  });

  const activeBranches = branches?.filter(b => b.isActive) ?? [];

  if (activeBranches.length === 0) return null;

  return (
    <Select value={value || "none"} onValueChange={v => onChange(v === "none" ? "" : v)} required={required}>
      <SelectTrigger className={`h-11 rounded-xl ${className ?? ""}`}>
        <SelectValue placeholder="Select branch (optional)" />
      </SelectTrigger>
      <SelectContent>
        {!required && <SelectItem value="none">No branch</SelectItem>}
        {activeBranches.map(b => (
          <SelectItem key={b.id} value={String(b.id)}>
            {b.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

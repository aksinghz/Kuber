import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Database, PlayCircle, CheckCircle2, XCircle, Clock, RefreshCw,
  RotateCcw, AlertTriangle, Loader2, HardDrive, Download,
} from "lucide-react";
import { cn } from "@/lib/utils";

type BackupLog = {
  id: number;
  triggeredBy: string;
  filePath: string | null;
  fileSize: number | null;
  status: string;
  errorMessage: string | null;
  createdAt: string;
};

type BackupListResponse = {
  data: BackupLog[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

function formatFileSize(bytes: number | null) {
  if (!bytes) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function StatusBadge({ status }: { status: string }) {
  if (status === "success") {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-green-700 bg-green-50 border border-green-100 px-2 py-0.5 rounded-full">
        <CheckCircle2 className="w-3 h-3" /> Success
      </span>
    );
  }
  if (status === "failed") {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 bg-red-50 border border-red-100 px-2 py-0.5 rounded-full">
        <XCircle className="w-3 h-3" /> Failed
      </span>
    );
  }
  if (status === "in_progress") {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-100 px-2 py-0.5 rounded-full">
        <Loader2 className="w-3 h-3 animate-spin" /> In Progress
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-gray-600 bg-gray-50 border border-gray-200 px-2 py-0.5 rounded-full">
      <Clock className="w-3 h-3" /> Pending
    </span>
  );
}

export default function DbBackupPage() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [restoreId, setRestoreId] = useState<number | null>(null);
  const [restoreLog, setRestoreLog] = useState<BackupLog | null>(null);

  const { data, isLoading, refetch } = useQuery<BackupListResponse>({
    queryKey: ["backup-logs", page],
    queryFn: async () => {
      const res = await fetch(`/api/backups?page=${page}&limit=20`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch backup logs");
      return res.json();
    },
    refetchInterval: 15_000,
  });

  const backupNowMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/backups/now", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
      });
      const body = await res.json();
      if (!res.ok || !body.success) throw new Error(body.message || "Backup failed");
      return body;
    },
    onSuccess: (data) => {
      toast({
        title: "Backup Successful",
        description: data.message,
      });
      qc.invalidateQueries({ queryKey: ["backup-logs"] });
    },
    onError: (err: any) => {
      toast({ title: "Backup Failed", description: err.message, variant: "destructive" });
      qc.invalidateQueries({ queryKey: ["backup-logs"] });
    },
  });

  const restoreMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await fetch(`/api/backups/${id}/restore`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
      });
      const body = await res.json();
      if (!res.ok || !body.success) throw new Error(body.message || "Restore failed");
      return body;
    },
    onSuccess: (data) => {
      toast({ title: "Restore Successful", description: data.message });
      setRestoreId(null);
      setRestoreLog(null);
    },
    onError: (err: any) => {
      toast({ title: "Restore Failed", description: err.message, variant: "destructive" });
      setRestoreId(null);
      setRestoreLog(null);
    },
  });

  const logs = data?.data ?? [];
  const pagination = data?.pagination;

  const successCount = logs.filter((l) => l.status === "success").length;
  const totalSize = logs.reduce((a, l) => a + (l.fileSize ?? 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Database className="w-6 h-6 text-primary" />
            Database Backup
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Automated backups every 3 hours. Trigger manual backups and restore from any snapshot.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => refetch()} className="gap-2">
            <RefreshCw className="w-4 h-4" /> Refresh
          </Button>
          <Button
            size="sm"
            onClick={() => backupNowMutation.mutate()}
            disabled={backupNowMutation.isPending}
            className="gap-2"
          >
            {backupNowMutation.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <PlayCircle className="w-4 h-4" />
            )}
            {backupNowMutation.isPending ? "Creating Backup..." : "Backup Now"}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-card border rounded-xl p-4">
          <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Total Backups</p>
          <p className="text-2xl font-bold text-foreground mt-1">{pagination?.total ?? 0}</p>
        </div>
        <div className="bg-card border rounded-xl p-4">
          <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Successful</p>
          <p className="text-2xl font-bold text-green-600 mt-1">{successCount}</p>
        </div>
        <div className="bg-card border rounded-xl p-4">
          <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Schedule</p>
          <p className="text-2xl font-bold text-primary mt-1">3h</p>
          <p className="text-xs text-muted-foreground">auto interval</p>
        </div>
        <div className="bg-card border rounded-xl p-4">
          <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Total Size</p>
          <p className="text-2xl font-bold text-foreground mt-1">{formatFileSize(totalSize)}</p>
        </div>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-semibold text-blue-800">Automatic Backups Enabled</p>
          <p className="text-sm text-blue-700 mt-0.5">
            Backups run automatically every 3 hours and are emailed to the Super Admin address if SMTP is configured.
            Backup files are stored server-side in the <code className="font-mono text-xs bg-blue-100 px-1 rounded">/backups</code> directory.
          </p>
        </div>
      </div>

      <div className="bg-card border rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b bg-muted/20 flex items-center justify-between">
          <h2 className="font-semibold text-sm">Backup Logs</h2>
          {pagination && (
            <p className="text-xs text-muted-foreground">
              {pagination.total} total backups
            </p>
          )}
        </div>
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30">
              <TableHead className="font-semibold">Created</TableHead>
              <TableHead className="font-semibold">Trigger</TableHead>
              <TableHead className="font-semibold">File</TableHead>
              <TableHead className="font-semibold text-right">Size</TableHead>
              <TableHead className="font-semibold">Status</TableHead>
              <TableHead className="font-semibold text-center">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: 6 }).map((_, j) => (
                    <TableCell key={j}>
                      <div className="h-4 bg-muted animate-pulse rounded" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : logs.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-muted-foreground py-16">
                  <HardDrive className="w-10 h-10 mx-auto mb-3 opacity-20" />
                  <p className="font-medium">No backups yet</p>
                  <p className="text-xs mt-1">Click "Backup Now" to create your first backup.</p>
                </TableCell>
              </TableRow>
            ) : (
              logs.map((log) => (
                <TableRow key={log.id}>
                  <TableCell className="text-sm">
                    <span className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-muted-foreground" />
                      {formatDate(log.createdAt)}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className={cn(
                      "text-xs font-semibold px-2 py-0.5 rounded-full border",
                      log.triggeredBy === "manual"
                        ? "text-purple-700 bg-purple-50 border-purple-100"
                        : "text-gray-600 bg-gray-50 border-gray-200"
                    )}>
                      {log.triggeredBy === "manual" ? "Manual" : "Auto"}
                    </span>
                  </TableCell>
                  <TableCell className="text-xs font-mono text-muted-foreground max-w-xs truncate">
                    {log.filePath ? log.filePath.split("/").pop() : "—"}
                  </TableCell>
                  <TableCell className="text-right text-sm font-mono">
                    {formatFileSize(log.fileSize)}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={log.status} />
                    {log.errorMessage && (
                      <p className="text-xs text-red-600 mt-1 max-w-xs truncate" title={log.errorMessage}>
                        {log.errorMessage}
                      </p>
                    )}
                  </TableCell>
                  <TableCell className="text-center">
                    {log.status === "success" && log.filePath && (
                      <>
                        <Button
                          variant="outline"
                          size="sm"
                          className="gap-1.5 text-xs"
                          asChild
                        >
                          <a href={`/api/backups/${log.id}/download`} download>
                            <Download className="w-3 h-3" /> Download
                          </a>
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="gap-1.5 text-xs"
                          onClick={() => {
                            setRestoreId(log.id);
                            setRestoreLog(log);
                          }}
                          disabled={restoreMutation.isPending}
                        >
                          <RotateCcw className="w-3 h-3" /> Restore
                        </Button>
                      </>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        {pagination && pagination.totalPages > 1 && (
          <div className="px-4 py-3 border-t flex items-center justify-between">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Previous
            </Button>
            <span className="text-sm text-muted-foreground">
              Page {pagination.page} of {pagination.totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        )}
      </div>

      <AlertDialog open={restoreId !== null} onOpenChange={(open) => { if (!open) { setRestoreId(null); setRestoreLog(null); } }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-orange-500" />
              Confirm Database Restore
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-2">
              <p>
                You are about to restore the database from the backup created on{" "}
                <strong>{restoreLog ? formatDate(restoreLog.createdAt) : ""}</strong>.
              </p>
              <p className="text-red-600 font-medium">
                Warning: This will overwrite all current data. This action cannot be undone.
              </p>
              <p>
                File: <code className="text-xs font-mono bg-muted px-1 rounded">
                  {restoreLog?.filePath?.split("/").pop()}
                </code>
              </p>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700 text-white"
              onClick={() => restoreId && restoreMutation.mutate(restoreId)}
              disabled={restoreMutation.isPending}
            >
              {restoreMutation.isPending ? (
                <><Loader2 className="w-4 h-4 animate-spin mr-2" />Restoring...</>
              ) : (
                "Yes, Restore Database"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

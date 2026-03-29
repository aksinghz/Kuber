import { useState, useRef } from "react";
import { useApp } from "@/context/AppContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  useGetInventory, useAdjustStock, useAddOpeningStock, useReceivePurchaseOrder,
  useTransferStock, useGetStockMovements, useGetProductCosting,
  useGetProductSerials, useCreateProductSerial, useUpdateProductSerial,
  useDeleteProductSerial, useBulkImportSerials, useGetProducts,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  Package, ArrowDownToLine, ArrowUpDown, BarChart3, RefreshCw,
  List, History, Plus, Pencil, Trash2, Upload, Search,
  AlertTriangle, TrendingUp, TrendingDown, Info, Hash,
  PackageCheck, ChevronRight, X
} from "lucide-react";

const MOVEMENT_TYPE_LABELS: Record<string, { label: string; color: string; icon: any; dir: "in" | "out" | "neutral" }> = {
  opening_stock:    { label: "Opening Stock",    color: "bg-blue-100 text-blue-800",    icon: PackageCheck, dir: "in" },
  purchase_receive: { label: "Purchase Received", color: "bg-green-100 text-green-800",  icon: ArrowDownToLine, dir: "in" },
  sale:             { label: "Sale",              color: "bg-orange-100 text-orange-800", icon: ArrowUpDown, dir: "out" },
  transfer_in:      { label: "Transfer In",       color: "bg-purple-100 text-purple-800", icon: ArrowDownToLine, dir: "in" },
  transfer_out:     { label: "Transfer Out",      color: "bg-purple-100 text-purple-800", icon: ArrowUpDown, dir: "out" },
  adjustment:       { label: "Adjustment",        color: "bg-gray-100 text-gray-800",    icon: RefreshCw, dir: "neutral" },
  return:           { label: "Return",            color: "bg-teal-100 text-teal-800",    icon: RefreshCw, dir: "in" },
};

const SERIAL_STATUS_COLORS: Record<string, string> = {
  available: "bg-green-100 text-green-800",
  sold: "bg-gray-100 text-gray-600",
  damaged: "bg-red-100 text-red-800",
  returned: "bg-blue-100 text-blue-800",
  in_repair: "bg-yellow-100 text-yellow-800",
};

const MAIN_TABS = [
  { value: "stock-list",    label: "Stock List",          icon: List },
  { value: "movements",     label: "Product Movement",    icon: History },
  { value: "adjustments",   label: "Stock Adjustments",   icon: RefreshCw },
  { value: "opening-stock", label: "Opening Stock",       icon: PackageCheck },
  { value: "receive-po",    label: "Receive PO",          icon: ArrowDownToLine },
  { value: "costing",       label: "Product Costing",     icon: BarChart3 },
  { value: "transfers",     label: "Transfers",           icon: ArrowUpDown },
  { value: "serials",       label: "Product Serials",     icon: Hash },
];

function fmt(n: number) {
  return `₹${n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

// ─── STOCK LIST ────────────────────────────────────────────────────────────────

function StockList({ companyId, onProductInfo }: { companyId: number; onProductInfo: (item: any) => void }) {
  const [search, setSearch] = useState("");
  const { data: inventory = [] } = useGetInventory(companyId);

  const filtered = (inventory as any[]).filter(i =>
    !search || i.productName.toLowerCase().includes(search.toLowerCase()) || (i.sku ?? "").toLowerCase().includes(search.toLowerCase())
  );

  const totalValue = (inventory as any[]).reduce((s, i) => s + i.stockValue, 0);
  const lowStock = (inventory as any[]).filter((i: any) => i.isLowStock).length;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-blue-50 border border-blue-100 rounded-xl p-4">
          <p className="text-xs text-blue-600 font-medium">Total Products</p>
          <p className="text-2xl font-bold text-blue-800">{(inventory as any[]).length}</p>
        </div>
        <div className="bg-green-50 border border-green-100 rounded-xl p-4">
          <p className="text-xs text-green-600 font-medium">Total Stock Value</p>
          <p className="text-xl font-bold text-green-800">{fmt(totalValue)}</p>
        </div>
        <div className="bg-red-50 border border-red-100 rounded-xl p-4">
          <p className="text-xs text-red-600 font-medium">Low Stock Alerts</p>
          <p className="text-2xl font-bold text-red-800">{lowStock}</p>
        </div>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search product or SKU..." className="pl-9" />
      </div>

      <div className="border rounded-xl overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-gray-50">
              <TableHead>Product</TableHead>
              <TableHead>SKU</TableHead>
              <TableHead>Type</TableHead>
              <TableHead className="text-right">In Stock</TableHead>
              <TableHead>Unit</TableHead>
              <TableHead className="text-right">Alert Qty</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Avg. Cost</TableHead>
              <TableHead className="text-right">Sell Price</TableHead>
              <TableHead className="text-right">Stock Value</TableHead>
              <TableHead className="text-center">Info</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={11} className="text-center py-10 text-gray-400">
                  <Package className="w-8 h-8 mx-auto mb-2 opacity-20" />
                  No products in inventory
                </TableCell>
              </TableRow>
            ) : filtered.map((item: any) => (
              <TableRow key={item.productId} className="hover:bg-gray-50">
                <TableCell>
                  <div className="flex items-center gap-2">
                    {item.imageUrl ? (
                      <img src={item.imageUrl} alt={item.productName} className="w-8 h-8 rounded object-cover border" />
                    ) : null}
                    <span className="font-medium text-sm">{item.productName}</span>
                  </div>
                </TableCell>
                <TableCell className="text-xs font-mono text-gray-500">{item.sku ?? "—"}</TableCell>
                <TableCell className="text-xs capitalize text-gray-500">{item.productType ?? "single"}</TableCell>
                <TableCell className="text-right font-bold text-lg">
                  <span className={item.isLowStock ? "text-red-600" : "text-gray-900"}>{item.currentStock}</span>
                </TableCell>
                <TableCell className="text-sm">{item.unit}</TableCell>
                <TableCell className="text-right text-sm text-gray-500">{item.alertQuantity ?? "—"}</TableCell>
                <TableCell>
                  {item.isLowStock ? (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-red-100 text-red-700 font-medium flex items-center gap-1 w-fit">
                      <AlertTriangle className="w-3 h-3" /> Low Stock
                    </span>
                  ) : item.currentStock === 0 ? (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 font-medium w-fit block">Out of Stock</span>
                  ) : (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-green-100 text-green-700 font-medium w-fit block">In Stock</span>
                  )}
                </TableCell>
                <TableCell className="text-right text-sm text-gray-600">{fmt(item.purchasePrice)}</TableCell>
                <TableCell className="text-right text-sm font-semibold text-green-700">{fmt(item.sellingPrice)}</TableCell>
                <TableCell className="text-right text-sm font-semibold">{fmt(item.stockValue)}</TableCell>
                <TableCell className="text-center">
                  <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => onProductInfo(item)}>
                    <Info className="w-4 h-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

// ─── PRODUCT MOVEMENT ─────────────────────────────────────────────────────────

function MovementLog({ companyId }: { companyId: number }) {
  const [productFilter, setProductFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const { data: movements = [] } = useGetStockMovements(companyId, {});
  const { data: products = [] } = useGetProducts(companyId, {});

  const filtered = (movements as any[]).filter(m => {
    if (productFilter && m.productId !== parseInt(productFilter)) return false;
    if (typeFilter && m.movementType !== typeFilter) return false;
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="flex gap-3 flex-wrap">
        <Select value={productFilter} onValueChange={setProductFilter}>
          <SelectTrigger className="w-64"><SelectValue placeholder="All Products" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Products</SelectItem>
            {(products as any[]).map((p: any) => <SelectItem key={p.id} value={p.id.toString()}>{p.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-52"><SelectValue placeholder="All Movement Types" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            {Object.entries(MOVEMENT_TYPE_LABELS).map(([k, v]) => (
              <SelectItem key={k} value={k}>{v.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        {(productFilter || typeFilter) && (
          <Button variant="ghost" size="sm" onClick={() => { setProductFilter(""); setTypeFilter(""); }}>
            <X className="w-4 h-4 mr-1" /> Clear
          </Button>
        )}
      </div>

      <div className="border rounded-xl overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-gray-50">
              <TableHead>Date & Time</TableHead>
              <TableHead>Product</TableHead>
              <TableHead>Type</TableHead>
              <TableHead className="text-right">Qty (In)</TableHead>
              <TableHead className="text-right">Qty (Out)</TableHead>
              <TableHead className="text-right">Rate</TableHead>
              <TableHead>Reference</TableHead>
              <TableHead>Notes</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-10 text-gray-400">
                  <History className="w-8 h-8 mx-auto mb-2 opacity-20" />
                  No movement records found
                </TableCell>
              </TableRow>
            ) : filtered.map((m: any) => {
              const info = MOVEMENT_TYPE_LABELS[m.movementType] ?? { label: m.movementType, color: "bg-gray-100 text-gray-600", dir: "neutral" };
              const isIn = m.quantity > 0;
              return (
                <TableRow key={m.id} className="hover:bg-gray-50">
                  <TableCell className="text-xs text-gray-500 whitespace-nowrap">
                    {new Date(m.createdAt).toLocaleString("en-IN", { dateStyle: "short", timeStyle: "short" })}
                  </TableCell>
                  <TableCell>
                    <div>
                      <p className="text-sm font-medium">{m.productName}</p>
                      {m.sku && <p className="text-xs text-gray-400 font-mono">{m.sku}</p>}
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className={cn("text-xs px-2 py-0.5 rounded-full font-medium", info.color)}>{info.label}</span>
                  </TableCell>
                  <TableCell className="text-right text-sm font-semibold text-green-700">
                    {isIn ? `+${Math.abs(m.quantity)} ${m.unit ?? ""}` : "—"}
                  </TableCell>
                  <TableCell className="text-right text-sm font-semibold text-red-600">
                    {!isIn ? `-${Math.abs(m.quantity)} ${m.unit ?? ""}` : "—"}
                  </TableCell>
                  <TableCell className="text-right text-sm text-gray-600">
                    {m.rate ? fmt(m.rate) : "—"}
                  </TableCell>
                  <TableCell className="text-xs text-gray-500">
                    {m.referenceType ? `${m.referenceType}${m.referenceId ? ` #${m.referenceId}` : ""}` : "—"}
                  </TableCell>
                  <TableCell className="text-xs text-gray-500 max-w-32 truncate">{m.notes ?? "—"}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
      <p className="text-xs text-gray-400">{filtered.length} records</p>
    </div>
  );
}

// ─── ADJUSTMENTS ──────────────────────────────────────────────────────────────

function Adjustments({ companyId }: { companyId: number }) {
  const { toast } = useToast();
  const qc = useQueryClient();
  const { data: inventory = [] } = useGetInventory(companyId);
  const adjust = useAdjustStock();
  const [form, setForm] = useState({ productId: "", quantity: "", type: "add", reason: "" });
  const [saving, setSaving] = useState(false);

  const selected = (inventory as any[]).find((i: any) => i.productId === parseInt(form.productId));

  async function handleSubmit() {
    if (!form.productId || !form.quantity) return toast({ title: "Fill all fields", variant: "destructive" });
    setSaving(true);
    try {
      await adjust.mutateAsync({
        companyId,
        data: {
          productId: parseInt(form.productId),
          quantity: parseFloat(form.quantity),
          type: form.type as any,
          reason: form.reason,
        }
      });
      qc.invalidateQueries({ queryKey: [`/companies/${companyId}/inventory`] });
      qc.invalidateQueries({ queryKey: [`/companies/${companyId}/stock-movements`] });
      toast({ title: "Stock adjusted successfully" });
      setForm({ productId: "", quantity: "", type: "add", reason: "" });
    } catch {
      toast({ title: "Failed to adjust stock", variant: "destructive" });
    } finally { setSaving(false); }
  }

  return (
    <div className="space-y-6 max-w-xl">
      <div className="bg-gray-50 rounded-xl border p-5 space-y-4">
        <h3 className="font-semibold text-gray-800">Manual Stock Adjustment</h3>

        <div>
          <Label>Select Product *</Label>
          <Select value={form.productId} onValueChange={v => setForm(f => ({ ...f, productId: v }))}>
            <SelectTrigger className="mt-1"><SelectValue placeholder="Choose product" /></SelectTrigger>
            <SelectContent>
              {(inventory as any[]).map((i: any) => (
                <SelectItem key={i.productId} value={i.productId.toString()}>
                  {i.productName} — {i.currentStock} {i.unit} in stock
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {selected && (
          <div className="bg-white border rounded-lg p-3 flex gap-6 text-sm">
            <div><span className="text-gray-500">Current Stock:</span> <strong>{selected.currentStock} {selected.unit}</strong></div>
            <div><span className="text-gray-500">Alert Qty:</span> <strong>{selected.alertQuantity ?? "—"}</strong></div>
            <div><span className="text-gray-500">Value:</span> <strong>{fmt(selected.stockValue)}</strong></div>
          </div>
        )}

        <div>
          <Label>Adjustment Type *</Label>
          <div className="grid grid-cols-3 gap-2 mt-1">
            {[
              { value: "add", label: "Add Stock", desc: "Receive / Found" },
              { value: "subtract", label: "Deduct Stock", desc: "Damage / Loss" },
              { value: "set", label: "Set Exact", desc: "Physical Count" },
            ].map(t => (
              <button
                key={t.value}
                type="button"
                onClick={() => setForm(f => ({ ...f, type: t.value }))}
                className={cn(
                  "p-3 rounded-lg border-2 text-left text-sm transition-all",
                  form.type === t.value ? "border-blue-600 bg-blue-50" : "border-gray-200 hover:border-gray-300"
                )}
              >
                <div className="font-medium text-gray-800">{t.label}</div>
                <div className="text-xs text-gray-500 mt-0.5">{t.desc}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label>Quantity *</Label>
            <Input type="number" step="0.001" min="0" value={form.quantity}
              onChange={e => setForm(f => ({ ...f, quantity: e.target.value }))}
              placeholder={form.type === "set" ? "Exact count" : "Amount to adjust"}
              className="mt-1" />
          </div>
          <div>
            <Label>Reason / Notes</Label>
            <Input value={form.reason} onChange={e => setForm(f => ({ ...f, reason: e.target.value }))}
              placeholder="e.g. Damaged during transit" className="mt-1" />
          </div>
        </div>

        <Button onClick={handleSubmit} disabled={saving || !form.productId || !form.quantity} className="w-full">
          <RefreshCw className="w-4 h-4 mr-2" /> Apply Adjustment
        </Button>
      </div>

      {/* Recent adjustments */}
      <RecentAdjustments companyId={companyId} />
    </div>
  );
}

function RecentAdjustments({ companyId }: { companyId: number }) {
  const { data: movements = [] } = useGetStockMovements(companyId, { movementType: "adjustment" });
  const recent = (movements as any[]).slice(0, 10);

  if (recent.length === 0) return null;

  return (
    <div>
      <h4 className="text-sm font-semibold text-gray-700 mb-3">Recent Adjustments</h4>
      <div className="border rounded-xl divide-y">
        {recent.map((m: any) => (
          <div key={m.id} className="flex items-center gap-4 px-4 py-3">
            <div className="flex-1">
              <p className="text-sm font-medium">{m.productName}</p>
              <p className="text-xs text-gray-400">{m.notes}</p>
            </div>
            <span className={cn("text-sm font-bold", m.quantity > 0 ? "text-green-600" : "text-red-600")}>
              {m.quantity > 0 ? "+" : ""}{m.quantity} {m.unit}
            </span>
            <span className="text-xs text-gray-400">
              {new Date(m.createdAt).toLocaleDateString("en-IN")}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── OPENING STOCK ─────────────────────────────────────────────────────────────

function OpeningStock({ companyId }: { companyId: number }) {
  const { toast } = useToast();
  const qc = useQueryClient();
  const { data: products = [] } = useGetProducts(companyId, {});
  const addOpening = useAddOpeningStock();
  const [rows, setRows] = useState<{ productId: string; quantity: string; rate: string; notes: string }[]>([
    { productId: "", quantity: "", rate: "", notes: "" }
  ]);
  const [saving, setSaving] = useState(false);

  const addRow = () => setRows(r => [...r, { productId: "", quantity: "", rate: "", notes: "" }]);
  const removeRow = (i: number) => setRows(r => r.filter((_, idx) => idx !== i));
  const updateRow = (i: number, k: string, v: string) => setRows(r => r.map((row, idx) => idx === i ? { ...row, [k]: v } : row));

  async function handleSubmit() {
    const valid = rows.filter(r => r.productId && r.quantity && r.rate);
    if (valid.length === 0) return toast({ title: "Add at least one product with quantity and rate", variant: "destructive" });
    setSaving(true);
    try {
      await addOpening.mutateAsync({
        companyId,
        data: {
          items: valid.map(r => ({
            productId: parseInt(r.productId),
            quantity: parseFloat(r.quantity),
            rate: parseFloat(r.rate),
            notes: r.notes || undefined,
          }))
        }
      });
      qc.invalidateQueries({ queryKey: [`/companies/${companyId}/inventory`] });
      qc.invalidateQueries({ queryKey: [`/companies/${companyId}/stock-movements`] });
      toast({ title: `Opening stock added for ${valid.length} product(s)` });
      setRows([{ productId: "", quantity: "", rate: "", notes: "" }]);
    } catch {
      toast({ title: "Failed to add opening stock", variant: "destructive" });
    } finally { setSaving(false); }
  }

  return (
    <div className="space-y-4">
      <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 text-sm text-blue-800">
        <strong>Opening Stock</strong> — Use this to enter the initial stock quantity when starting to use KUBER. Each entry creates a stock movement record for traceability.
      </div>

      <div className="border rounded-xl overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-gray-50">
              <TableHead className="w-64">Product *</TableHead>
              <TableHead className="w-32">Quantity *</TableHead>
              <TableHead className="w-36">Purchase Rate *</TableHead>
              <TableHead>Notes</TableHead>
              <TableHead className="w-10"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row, i) => (
              <TableRow key={i}>
                <TableCell>
                  <Select value={row.productId} onValueChange={v => updateRow(i, "productId", v)}>
                    <SelectTrigger className="h-8 text-sm"><SelectValue placeholder="Select product" /></SelectTrigger>
                    <SelectContent>
                      {(products as any[]).map((p: any) => <SelectItem key={p.id} value={p.id.toString()}>{p.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </TableCell>
                <TableCell>
                  <Input type="number" step="0.001" min="0" value={row.quantity}
                    onChange={e => updateRow(i, "quantity", e.target.value)} className="h-8 text-sm" placeholder="0" />
                </TableCell>
                <TableCell>
                  <Input type="number" step="0.01" min="0" value={row.rate}
                    onChange={e => updateRow(i, "rate", e.target.value)} className="h-8 text-sm" placeholder="₹0.00" />
                </TableCell>
                <TableCell>
                  <Input value={row.notes} onChange={e => updateRow(i, "notes", e.target.value)}
                    className="h-8 text-sm" placeholder="Optional note" />
                </TableCell>
                <TableCell>
                  {rows.length > 1 && (
                    <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-red-400" onClick={() => removeRow(i)}>
                      <X className="w-3.5 h-3.5" />
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <div className="flex gap-3">
        <Button variant="outline" onClick={addRow}>
          <Plus className="w-4 h-4 mr-1" /> Add Row
        </Button>
        <Button onClick={handleSubmit} disabled={saving}>
          <PackageCheck className="w-4 h-4 mr-2" /> Save Opening Stock
        </Button>
      </div>
    </div>
  );
}

// ─── RECEIVE PO ───────────────────────────────────────────────────────────────

function ReceivePO({ companyId }: { companyId: number }) {
  const { toast } = useToast();
  const qc = useQueryClient();
  const { data: products = [] } = useGetProducts(companyId, {});
  const receivePO = useReceivePurchaseOrder();
  const [rows, setRows] = useState([{ productId: "", quantity: "", rate: "", notes: "" }]);
  const [poRef, setPoRef] = useState("");
  const [saving, setSaving] = useState(false);

  const addRow = () => setRows(r => [...r, { productId: "", quantity: "", rate: "", notes: "" }]);
  const removeRow = (i: number) => setRows(r => r.filter((_, idx) => idx !== i));
  const updateRow = (i: number, k: string, v: string) => setRows(r => r.map((row, idx) => idx === i ? { ...row, [k]: v } : row));

  async function handleSubmit() {
    const valid = rows.filter(r => r.productId && r.quantity);
    if (valid.length === 0) return toast({ title: "Add at least one product", variant: "destructive" });
    setSaving(true);
    try {
      await receivePO.mutateAsync({
        companyId,
        data: {
          purchaseId: poRef ? parseInt(poRef) : null,
          notes: poRef ? `PO #${poRef}` : "Manual receive",
          items: valid.map(r => ({
            productId: parseInt(r.productId),
            quantity: parseFloat(r.quantity),
            rate: parseFloat(r.rate) || 0,
            notes: r.notes || undefined,
          }))
        }
      });
      qc.invalidateQueries({ queryKey: [`/companies/${companyId}/inventory`] });
      qc.invalidateQueries({ queryKey: [`/companies/${companyId}/stock-movements`] });
      toast({ title: "Goods received and stock updated" });
      setRows([{ productId: "", quantity: "", rate: "", notes: "" }]);
      setPoRef("");
    } catch {
      toast({ title: "Failed to receive PO", variant: "destructive" });
    } finally { setSaving(false); }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Label className="whitespace-nowrap">PO Reference #</Label>
        <Input value={poRef} onChange={e => setPoRef(e.target.value)} placeholder="Optional PO number" className="w-48" />
      </div>

      <div className="border rounded-xl overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-gray-50">
              <TableHead className="w-64">Product *</TableHead>
              <TableHead className="w-32">Qty Received *</TableHead>
              <TableHead className="w-36">Purchase Rate</TableHead>
              <TableHead>Notes</TableHead>
              <TableHead className="w-10"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row, i) => (
              <TableRow key={i}>
                <TableCell>
                  <Select value={row.productId} onValueChange={v => updateRow(i, "productId", v)}>
                    <SelectTrigger className="h-8 text-sm"><SelectValue placeholder="Select product" /></SelectTrigger>
                    <SelectContent>
                      {(products as any[]).map((p: any) => <SelectItem key={p.id} value={p.id.toString()}>{p.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </TableCell>
                <TableCell>
                  <Input type="number" step="0.001" min="0" value={row.quantity}
                    onChange={e => updateRow(i, "quantity", e.target.value)} className="h-8 text-sm" placeholder="0" />
                </TableCell>
                <TableCell>
                  <Input type="number" step="0.01" min="0" value={row.rate}
                    onChange={e => updateRow(i, "rate", e.target.value)} className="h-8 text-sm" placeholder="₹0.00" />
                </TableCell>
                <TableCell>
                  <Input value={row.notes} onChange={e => updateRow(i, "notes", e.target.value)}
                    className="h-8 text-sm" placeholder="Batch/lot note" />
                </TableCell>
                <TableCell>
                  {rows.length > 1 && (
                    <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-red-400" onClick={() => removeRow(i)}>
                      <X className="w-3.5 h-3.5" />
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <div className="flex gap-3">
        <Button variant="outline" onClick={addRow}><Plus className="w-4 h-4 mr-1" /> Add Row</Button>
        <Button onClick={handleSubmit} disabled={saving}>
          <ArrowDownToLine className="w-4 h-4 mr-2" /> Receive Goods
        </Button>
      </div>
    </div>
  );
}

// ─── PRODUCT COSTING ─────────────────────────────────────────────────────────

function ProductCostingTab({ companyId }: { companyId: number }) {
  const { data: costing = [] } = useGetProductCosting(companyId);

  const totals = (costing as any[]).reduce((acc: any, c: any) => ({
    cogs: acc.cogs + c.cogs,
    revenue: acc.revenue + c.revenue,
    profit: acc.profit + c.grossProfit,
    stockValue: acc.stockValue + c.stockValue,
  }), { cogs: 0, revenue: 0, profit: 0, stockValue: 0 });

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-4 gap-4">
        {[
          { label: "Total Revenue", value: fmt(totals.revenue), color: "text-blue-700", bg: "bg-blue-50 border-blue-100" },
          { label: "Total COGS", value: fmt(totals.cogs), color: "text-orange-700", bg: "bg-orange-50 border-orange-100" },
          { label: "Gross Profit", value: fmt(totals.profit), color: totals.profit >= 0 ? "text-green-700" : "text-red-700", bg: "bg-green-50 border-green-100" },
          { label: "Stock Value", value: fmt(totals.stockValue), color: "text-purple-700", bg: "bg-purple-50 border-purple-100" },
        ].map(s => (
          <div key={s.label} className={cn("rounded-xl p-4 border", s.bg)}>
            <p className="text-xs font-medium text-gray-600">{s.label}</p>
            <p className={cn("text-lg font-bold mt-0.5", s.color)}>{s.value}</p>
          </div>
        ))}
      </div>

      <div className="border rounded-xl overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-gray-50">
              <TableHead>Product</TableHead>
              <TableHead>SKU</TableHead>
              <TableHead className="text-right">Cost Price</TableHead>
              <TableHead className="text-right">Sell Price</TableHead>
              <TableHead className="text-right">In Stock</TableHead>
              <TableHead className="text-right">Received</TableHead>
              <TableHead className="text-right">Sold</TableHead>
              <TableHead className="text-right">COGS</TableHead>
              <TableHead className="text-right">Revenue</TableHead>
              <TableHead className="text-right">Gross Profit</TableHead>
              <TableHead className="text-right">Margin%</TableHead>
              <TableHead className="text-right">Stock Value</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(costing as any[]).length === 0 ? (
              <TableRow>
                <TableCell colSpan={12} className="text-center py-10 text-gray-400">No costing data available</TableCell>
              </TableRow>
            ) : (costing as any[]).map((c: any) => (
              <TableRow key={c.productId} className="hover:bg-gray-50">
                <TableCell className="font-medium text-sm">{c.productName}</TableCell>
                <TableCell className="text-xs font-mono text-gray-500">{c.sku ?? "—"}</TableCell>
                <TableCell className="text-right text-sm">{fmt(c.purchasePrice)}</TableCell>
                <TableCell className="text-right text-sm">{fmt(c.sellingPrice)}</TableCell>
                <TableCell className="text-right font-bold">{c.currentStock} <span className="text-xs font-normal text-gray-400">{c.unit}</span></TableCell>
                <TableCell className="text-right text-sm text-green-700">+{c.totalReceived}</TableCell>
                <TableCell className="text-right text-sm text-red-600">-{c.totalSold}</TableCell>
                <TableCell className="text-right text-sm">{fmt(c.cogs)}</TableCell>
                <TableCell className="text-right text-sm text-blue-700">{fmt(c.revenue)}</TableCell>
                <TableCell className="text-right text-sm font-semibold">
                  <span className={c.grossProfit >= 0 ? "text-green-700" : "text-red-600"}>
                    {c.grossProfit >= 0 ? "+" : ""}{fmt(c.grossProfit)}
                  </span>
                </TableCell>
                <TableCell className="text-right text-sm">
                  <span className={cn("font-semibold", c.grossMargin >= 20 ? "text-green-600" : c.grossMargin >= 0 ? "text-amber-600" : "text-red-600")}>
                    {c.grossMargin.toFixed(1)}%
                  </span>
                </TableCell>
                <TableCell className="text-right text-sm font-semibold text-purple-700">{fmt(c.stockValue)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

// ─── TRANSFERS ────────────────────────────────────────────────────────────────

function Transfers({ companyId }: { companyId: number }) {
  const { toast } = useToast();
  const qc = useQueryClient();
  const { data: inventory = [] } = useGetInventory(companyId);
  const transfer = useTransferStock();
  const [form, setForm] = useState({ fromProductId: "", toProductId: "", quantity: "", notes: "" });
  const [saving, setSaving] = useState(false);

  const fromProduct = (inventory as any[]).find((i: any) => i.productId === parseInt(form.fromProductId));
  const toProduct = (inventory as any[]).find((i: any) => i.productId === parseInt(form.toProductId));

  async function handleSubmit() {
    if (!form.fromProductId || !form.toProductId || !form.quantity) {
      return toast({ title: "Fill all required fields", variant: "destructive" });
    }
    if (form.fromProductId === form.toProductId) {
      return toast({ title: "Cannot transfer to the same product", variant: "destructive" });
    }
    setSaving(true);
    try {
      await transfer.mutateAsync({
        companyId,
        data: {
          fromProductId: parseInt(form.fromProductId),
          toProductId: parseInt(form.toProductId),
          quantity: parseFloat(form.quantity),
          notes: form.notes || null,
        }
      });
      qc.invalidateQueries({ queryKey: [`/companies/${companyId}/inventory`] });
      qc.invalidateQueries({ queryKey: [`/companies/${companyId}/stock-movements`] });
      toast({ title: "Stock transferred successfully" });
      setForm({ fromProductId: "", toProductId: "", quantity: "", notes: "" });
    } catch (e: any) {
      toast({ title: e?.message ?? "Transfer failed", variant: "destructive" });
    } finally { setSaving(false); }
  }

  return (
    <div className="max-w-xl space-y-4">
      <div className="bg-amber-50 border border-amber-100 rounded-xl p-4 text-sm text-amber-800">
        <strong>Stock Transfer</strong> — Move stock from one product to another. Useful for product re-classification or packaging changes.
      </div>

      <div className="bg-white border rounded-xl p-5 space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label>From Product *</Label>
            <Select value={form.fromProductId} onValueChange={v => setForm(f => ({ ...f, fromProductId: v }))}>
              <SelectTrigger className="mt-1"><SelectValue placeholder="Select source" /></SelectTrigger>
              <SelectContent>
                {(inventory as any[]).filter((i: any) => i.productId !== parseInt(form.toProductId)).map((i: any) => (
                  <SelectItem key={i.productId} value={i.productId.toString()}>
                    {i.productName} ({i.currentStock} {i.unit})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {fromProduct && (
              <p className="text-xs text-gray-400 mt-1">Available: {fromProduct.currentStock} {fromProduct.unit}</p>
            )}
          </div>

          <div>
            <Label>To Product *</Label>
            <Select value={form.toProductId} onValueChange={v => setForm(f => ({ ...f, toProductId: v }))}>
              <SelectTrigger className="mt-1"><SelectValue placeholder="Select destination" /></SelectTrigger>
              <SelectContent>
                {(inventory as any[]).filter((i: any) => i.productId !== parseInt(form.fromProductId)).map((i: any) => (
                  <SelectItem key={i.productId} value={i.productId.toString()}>
                    {i.productName} ({i.currentStock} {i.unit})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {toProduct && (
              <p className="text-xs text-gray-400 mt-1">Current: {toProduct.currentStock} {toProduct.unit}</p>
            )}
          </div>
        </div>

        {form.fromProductId && form.toProductId && (
          <div className="flex items-center gap-3 bg-gray-50 rounded-lg p-3 text-sm">
            <span className="font-medium">{fromProduct?.productName}</span>
            <ChevronRight className="w-4 h-4 text-gray-400" />
            <span className="font-medium">{toProduct?.productName}</span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label>Quantity *</Label>
            <Input type="number" step="0.001" min="0.001" value={form.quantity}
              onChange={e => setForm(f => ({ ...f, quantity: e.target.value }))}
              placeholder="Units to transfer" className="mt-1" />
          </div>
          <div>
            <Label>Notes</Label>
            <Input value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
              placeholder="Reason for transfer" className="mt-1" />
          </div>
        </div>

        <Button onClick={handleSubmit} disabled={saving} className="w-full">
          <ArrowUpDown className="w-4 h-4 mr-2" /> Transfer Stock
        </Button>
      </div>

      {/* Recent transfers */}
      <RecentTransfers companyId={companyId} />
    </div>
  );
}

function RecentTransfers({ companyId }: { companyId: number }) {
  const { data: movements = [] } = useGetStockMovements(companyId, { movementType: "transfer_out" });
  const recent = (movements as any[]).slice(0, 8);
  if (recent.length === 0) return null;
  return (
    <div>
      <h4 className="text-sm font-semibold text-gray-700 mb-3">Recent Transfers</h4>
      <div className="border rounded-xl divide-y">
        {recent.map((m: any) => (
          <div key={m.id} className="flex items-center gap-4 px-4 py-3 text-sm">
            <div className="flex-1">
              <span className="font-medium">{m.productName}</span>
              <span className="text-gray-400"> → </span>
              <span className="text-gray-500">{m.notes}</span>
            </div>
            <span className="font-bold text-orange-600">{Math.abs(m.quantity)} {m.unit}</span>
            <span className="text-xs text-gray-400">{new Date(m.createdAt).toLocaleDateString("en-IN")}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── PRODUCT SERIALS ─────────────────────────────────────────────────────────

function ProductSerials({ companyId }: { companyId: number }) {
  const { toast } = useToast();
  const qc = useQueryClient();
  const { data: products = [] } = useGetProducts(companyId, {});
  const { data: serials = [] } = useGetProductSerials(companyId, {});
  const createSerial = useCreateProductSerial();
  const updateSerial = useUpdateProductSerial();
  const deleteSerial = useDeleteProductSerial();
  const bulkImport = useBulkImportSerials();

  const [tab, setTab] = useState<"list" | "add" | "import">("list");
  const [productFilter, setProductFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [addForm, setAddForm] = useState({ productId: "", serialNumber: "", imei: "", notes: "", warrantyExpiry: "" });
  const [importProductId, setImportProductId] = useState("");
  const [importText, setImportText] = useState("");
  const [saving, setSaving] = useState(false);

  const filtered = (serials as any[]).filter(s => {
    if (productFilter && productFilter !== "all" && s.productId !== parseInt(productFilter)) return false;
    if (statusFilter && statusFilter !== "all" && s.status !== statusFilter) return false;
    return true;
  });

  async function handleAddSerial() {
    if (!addForm.productId || !addForm.serialNumber) return toast({ title: "Product and serial number required", variant: "destructive" });
    setSaving(true);
    try {
      await createSerial.mutateAsync({
        companyId,
        data: {
          productId: parseInt(addForm.productId),
          serialNumber: addForm.serialNumber,
          imei: addForm.imei || null,
          notes: addForm.notes || null,
          warrantyExpiry: addForm.warrantyExpiry || null,
        }
      });
      qc.invalidateQueries({ queryKey: [`/companies/${companyId}/product-serials`] });
      toast({ title: "Serial number added" });
      setAddForm({ productId: "", serialNumber: "", imei: "", notes: "", warrantyExpiry: "" });
    } catch {
      toast({ title: "Failed to add serial", variant: "destructive" });
    } finally { setSaving(false); }
  }

  async function handleBulkImport() {
    if (!importProductId) return toast({ title: "Select a product", variant: "destructive" });
    const lines = importText.split("\n").map(l => l.trim()).filter(Boolean);
    if (lines.length === 0) return toast({ title: "Enter serial numbers, one per line", variant: "destructive" });
    setSaving(true);
    try {
      await bulkImport.mutateAsync({
        companyId,
        data: {
          productId: parseInt(importProductId),
          serials: lines.map(line => {
            const parts = line.split(",").map(p => p.trim());
            return { serialNumber: parts[0], imei: parts[1] || undefined };
          })
        }
      });
      qc.invalidateQueries({ queryKey: [`/companies/${companyId}/product-serials`] });
      toast({ title: `${lines.length} serial(s) imported successfully` });
      setImportText("");
      setTab("list");
    } catch {
      toast({ title: "Import failed", variant: "destructive" });
    } finally { setSaving(false); }
  }

  async function handleDelete(id: number) {
    try {
      await deleteSerial.mutateAsync({ companyId, serialId: id });
      qc.invalidateQueries({ queryKey: [`/companies/${companyId}/product-serials`] });
      toast({ title: "Deleted" });
    } catch {
      toast({ title: "Cannot delete", variant: "destructive" });
    }
  }

  const statusCounts = (serials as any[]).reduce((acc: any, s: any) => {
    acc[s.status] = (acc[s.status] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <div className="space-y-4">
      {/* Sub-tabs */}
      <div className="flex gap-2 border-b pb-3">
        {[
          { key: "list", label: "Serial List" },
          { key: "add", label: "Add Serial" },
          { key: "import", label: "Bulk Import" },
        ].map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key as any)}
            className={cn(
              "px-4 py-1.5 text-sm rounded-lg font-medium transition-all",
              tab === t.key ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "list" && (
        <div className="space-y-4">
          {/* Stats */}
          <div className="flex gap-3 flex-wrap">
            {Object.entries(statusCounts).map(([status, count]) => (
              <div key={status} className={cn("px-3 py-1.5 rounded-lg text-xs font-medium border", SERIAL_STATUS_COLORS[status] ?? "bg-gray-100 text-gray-600")}>
                {status.replace("_", " ").toUpperCase()}: {count as number}
              </div>
            ))}
          </div>

          {/* Filters */}
          <div className="flex gap-3">
            <Select value={productFilter} onValueChange={setProductFilter}>
              <SelectTrigger className="w-56"><SelectValue placeholder="All Products" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Products</SelectItem>
                {(products as any[]).map((p: any) => <SelectItem key={p.id} value={p.id.toString()}>{p.name}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-40"><SelectValue placeholder="All Status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                {["available", "sold", "damaged", "returned", "in_repair"].map(s => (
                  <SelectItem key={s} value={s}>{s.replace("_", " ")}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Serial table */}
          <div className="border rounded-xl overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead>Product</TableHead>
                  <TableHead>Serial Number</TableHead>
                  <TableHead>IMEI</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Warranty Expiry</TableHead>
                  <TableHead>Notes</TableHead>
                  <TableHead>Added On</TableHead>
                  <TableHead className="w-16">Del</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-10 text-gray-400">
                      <Hash className="w-8 h-8 mx-auto mb-2 opacity-20" />
                      No serial numbers recorded
                    </TableCell>
                  </TableRow>
                ) : filtered.map((s: any) => (
                  <TableRow key={s.id} className="hover:bg-gray-50">
                    <TableCell className="text-sm font-medium">{s.productName}</TableCell>
                    <TableCell className="text-sm font-mono text-blue-700">{s.serialNumber}</TableCell>
                    <TableCell className="text-xs font-mono text-gray-500">{s.imei ?? "—"}</TableCell>
                    <TableCell>
                      <span className={cn("text-xs px-2 py-0.5 rounded-full font-medium", SERIAL_STATUS_COLORS[s.status] ?? "bg-gray-100 text-gray-600")}>
                        {s.status.replace("_", " ")}
                      </span>
                    </TableCell>
                    <TableCell className="text-xs text-gray-500">
                      {s.warrantyExpiry ? new Date(s.warrantyExpiry).toLocaleDateString("en-IN") : "—"}
                    </TableCell>
                    <TableCell className="text-xs text-gray-500 max-w-32 truncate">{s.notes ?? "—"}</TableCell>
                    <TableCell className="text-xs text-gray-400">{new Date(s.createdAt).toLocaleDateString("en-IN")}</TableCell>
                    <TableCell>
                      <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-red-500 hover:text-red-700" onClick={() => handleDelete(s.id)}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <p className="text-xs text-gray-400">{filtered.length} serial(s)</p>
        </div>
      )}

      {tab === "add" && (
        <div className="max-w-lg space-y-4 bg-white border rounded-xl p-5">
          <h3 className="font-semibold text-gray-800">Add Serial Number</h3>
          <div>
            <Label>Product *</Label>
            <Select value={addForm.productId} onValueChange={v => setAddForm(f => ({ ...f, productId: v }))}>
              <SelectTrigger className="mt-1"><SelectValue placeholder="Select product" /></SelectTrigger>
              <SelectContent>
                {(products as any[]).map((p: any) => <SelectItem key={p.id} value={p.id.toString()}>{p.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Serial Number *</Label>
              <Input value={addForm.serialNumber} onChange={e => setAddForm(f => ({ ...f, serialNumber: e.target.value }))}
                placeholder="S/N or Barcode" className="mt-1 font-mono" />
            </div>
            <div>
              <Label>IMEI (optional)</Label>
              <Input value={addForm.imei} onChange={e => setAddForm(f => ({ ...f, imei: e.target.value }))}
                placeholder="15-digit IMEI" className="mt-1 font-mono" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Warranty Expiry</Label>
              <Input type="date" value={addForm.warrantyExpiry} onChange={e => setAddForm(f => ({ ...f, warrantyExpiry: e.target.value }))}
                className="mt-1" />
            </div>
            <div>
              <Label>Notes</Label>
              <Input value={addForm.notes} onChange={e => setAddForm(f => ({ ...f, notes: e.target.value }))}
                placeholder="Optional" className="mt-1" />
            </div>
          </div>
          <Button onClick={handleAddSerial} disabled={saving} className="w-full">
            <Plus className="w-4 h-4 mr-2" /> Add Serial
          </Button>
        </div>
      )}

      {tab === "import" && (
        <div className="max-w-lg space-y-4 bg-white border rounded-xl p-5">
          <h3 className="font-semibold text-gray-800">Bulk Import Serial Numbers</h3>
          <div className="bg-blue-50 border border-blue-100 rounded-lg p-3 text-xs text-blue-800">
            Enter one serial number per line. For IMEI, use format: <code className="font-mono bg-white px-1 rounded">SN123,IMEI456</code>
          </div>
          <div>
            <Label>Product *</Label>
            <Select value={importProductId} onValueChange={setImportProductId}>
              <SelectTrigger className="mt-1"><SelectValue placeholder="Select product" /></SelectTrigger>
              <SelectContent>
                {(products as any[]).map((p: any) => <SelectItem key={p.id} value={p.id.toString()}>{p.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Serial Numbers (one per line)</Label>
            <Textarea
              value={importText}
              onChange={e => setImportText(e.target.value)}
              rows={10}
              placeholder={"SN001\nSN002,IMEI123456789012345\nSN003\n..."}
              className="mt-1 font-mono text-sm"
            />
            <p className="text-xs text-gray-400 mt-1">{importText.split("\n").filter(l => l.trim()).length} serial(s) detected</p>
          </div>
          <Button onClick={handleBulkImport} disabled={saving || !importProductId || !importText.trim()} className="w-full">
            <Upload className="w-4 h-4 mr-2" /> Import Serials
          </Button>
        </div>
      )}
    </div>
  );
}

// ─── PRODUCT INFO DIALOG ──────────────────────────────────────────────────────

function ProductInfoDialog({ item, onClose }: { item: any; onClose: () => void }) {
  const { activeCompanyId } = useApp();
  const { data: movements = [] } = useGetStockMovements(activeCompanyId!, { productId: item.productId });
  const recent = (movements as any[]).slice(0, 10);

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Info className="w-5 h-5 text-blue-600" />
            {item.productName} — Product Information
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-5">
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: "Current Stock", value: `${item.currentStock} ${item.unit}`, color: item.isLowStock ? "text-red-600" : "text-green-600" },
              { label: "Purchase Price", value: fmt(item.purchasePrice), color: "text-gray-800" },
              { label: "Selling Price", value: fmt(item.sellingPrice), color: "text-blue-700" },
              { label: "Min. Sell Price", value: item.minSellingPrice ? fmt(item.minSellingPrice) : "—", color: "text-amber-700" },
              { label: "GST Rate", value: `${item.gstRate}%`, color: "text-gray-800" },
              { label: "Stock Value", value: fmt(item.stockValue), color: "text-purple-700" },
            ].map(s => (
              <div key={s.label} className="bg-gray-50 rounded-lg p-3">
                <p className="text-xs text-gray-500">{s.label}</p>
                <p className={cn("text-base font-bold mt-0.5", s.color)}>{s.value}</p>
              </div>
            ))}
          </div>

          {item.description && (
            <div className="bg-gray-50 rounded-lg p-3">
              <p className="text-xs text-gray-500 mb-1">Description</p>
              <p className="text-sm text-gray-700">{item.description}</p>
            </div>
          )}

          <div>
            <h4 className="text-sm font-semibold text-gray-700 mb-2">Recent Movements</h4>
            {recent.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-4">No movements recorded yet</p>
            ) : (
              <div className="border rounded-lg divide-y">
                {recent.map((m: any) => {
                  const info = MOVEMENT_TYPE_LABELS[m.movementType] ?? { label: m.movementType, color: "bg-gray-100 text-gray-600" };
                  return (
                    <div key={m.id} className="flex items-center gap-3 px-3 py-2">
                      <span className={cn("text-xs px-2 py-0.5 rounded-full font-medium w-36 text-center", info.color)}>{info.label}</span>
                      <span className={cn("text-sm font-bold", m.quantity > 0 ? "text-green-600" : "text-red-600")}>
                        {m.quantity > 0 ? "+" : ""}{m.quantity} {item.unit}
                      </span>
                      <span className="flex-1 text-xs text-gray-400 truncate">{m.notes}</span>
                      <span className="text-xs text-gray-400 whitespace-nowrap">{new Date(m.createdAt).toLocaleDateString("en-IN")}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── MAIN PAGE ─────────────────────────────────────────────────────────────────

export default function Inventory() {
  const { activeCompanyId } = useApp();
  const companyId = activeCompanyId!;
  const [tab, setTab] = useState("stock-list");
  const [productInfoItem, setProductInfoItem] = useState<any>(null);

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Inventory Management</h1>
        <p className="text-gray-500 text-sm mt-1">Complete stock control — movements, adjustments, costing, and serial tracking</p>
      </div>

      {/* Main Tab Bar */}
      <div className="border-b overflow-x-auto">
        <div className="flex gap-0 min-w-max">
          {MAIN_TABS.map(t => {
            const Icon = t.icon;
            return (
              <button
                key={t.value}
                onClick={() => setTab(t.value)}
                className={cn(
                  "flex items-center gap-1.5 px-4 py-3 text-sm font-medium border-b-2 transition-all -mb-px whitespace-nowrap",
                  tab === t.value
                    ? "border-blue-600 text-blue-600 bg-blue-50/50"
                    : "border-transparent text-gray-500 hover:text-gray-700"
                )}
              >
                <Icon className="w-4 h-4" /> {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Content */}
      {tab === "stock-list" && (
        <StockList companyId={companyId} onProductInfo={setProductInfoItem} />
      )}
      {tab === "movements" && <MovementLog companyId={companyId} />}
      {tab === "adjustments" && <Adjustments companyId={companyId} />}
      {tab === "opening-stock" && <OpeningStock companyId={companyId} />}
      {tab === "receive-po" && <ReceivePO companyId={companyId} />}
      {tab === "costing" && <ProductCostingTab companyId={companyId} />}
      {tab === "transfers" && <Transfers companyId={companyId} />}
      {tab === "serials" && <ProductSerials companyId={companyId} />}

      {/* Product Info Dialog */}
      {productInfoItem && (
        <ProductInfoDialog item={productInfoItem} onClose={() => setProductInfoItem(null)} />
      )}
    </div>
  );
}

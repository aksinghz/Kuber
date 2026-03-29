import { useState } from "react";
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
  useGetProducts, useCreateProduct, useUpdateProduct, useDeleteProduct,
  useGetBrands, useCreateBrand, useUpdateBrand, useDeleteBrand,
  useGetProductCategories, useCreateProductCategory, useUpdateProductCategory, useDeleteProductCategory,
  useGetProductModels, useCreateProductModel, useUpdateProductModel, useDeleteProductModel,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Pencil, Trash2, Search, Package, Tag, Layers, Cpu, ImageIcon, AlertTriangle } from "lucide-react";

const UNITS = ["PCS", "KG", "G", "LTR", "ML", "MTR", "CM", "BOX", "PACK", "DOZEN", "PAIR", "SET", "ROLL", "SHEET", "UNIT"];
const GST_RATES = ["0", "0.1", "0.25", "1", "1.5", "3", "5", "6", "7.5", "12", "18", "28"];

const PRODUCT_TYPES = [
  { value: "single", label: "Single Product", color: "bg-blue-100 text-blue-800" },
  { value: "variant", label: "Variant Product", color: "bg-purple-100 text-purple-800" },
  { value: "combo", label: "Combo Product", color: "bg-orange-100 text-orange-800" },
  { value: "service", label: "Service", color: "bg-green-100 text-green-800" },
];

const TYPE_TABS = [
  { value: "all", label: "All Products" },
  { value: "single", label: "Single" },
  { value: "variant", label: "Variant" },
  { value: "combo", label: "Combo" },
  { value: "service", label: "Service List" },
];

const MAIN_TABS = [
  { value: "products", label: "Products", icon: Package },
  { value: "brands", label: "Brand List", icon: Tag },
  { value: "categories", label: "Category List", icon: Layers },
  { value: "models", label: "Model List", icon: Cpu },
];

function getTypeBadge(type: string) {
  const t = PRODUCT_TYPES.find(x => x.value === type) ?? PRODUCT_TYPES[0];
  return <span className={cn("text-xs px-2 py-0.5 rounded-full font-medium", t.color)}>{t.label}</span>;
}

// ─── PRODUCT DIALOG ────────────────────────────────────────────────────────────

function ProductDialog({
  open, onClose, companyId, product, brands, categories, models,
}: {
  open: boolean; onClose: () => void; companyId: number;
  product?: any; brands: any[]; categories: any[]; models: any[];
}) {
  const { toast } = useToast();
  const qc = useQueryClient();
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const isEdit = !!product;

  const parentCats = categories.filter((c: any) => !c.parentId);
  const [form, setForm] = useState(() => ({
    name: product?.name ?? "",
    sku: product?.sku ?? "",
    hsnCode: product?.hsnCode ?? "",
    productType: product?.productType ?? "single",
    unit: product?.unit ?? "PCS",
    brandId: product?.brandId?.toString() ?? "",
    categoryId: product?.categoryId?.toString() ?? "",
    subCategoryId: product?.subCategoryId?.toString() ?? "",
    modelId: product?.modelId?.toString() ?? "",
    purchasePrice: product?.purchasePrice?.toString() ?? "0",
    sellingPrice: product?.sellingPrice?.toString() ?? "0",
    minSellingPrice: product?.minSellingPrice?.toString() ?? "",
    gstRate: product?.gstRate?.toString() ?? "0",
    alertQuantity: product?.alertQuantity?.toString() ?? "",
    imageUrl: product?.imageUrl ?? "",
    description: product?.description ?? "",
  }));

  const selectedCatId = form.categoryId ? parseInt(form.categoryId) : null;
  const subCats = categories.filter((c: any) => c.parentId === selectedCatId);
  const filteredModels = form.brandId && form.brandId !== "none"
    ? models.filter((m: any) => m.brandId === parseInt(form.brandId))
    : models;

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));

  async function handleSave() {
    if (!form.name.trim()) return toast({ title: "Product name required", variant: "destructive" });
    const payload: any = {
      name: form.name,
      sku: form.sku || null,
      hsnCode: form.hsnCode || null,
      productType: form.productType as any,
      unit: form.unit,
      brandId: (form.brandId && form.brandId !== "none") ? parseInt(form.brandId) : null,
      categoryId: (form.categoryId && form.categoryId !== "none") ? parseInt(form.categoryId) : null,
      subCategoryId: (form.subCategoryId && form.subCategoryId !== "none") ? parseInt(form.subCategoryId) : null,
      modelId: (form.modelId && form.modelId !== "none") ? parseInt(form.modelId) : null,
      purchasePrice: parseFloat(form.purchasePrice) || 0,
      sellingPrice: parseFloat(form.sellingPrice) || 0,
      minSellingPrice: form.minSellingPrice ? parseFloat(form.minSellingPrice) : null,
      gstRate: parseFloat(form.gstRate) || 0,
      alertQuantity: form.alertQuantity ? parseFloat(form.alertQuantity) : null,
      imageUrl: form.imageUrl || null,
      description: form.description || null,
    };
    try {
      if (isEdit) {
        await updateProduct.mutateAsync({ companyId, productId: product.id, data: payload });
      } else {
        await createProduct.mutateAsync({ companyId, data: payload });
      }
      qc.invalidateQueries({ queryKey: [`/companies/${companyId}/products`] });
      toast({ title: isEdit ? "Product updated" : "Product created" });
      onClose();
    } catch {
      toast({ title: "Failed to save product", variant: "destructive" });
    }
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit Product" : "Add Product / Service"}</DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-1 gap-5 py-2">
          {/* Product Type */}
          <div>
            <Label className="text-sm font-semibold text-gray-700 mb-2 block">Product Type</Label>
            <div className="grid grid-cols-4 gap-2">
              {PRODUCT_TYPES.map(t => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => set("productType", t.value)}
                  className={cn(
                    "py-2 px-3 rounded-lg border-2 text-sm font-medium transition-all text-center",
                    form.productType === t.value
                      ? "border-blue-600 bg-blue-50 text-blue-700"
                      : "border-gray-200 hover:border-gray-300 text-gray-600"
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Basic Info */}
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <Label>Product / Service Name *</Label>
              <Input value={form.name} onChange={e => set("name", e.target.value)} placeholder="Enter product name" className="mt-1" />
            </div>
            <div>
              <Label>SKU (Stock Keeping Unit)</Label>
              <Input value={form.sku} onChange={e => set("sku", e.target.value)} placeholder="e.g. PROD-001" className="mt-1" />
            </div>
            <div>
              <Label>HSN / SAC Code</Label>
              <Input value={form.hsnCode} onChange={e => set("hsnCode", e.target.value)} placeholder="e.g. 8517" className="mt-1" />
            </div>
          </div>

          {/* Classification */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Brand</Label>
              <Select value={form.brandId || "none"} onValueChange={v => { set("brandId", v); set("modelId", ""); }}>
                <SelectTrigger className="mt-1"><SelectValue placeholder="Select brand" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">-- No Brand --</SelectItem>
                  {brands.map((b: any) => <SelectItem key={b.id} value={b.id.toString()}>{b.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Model</Label>
              <Select value={form.modelId || "none"} onValueChange={v => set("modelId", v)}>
                <SelectTrigger className="mt-1"><SelectValue placeholder="Select model" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">-- No Model --</SelectItem>
                  {filteredModels.map((m: any) => <SelectItem key={m.id} value={m.id.toString()}>{m.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Category</Label>
              <Select value={form.categoryId || "none"} onValueChange={v => { set("categoryId", v); set("subCategoryId", ""); }}>
                <SelectTrigger className="mt-1"><SelectValue placeholder="Select category" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">-- No Category --</SelectItem>
                  {parentCats.map((c: any) => <SelectItem key={c.id} value={c.id.toString()}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Sub Category</Label>
              <Select
                value={form.subCategoryId || "none"}
                onValueChange={v => set("subCategoryId", v)}
                disabled={subCats.length === 0}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder={subCats.length === 0 ? "Select category first" : "Select sub-category"} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">-- No Sub-Category --</SelectItem>
                  {subCats.map((c: any) => <SelectItem key={c.id} value={c.id.toString()}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Unit, Alert Qty, Image */}
          <div className="grid grid-cols-3 gap-4">
            <div>
              <Label>Unit of Measurement</Label>
              <Select value={form.unit} onValueChange={v => set("unit", v)}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {UNITS.map(u => <SelectItem key={u} value={u}>{u}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-500" /> Alert Quantity
              </Label>
              <Input type="number" value={form.alertQuantity} onChange={e => set("alertQuantity", e.target.value)} placeholder="e.g. 10" className="mt-1" />
            </div>
            <div>
              <Label>Product Image URL</Label>
              <Input value={form.imageUrl} onChange={e => set("imageUrl", e.target.value)} placeholder="https://..." className="mt-1" />
            </div>
          </div>

          {/* Pricing */}
          <div>
            <h4 className="text-sm font-semibold text-gray-700 mb-3 pb-1 border-b">Pricing</h4>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Purchase Price (₹)</Label>
                <Input type="number" value={form.purchasePrice} onChange={e => set("purchasePrice", e.target.value)} className="mt-1" />
              </div>
              <div>
                <Label>Selling Price (₹) *</Label>
                <Input type="number" value={form.sellingPrice} onChange={e => set("sellingPrice", e.target.value)} className="mt-1" />
              </div>
              <div>
                <Label>Min. Selling Price (₹)</Label>
                <Input type="number" value={form.minSellingPrice} onChange={e => set("minSellingPrice", e.target.value)} placeholder="Floor price" className="mt-1" />
              </div>
              <div>
                <Label>GST / Tax Rate (%)</Label>
                <Select value={form.gstRate} onValueChange={v => set("gstRate", v)}>
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {GST_RATES.map(r => <SelectItem key={r} value={r}>{r}%</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Description */}
          <div>
            <Label>Description</Label>
            <Textarea
              value={form.description}
              onChange={e => set("description", e.target.value)}
              placeholder="Product description, specifications, features..."
              rows={3}
              className="mt-1"
            />
          </div>

          {/* Image Preview */}
          {form.imageUrl && (
            <div>
              <Label>Image Preview</Label>
              <div className="mt-1 w-24 h-24 rounded-lg border overflow-hidden bg-gray-50">
                <img src={form.imageUrl} alt="Product" className="w-full h-full object-cover"
                  onError={e => { (e.target as HTMLImageElement).style.display = "none"; }} />
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSave} disabled={createProduct.isPending || updateProduct.isPending}>
            {isEdit ? "Update Product" : "Add Product"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── SIMPLE LIST MANAGER ───────────────────────────────────────────────────────

function SimpleListManager({
  title, items, brands, isCategory, isModel, onCreate, onUpdate, onDelete,
}: {
  title: string; items: any[]; brands?: any[]; isCategory?: boolean; isModel?: boolean;
  onCreate: (data: any) => Promise<void>;
  onUpdate: (id: number, data: any) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}) {
  const { toast } = useToast();
  const [newName, setNewName] = useState("");
  const [newParentId, setNewParentId] = useState("none");
  const [newBrandId, setNewBrandId] = useState("none");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [saving, setSaving] = useState(false);

  const parentItems = isCategory ? items.filter((i: any) => !i.parentId) : [];
  const subItems = isCategory ? items.filter((i: any) => i.parentId) : [];

  async function handleCreate() {
    if (!newName.trim()) return;
    setSaving(true);
    try {
      const data: any = { name: newName.trim() };
      if (isCategory && newParentId !== "none") data.parentId = parseInt(newParentId);
      if (isModel && newBrandId !== "none") data.brandId = parseInt(newBrandId);
      await onCreate(data);
      setNewName(""); setNewParentId("none"); setNewBrandId("none");
      toast({ title: `${title} added` });
    } catch {
      toast({ title: "Failed to add", variant: "destructive" });
    } finally { setSaving(false); }
  }

  async function handleUpdate(id: number) {
    if (!editName.trim()) return;
    setSaving(true);
    try {
      await onUpdate(id, { name: editName.trim() });
      setEditingId(null);
      toast({ title: "Updated" });
    } catch {
      toast({ title: "Failed to update", variant: "destructive" });
    } finally { setSaving(false); }
  }

  async function handleDelete(id: number) {
    try {
      await onDelete(id);
      toast({ title: "Deleted" });
    } catch {
      toast({ title: "Cannot delete — item may be in use", variant: "destructive" });
    }
  }

  const renderItem = (item: any, isSubcat = false) => (
    <div key={item.id} className={cn(
      "flex items-center gap-3 py-2.5 px-4 hover:bg-gray-50 group transition-colors",
      isSubcat && "pl-10 border-l-2 border-blue-100 bg-blue-50/30"
    )}>
      {isSubcat && <span className="text-xs text-blue-400 mr-1">↳</span>}
      <div className="flex-1">
        {editingId === item.id ? (
          <div className="flex gap-2">
            <Input value={editName} onChange={e => setEditName(e.target.value)} className="h-7 text-sm" autoFocus
              onKeyDown={e => { if (e.key === "Enter") handleUpdate(item.id); if (e.key === "Escape") setEditingId(null); }} />
            <Button size="sm" className="h-7 px-2 text-xs" onClick={() => handleUpdate(item.id)} disabled={saving}>Save</Button>
            <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => setEditingId(null)}>✕</Button>
          </div>
        ) : (
          <span className={cn("text-sm font-medium text-gray-800", isSubcat && "text-gray-600")}>{item.name}</span>
        )}
      </div>
      {isModel && item.brandId && brands && (
        <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">
          {brands.find((b: any) => b.id === item.brandId)?.name}
        </span>
      )}
      {editingId !== item.id && (
        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => { setEditingId(item.id); setEditName(item.name); }}>
            <Pencil className="w-3.5 h-3.5" />
          </Button>
          <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-red-500 hover:text-red-700" onClick={() => handleDelete(item.id)}>
            <Trash2 className="w-3.5 h-3.5" />
          </Button>
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="bg-gray-50 rounded-xl p-4 space-y-3 border">
        <h3 className="text-sm font-semibold text-gray-700">Add New {title}</h3>
        <div className="flex gap-2 flex-wrap items-center">
          <Input
            value={newName}
            onChange={e => setNewName(e.target.value)}
            placeholder={`${title} name`}
            className="flex-1 min-w-40"
            onKeyDown={e => e.key === "Enter" && handleCreate()}
          />
          {isCategory && (
            <Select value={newParentId} onValueChange={setNewParentId}>
              <SelectTrigger className="w-52"><SelectValue placeholder="Parent (optional)" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">-- Top Level Category --</SelectItem>
                {parentItems.map((c: any) => <SelectItem key={c.id} value={c.id.toString()}>{c.name}</SelectItem>)}
              </SelectContent>
            </Select>
          )}
          {isModel && brands && (
            <Select value={newBrandId} onValueChange={setNewBrandId}>
              <SelectTrigger className="w-52"><SelectValue placeholder="Brand (optional)" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">-- No Brand --</SelectItem>
                {brands.map((b: any) => <SelectItem key={b.id} value={b.id.toString()}>{b.name}</SelectItem>)}
              </SelectContent>
            </Select>
          )}
          <Button onClick={handleCreate} disabled={saving || !newName.trim()}>
            <Plus className="w-4 h-4 mr-1" /> Add {title}
          </Button>
        </div>
      </div>

      <div className="border rounded-xl overflow-hidden divide-y">
        {items.length === 0 ? (
          <p className="text-center text-gray-400 py-10 text-sm">No {title.toLowerCase()}s added yet. Add one above.</p>
        ) : isCategory ? (
          <>
            {parentItems.map((item: any) => (
              <div key={item.id}>
                {renderItem(item)}
                {subItems.filter((s: any) => s.parentId === item.id).map((s: any) => renderItem(s, true))}
              </div>
            ))}
            {subItems.filter((s: any) => !parentItems.find((p: any) => p.id === s.parentId)).map((s: any) => renderItem(s))}
          </>
        ) : (
          items.map((item: any) => renderItem(item))
        )}
      </div>
      <p className="text-xs text-gray-400">{items.length} {title.toLowerCase()}{items.length !== 1 ? "s" : ""} total</p>
    </div>
  );
}

// ─── PRODUCTS TAB ──────────────────────────────────────────────────────────────

function ProductsTab({ companyId, brands, categories, models }: { companyId: number; brands: any[]; categories: any[]; models: any[] }) {
  const { toast } = useToast();
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editProduct, setEditProduct] = useState<any>(null);

  const params: any = {};
  if (typeFilter !== "all") params.productType = typeFilter;
  const { data: products = [] } = useGetProducts(companyId, params);
  const deleteProduct = useDeleteProduct();

  const filtered = (products as any[]).filter(p =>
    !search || p.name.toLowerCase().includes(search.toLowerCase()) || (p.sku ?? "").toLowerCase().includes(search.toLowerCase())
  );

  async function handleDelete(productId: number) {
    try {
      await deleteProduct.mutateAsync({ companyId, productId });
      qc.invalidateQueries({ queryKey: [`/companies/${companyId}/products`] });
      toast({ title: "Product deleted" });
    } catch {
      toast({ title: "Failed to delete", variant: "destructive" });
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-1 bg-gray-100 p-1 rounded-lg w-fit">
        {TYPE_TABS.map(t => (
          <button
            key={t.value}
            onClick={() => setTypeFilter(t.value)}
            className={cn(
              "px-3 py-1.5 text-sm rounded-md font-medium transition-all",
              typeFilter === t.value ? "bg-white shadow text-gray-900" : "text-gray-500 hover:text-gray-700"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="flex gap-3 items-center">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by name or SKU..." className="pl-9" />
        </div>
        <Button onClick={() => { setEditProduct(null); setDialogOpen(true); }}>
          <Plus className="w-4 h-4 mr-2" /> Add Product
        </Button>
      </div>

      <div className="border rounded-xl overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-gray-50">
              <TableHead className="w-12">Img</TableHead>
              <TableHead>Product Name</TableHead>
              <TableHead>SKU</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Brand</TableHead>
              <TableHead>Category / Sub</TableHead>
              <TableHead>Model</TableHead>
              <TableHead>Unit</TableHead>
              <TableHead className="text-right">Stock</TableHead>
              <TableHead className="text-right">Purchase ₹</TableHead>
              <TableHead className="text-right">Selling ₹</TableHead>
              <TableHead className="text-right">Min ₹</TableHead>
              <TableHead className="text-center">GST%</TableHead>
              <TableHead className="text-center">Alert</TableHead>
              <TableHead className="text-center">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={15} className="text-center py-12 text-gray-400">
                  <Package className="w-10 h-10 mx-auto mb-2 opacity-20" />
                  <p className="font-medium">No products found</p>
                  <p className="text-xs mt-1">Click "Add Product" to get started</p>
                </TableCell>
              </TableRow>
            ) : filtered.map((p: any) => {
              const brand = brands.find((b: any) => b.id === p.brandId);
              const category = categories.find((c: any) => c.id === p.categoryId);
              const subCategory = categories.find((c: any) => c.id === p.subCategoryId);
              const model = models.find((m: any) => m.id === p.modelId);
              const isLowStock = p.alertQuantity && p.currentStock <= p.alertQuantity;
              return (
                <TableRow key={p.id} className="hover:bg-gray-50">
                  <TableCell>
                    {p.imageUrl ? (
                      <div className="w-9 h-9 rounded-lg border overflow-hidden bg-gray-50">
                        <img src={p.imageUrl} alt={p.name} className="w-full h-full object-cover"
                          onError={e => { (e.target as HTMLImageElement).style.display = "none"; }} />
                      </div>
                    ) : (
                      <div className="w-9 h-9 rounded-lg border bg-gray-100 flex items-center justify-center">
                        <ImageIcon className="w-4 h-4 text-gray-300" />
                      </div>
                    )}
                  </TableCell>
                  <TableCell>
                    <div>
                      <p className="font-medium text-sm">{p.name}</p>
                      {p.description && <p className="text-xs text-gray-400 truncate max-w-44">{p.description}</p>}
                    </div>
                  </TableCell>
                  <TableCell className="text-xs font-mono text-gray-500">{p.sku ?? "—"}</TableCell>
                  <TableCell>{getTypeBadge(p.productType)}</TableCell>
                  <TableCell className="text-sm text-gray-600">{brand?.name ?? (p.brand ?? "—")}</TableCell>
                  <TableCell className="text-sm text-gray-600">
                    <span>{category?.name ?? (p.category ?? "—")}</span>
                    {subCategory && <span className="text-xs text-gray-400 block">{subCategory.name}</span>}
                  </TableCell>
                  <TableCell className="text-sm text-gray-600">{model?.name ?? "—"}</TableCell>
                  <TableCell className="text-sm font-mono">{p.unit}</TableCell>
                  <TableCell className="text-right text-sm font-semibold">
                    <span className={cn(isLowStock ? "text-red-600" : "text-gray-800")}>
                      {p.currentStock}
                      {isLowStock && <AlertTriangle className="w-3 h-3 inline ml-1" />}
                    </span>
                  </TableCell>
                  <TableCell className="text-right text-sm text-gray-600">₹{Number(p.purchasePrice).toLocaleString("en-IN")}</TableCell>
                  <TableCell className="text-right text-sm font-semibold text-green-700">₹{Number(p.sellingPrice).toLocaleString("en-IN")}</TableCell>
                  <TableCell className="text-right text-sm text-amber-600">
                    {p.minSellingPrice ? `₹${Number(p.minSellingPrice).toLocaleString("en-IN")}` : "—"}
                  </TableCell>
                  <TableCell className="text-center text-sm">{p.gstRate}%</TableCell>
                  <TableCell className="text-center text-sm">
                    {p.alertQuantity ? (
                      <span className={cn("text-xs font-medium px-1.5 py-0.5 rounded", isLowStock ? "bg-red-100 text-red-700" : "bg-gray-100 text-gray-600")}>
                        {p.alertQuantity}
                      </span>
                    ) : "—"}
                  </TableCell>
                  <TableCell className="text-center">
                    <div className="flex justify-center gap-1">
                      <Button size="sm" variant="ghost" className="h-7 w-7 p-0"
                        onClick={() => { setEditProduct(p); setDialogOpen(true); }}>
                        <Pencil className="w-3.5 h-3.5" />
                      </Button>
                      <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-red-500 hover:text-red-700"
                        onClick={() => handleDelete(p.id)}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
      <p className="text-xs text-gray-400">{filtered.length} product{filtered.length !== 1 ? "s" : ""}</p>

      {dialogOpen && (
        <ProductDialog
          open={dialogOpen}
          onClose={() => { setDialogOpen(false); setEditProduct(null); }}
          companyId={companyId}
          product={editProduct ?? undefined}
          brands={brands}
          categories={categories}
          models={models}
        />
      )}
    </div>
  );
}

// ─── MAIN PAGE ─────────────────────────────────────────────────────────────────

export default function Products() {
  const { activeCompanyId } = useApp();
  const companyId = activeCompanyId!;
  const [tab, setTab] = useState("products");
  const qc = useQueryClient();

  const { data: brands = [] } = useGetBrands(companyId);
  const { data: categories = [] } = useGetProductCategories(companyId, {});
  const { data: models = [] } = useGetProductModels(companyId, {});
  const { data: allProducts = [] } = useGetProducts(companyId, {});

  const createBrand = useCreateBrand();
  const updateBrand = useUpdateBrand();
  const deleteBrand = useDeleteBrand();
  const createCategory = useCreateProductCategory();
  const updateCategory = useUpdateProductCategory();
  const deleteCategory = useDeleteProductCategory();
  const createModel = useCreateProductModel();
  const updateModel = useUpdateProductModel();
  const deleteModel = useDeleteProductModel();

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Products & Services</h1>
        <p className="text-gray-500 text-sm mt-1">Manage your product catalogue, brands, categories, and models</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { label: "Total Products", count: (allProducts as any[]).length, color: "bg-blue-50 text-blue-700 border-blue-100" },
          { label: "Brands", count: (brands as any[]).length, color: "bg-purple-50 text-purple-700 border-purple-100" },
          { label: "Categories", count: (categories as any[]).filter((c: any) => !c.parentId).length, color: "bg-orange-50 text-orange-700 border-orange-100" },
          { label: "Models", count: (models as any[]).length, color: "bg-green-50 text-green-700 border-green-100" },
        ].map(s => (
          <div key={s.label} className={cn("rounded-xl p-4 border", s.color)}>
            <p className="text-2xl font-bold">{s.count}</p>
            <p className="text-sm font-medium opacity-75 mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Tab Bar */}
      <div className="border-b">
        <div className="flex gap-0">
          {MAIN_TABS.map(t => {
            const Icon = t.icon;
            return (
              <button
                key={t.value}
                onClick={() => setTab(t.value)}
                className={cn(
                  "flex items-center gap-2 px-5 py-3 text-sm font-medium border-b-2 transition-all -mb-px",
                  tab === t.value
                    ? "border-blue-600 text-blue-600"
                    : "border-transparent text-gray-500 hover:text-gray-700"
                )}
              >
                <Icon className="w-4 h-4" /> {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {tab === "products" && (
        <ProductsTab companyId={companyId} brands={brands as any[]} categories={categories as any[]} models={models as any[]} />
      )}

      {tab === "brands" && (
        <SimpleListManager
          title="Brand"
          items={brands as any[]}
          onCreate={async (data) => {
            await createBrand.mutateAsync({ companyId, data });
            qc.invalidateQueries({ queryKey: [`/companies/${companyId}/brands`] });
          }}
          onUpdate={async (id, data) => {
            await updateBrand.mutateAsync({ companyId, brandId: id, data });
            qc.invalidateQueries({ queryKey: [`/companies/${companyId}/brands`] });
          }}
          onDelete={async (id) => {
            await deleteBrand.mutateAsync({ companyId, brandId: id });
            qc.invalidateQueries({ queryKey: [`/companies/${companyId}/brands`] });
          }}
        />
      )}

      {tab === "categories" && (
        <SimpleListManager
          title="Category"
          items={categories as any[]}
          isCategory
          onCreate={async (data) => {
            await createCategory.mutateAsync({ companyId, data });
            qc.invalidateQueries({ queryKey: [`/companies/${companyId}/product-categories`] });
          }}
          onUpdate={async (id, data) => {
            await updateCategory.mutateAsync({ companyId, catId: id, data });
            qc.invalidateQueries({ queryKey: [`/companies/${companyId}/product-categories`] });
          }}
          onDelete={async (id) => {
            await deleteCategory.mutateAsync({ companyId, catId: id });
            qc.invalidateQueries({ queryKey: [`/companies/${companyId}/product-categories`] });
          }}
        />
      )}

      {tab === "models" && (
        <SimpleListManager
          title="Model"
          items={models as any[]}
          brands={brands as any[]}
          isModel
          onCreate={async (data) => {
            await createModel.mutateAsync({ companyId, data });
            qc.invalidateQueries({ queryKey: [`/companies/${companyId}/product-models`] });
          }}
          onUpdate={async (id, data) => {
            await updateModel.mutateAsync({ companyId, modelId: id, data });
            qc.invalidateQueries({ queryKey: [`/companies/${companyId}/product-models`] });
          }}
          onDelete={async (id) => {
            await deleteModel.mutateAsync({ companyId, modelId: id });
            qc.invalidateQueries({ queryKey: [`/companies/${companyId}/product-models`] });
          }}
        />
      )}
    </div>
  );
}

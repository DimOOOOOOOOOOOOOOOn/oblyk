import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { db } from "@/api/db";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Plus, Receipt, Trash2, Package, AlertTriangle, TrendingDown } from "lucide-react";
import EmptyState from "@/components/shared/EmptyState";
import { formatUnit } from "@/components/shared/UnitLabel";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

export default function Sales() {
  const [showForm, setShowForm] = useState(false);
  const queryClient = useQueryClient();

  const { data: sales = [], isLoading } = useQuery({
    queryKey: ["sales"],
    queryFn: () => db.entities.Sale.list("-created_date"),
  });
  const { data: store = [] } = useQuery({
    queryKey: ["store"],
    queryFn: () => db.entities.Store.list(),
  });
  const { data: products = [] } = useQuery({
    queryKey: ["products"],
    queryFn: () => db.entities.Product.list(),
  });

  const [form, setForm] = useState({
    date: format(new Date(), "yyyy-MM-dd"),
    items: [{ product_id: "", quantity: 0, price: 0 }],
  });

  const resetForm = () => setForm({
    date: format(new Date(), "yyyy-MM-dd"),
    items: [{ product_id: "", quantity: 0, price: 0 }],
  });

  const addItem = () => setForm({ ...form, items: [...form.items, { product_id: "", quantity: 0, price: 0 }] });
  const removeItem = (idx) => setForm({ ...form, items: form.items.filter((_, i) => i !== idx) });

  const updateItem = (idx, field, value) => {
    const newItems = [...form.items];
    newItems[idx] = { ...newItems[idx], [field]: value };
    if (field === "product_id") {
      const product = products.find((p) => p.id === value);
      if (product) newItems[idx].price = product.price || 0;
    }
    setForm({ ...form, items: newItems });
  };

  // All finished products (including ones with 0/negative stock)
  const finishedProducts = products.filter((p) => p.type === "finished_product");

  const getStoreQty = (productId) => {
    const s = store.find((s) => s.product_id === productId);
    return s?.quantity ?? null;
  };

  // Compute warnings
  const itemWarnings = form.items.map((item) => {
    if (!item.product_id || !item.quantity) return null;
    const storeQty = getStoreQty(item.product_id);
    const qty = Number(item.quantity);
    if (storeQty === null) return { type: "no_stock", msg: "Товар ще не надходив до магазину" };
    if (storeQty < qty) {
      const deficit = qty - storeQty;
      return { type: "deficit", msg: `В магазині тільки ${storeQty}. Дефіцит: ${deficit} шт` };
    }
    return null;
  });

  const createMutation = useMutation({
    mutationFn: async (data) => {
      const items = data.items.map((item) => {
        const product = products.find((p) => p.id === item.product_id);
        return { ...item, product_name: product?.name || "", quantity: Number(item.quantity), price: Number(item.price) };
      });
      const total = items.reduce((s, i) => s + i.quantity * i.price, 0);
      await db.entities.Sale.create({ ...data, items, total });

      // Deduct from store (allow going negative)
      for (const item of items) {
        const sItem = store.find((s) => s.product_id === item.product_id);
        if (sItem) {
          await db.entities.Store.update(sItem.id, { quantity: sItem.quantity - item.quantity });
        } else {
          const product = products.find((p) => p.id === item.product_id);
          await db.entities.Store.create({
            product_id: item.product_id,
            product_name: product?.name || "",
            product_unit: product?.unit || "pcs",
            quantity: -item.quantity,
          });
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sales"] });
      queryClient.invalidateQueries({ queryKey: ["store"] });
      setShowForm(false);
      resetForm();
    },
  });

  const total = form.items.reduce((s, i) => s + Number(i.quantity) * Number(i.price), 0);
  const hasWarnings = itemWarnings.some(Boolean);

  return (
    <div className="max-w-5xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Продаж</h1>
          <p className="text-sm text-slate-500 mt-1">Продаж товарів з магазину</p>
        </div>
        <Button onClick={() => setShowForm(true)} className="bg-slate-900 hover:bg-slate-800">
          <Plus className="w-4 h-4 mr-2" /> Новий продаж
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-3">{[1,2].map(i=><Skeleton key={i} className="h-20 rounded-xl"/>)}</div>
      ) : sales.length === 0 ? (
        <EmptyState icon={Receipt} title="Немає продажів" description="Здійсніть перший продаж" />
      ) : (
        <div className="space-y-3">
          {sales.map((sale) => (
            <div key={sale.id} className="bg-white rounded-xl border border-slate-200/60 p-5 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between">
                <p className="text-xs text-slate-400">{sale.date}</p>
                <span className="text-lg font-bold text-emerald-600">+{sale.total?.toFixed(2)} ₴</span>
              </div>
              {sale.items?.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {sale.items.map((item, idx) => (
                    <span key={idx} className="inline-flex items-center gap-1 bg-slate-50 border border-slate-100 rounded-lg px-2.5 py-1 text-xs text-slate-600">
                      <Package className="w-3 h-3 text-slate-400" />
                      {item.product_name} — {item.quantity} × {item.price?.toFixed(2)} ₴
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Store status — show negative items */}
      {store.some(s => s.quantity < 0) && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <TrendingDown className="w-4 h-4 text-red-500" />
            <h3 className="text-sm font-semibold text-red-800">Товари в мінусі — потрібне поповнення</h3>
          </div>
          <div className="space-y-1.5">
            {store.filter(s => s.quantity < 0).map(s => (
              <div key={s.id} className="flex items-center justify-between bg-white rounded-lg px-4 py-2 border border-red-100 text-sm">
                <span className="font-medium text-slate-700">{s.product_name}</span>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-red-600">{s.quantity} {formatUnit(s.product_unit)}</span>
                  <Link to={createPageUrl("Production")} className="text-xs text-red-700 underline">Виробити</Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <Dialog open={showForm} onOpenChange={() => { setShowForm(false); resetForm(); }}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Новий продаж</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Дата</Label>
              <Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>Позиції</Label>
                <Button type="button" variant="outline" size="sm" onClick={addItem}><Plus className="w-3 h-3 mr-1" />Додати</Button>
              </div>
              {form.items.map((item, idx) => {
                const warning = itemWarnings[idx];
                return (
                  <div key={idx} className="space-y-1.5">
                    <div className="flex items-end gap-2 bg-slate-50 rounded-lg p-3">
                      <div className="flex-1 space-y-1.5">
                        <Label className="text-xs">Товар</Label>
                        <Select value={item.product_id} onValueChange={(v) => updateItem(idx, "product_id", v)}>
                          <SelectTrigger className="h-9"><SelectValue placeholder="Оберіть" /></SelectTrigger>
                          <SelectContent>
                            {finishedProducts.map((p) => {
                              const qty = getStoreQty(p.id);
                              return (
                                <SelectItem key={p.id} value={p.id}>
                                  {p.name} {qty !== null ? `(${qty} в магазині)` : "(немає в магазині)"}
                                </SelectItem>
                              );
                            })}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="w-20 space-y-1.5">
                        <Label className="text-xs">К-сть</Label>
                        <Input type="number" min="1" className="h-9" value={item.quantity} onChange={(e) => updateItem(idx, "quantity", e.target.value)} />
                      </div>
                      <div className="w-24 space-y-1.5">
                        <Label className="text-xs">Ціна</Label>
                        <Input type="number" min="0" step="0.01" className="h-9" value={item.price} onChange={(e) => updateItem(idx, "price", e.target.value)} />
                      </div>
                      {form.items.length > 1 && (
                        <Button type="button" variant="ghost" size="icon" className="h-9 w-9" onClick={() => removeItem(idx)}>
                          <Trash2 className="w-3.5 h-3.5 text-red-400" />
                        </Button>
                      )}
                    </div>
                    {warning && (
                      <div className={cn("flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg",
                        warning.type === "deficit" ? "bg-red-50 text-red-700 border border-red-200" : "bg-amber-50 text-amber-700 border border-amber-200")}>
                        <AlertTriangle className="w-3 h-3" />
                        {warning.msg}
                        {warning.type === "deficit" && (
                          <Link to={createPageUrl("Production")} className="ml-auto font-semibold underline">→ Виробити</Link>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {hasWarnings && (
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-800">
                <strong>Увага:</strong> деякі товари можуть піти в мінус. Продаж все одно буде збережено.
              </div>
            )}

            <div className="flex justify-end pt-2 border-t">
              <span className="text-lg font-bold text-emerald-600">Разом: {total.toFixed(2)} ₴</span>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setShowForm(false); resetForm(); }}>Скасувати</Button>
            <Button
              className={cn(hasWarnings ? "bg-amber-600 hover:bg-amber-700" : "bg-emerald-600 hover:bg-emerald-700")}
              disabled={form.items.some(i => !i.product_id || !i.quantity) || createMutation.isPending}
              onClick={() => createMutation.mutate(form)}
            >
              {createMutation.isPending ? "Збереження..." : hasWarnings ? "Продати (буде мінус)" : "Продати"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
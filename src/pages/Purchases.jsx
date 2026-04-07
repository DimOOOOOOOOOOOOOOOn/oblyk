import React, { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { db } from "@/api/db";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Plus, ShoppingCart, Trash2, Package, Clock, CheckCircle2, Truck } from "lucide-react";
import EmptyState from "@/components/shared/EmptyState";
import { formatUnit } from "@/components/shared/UnitLabel";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

const DELIVERY_DELAY_MS = 5000;

export default function Purchases() {
  const [showForm, setShowForm] = useState(false);
  const [deliveryTimers, setDeliveryTimers] = useState({});
  const queryClient = useQueryClient();

  const { data: purchases = [], isLoading } = useQuery({
    queryKey: ["purchases"],
    queryFn: () => db.entities.Purchase.list("-created_date"),
  });
  const { data: suppliers = [] } = useQuery({
    queryKey: ["suppliers"],
    queryFn: () => db.entities.Supplier.list(),
  });
  const { data: products = [] } = useQuery({
    queryKey: ["products"],
    queryFn: () => db.entities.Product.list(),
  });
  const { data: warehouse = [] } = useQuery({
    queryKey: ["warehouse"],
    queryFn: () => db.entities.Warehouse.list(),
  });

  const rawMaterials = products.filter((p) => p.type === "raw_material");

  const [form, setForm] = useState({
    supplier_id: "",
    date: format(new Date(), "yyyy-MM-dd"),
    items: [{ product_id: "", quantity: 0, price: 0 }],
  });

  const resetForm = () => setForm({
    supplier_id: "",
    date: format(new Date(), "yyyy-MM-dd"),
    items: [{ product_id: "", quantity: 0, price: 0 }],
  });

  // Check pending purchases on load and start timers
  useEffect(() => {
    purchases.forEach((purchase) => {
      if (purchase.status === "pending" && purchase.ordered_at) {
        const elapsed = Date.now() - new Date(purchase.ordered_at).getTime();
        const remaining = DELIVERY_DELAY_MS - elapsed;
        if (remaining > 0) {
          startDeliveryTimer(purchase, remaining);
        } else {
          // Should have been delivered already
          deliverPurchase(purchase);
        }
      }
    });
  }, [purchases.map(p => p.id).join(",")]);

  const deliverPurchase = async (purchase) => {
    // Add to warehouse
    for (const item of (purchase.items || [])) {
      const existing = warehouse.find((w) => w.product_id === item.product_id);
      const product = products.find((p) => p.id === item.product_id);
      if (existing) {
        await db.entities.Warehouse.update(existing.id, {
          quantity: existing.quantity + item.quantity,
        });
      } else {
        await db.entities.Warehouse.create({
          product_id: item.product_id,
          product_name: product?.name || item.product_name,
          product_type: product?.type || "",
          product_unit: product?.unit || "",
          quantity: item.quantity,
        });
      }
    }
    await db.entities.Purchase.update(purchase.id, { status: "delivered" });
    queryClient.invalidateQueries({ queryKey: ["warehouse"] });
    queryClient.invalidateQueries({ queryKey: ["purchases"] });
  };

  const startDeliveryTimer = (purchase, delay = DELIVERY_DELAY_MS) => {
    setDeliveryTimers((prev) => {
      if (prev[purchase.id]) return prev;
      const timeout = setTimeout(() => {
        deliverPurchase(purchase);
        setDeliveryTimers((t) => { const copy = { ...t }; delete copy[purchase.id]; return copy; });
      }, delay);
      return { ...prev, [purchase.id]: timeout };
    });
  };

  // Cleanup timers
  useEffect(() => {
    return () => {
      Object.values(deliveryTimers).forEach(clearTimeout);
    };
  }, []);

  const createMutation = useMutation({
    mutationFn: async (data) => {
      const supplier = suppliers.find((s) => s.id === data.supplier_id);
      const items = data.items.map((item) => {
        const product = products.find((p) => p.id === item.product_id);
        return { ...item, product_name: product?.name || "", quantity: Number(item.quantity), price: Number(item.price) };
      });
      const total = items.reduce((s, i) => s + i.quantity * i.price, 0);
      const purchase = await db.entities.Purchase.create({
        supplier_id: data.supplier_id,
        supplier_name: supplier?.name || "",
        date: data.date,
        items,
        total,
        status: "pending",
        ordered_at: new Date().toISOString(),
      });
      return purchase;
    },
    onSuccess: (purchase) => {
      queryClient.invalidateQueries({ queryKey: ["purchases"] });
      startDeliveryTimer(purchase);
      setShowForm(false);
      resetForm();
    },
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

  const total = form.items.reduce((s, i) => s + Number(i.quantity) * Number(i.price), 0);

  return (
    <div className="max-w-5xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Закупівлі</h1>
          <p className="text-sm text-slate-500 mt-1">Закупівля сировини у постачальників</p>
        </div>
        <Button onClick={() => setShowForm(true)} className="bg-slate-900 hover:bg-slate-800">
          <Plus className="w-4 h-4 mr-2" /> Нова закупівля
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-3">{[1,2].map(i => <Skeleton key={i} className="h-20 rounded-xl" />)}</div>
      ) : purchases.length === 0 ? (
        <EmptyState icon={ShoppingCart} title="Немає закупівель" description="Створіть першу закупівлю" />
      ) : (
        <div className="space-y-3">
          {purchases.map((purchase) => {
            const isPending = purchase.status === "pending";
            return (
              <div key={purchase.id} className={cn(
                "bg-white rounded-xl border p-5 transition-all duration-500",
                isPending ? "border-amber-200 bg-amber-50/40" : "border-slate-200/60 hover:shadow-md"
              )}>
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold text-slate-800">{purchase.supplier_name}</h3>
                      {isPending ? (
                        <Badge className="bg-amber-100 text-amber-700 border-amber-200 flex items-center gap-1 animate-pulse">
                          <Truck className="w-3 h-3" /> В дорозі...
                        </Badge>
                      ) : (
                        <Badge className="bg-green-100 text-green-700 border-green-200 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Доставлено
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">{purchase.date}</p>
                  </div>
                  <span className="text-lg font-bold text-slate-900">{purchase.total?.toFixed(2)} ₴</span>
                </div>
                {isPending && (
                  <div className="mt-3">
                    <DeliveryCountdown orderedAt={purchase.ordered_at} delay={DELIVERY_DELAY_MS} />
                  </div>
                )}
                {purchase.items?.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {purchase.items.map((item, idx) => (
                      <span key={idx} className="inline-flex items-center gap-1 bg-white border border-slate-100 rounded-lg px-2.5 py-1 text-xs text-slate-600">
                        <Package className="w-3 h-3 text-slate-400" />
                        {item.product_name} — {item.quantity} × {item.price?.toFixed(2)} ₴
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <Dialog open={showForm} onOpenChange={() => { setShowForm(false); resetForm(); }}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Нова закупівля</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Постачальник</Label>
                <Select value={form.supplier_id} onValueChange={(v) => setForm({ ...form, supplier_id: v })}>
                  <SelectTrigger><SelectValue placeholder="Оберіть" /></SelectTrigger>
                  <SelectContent>{suppliers.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Дата</Label>
                <Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
              </div>
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>Позиції</Label>
                <Button type="button" variant="outline" size="sm" onClick={addItem}><Plus className="w-3 h-3 mr-1" /> Додати</Button>
              </div>
              {form.items.map((item, idx) => (
                <div key={idx} className="flex items-end gap-2 bg-slate-50 rounded-lg p-3">
                  <div className="flex-1 space-y-1.5">
                    <Label className="text-xs">Товар</Label>
                    <Select value={item.product_id} onValueChange={(v) => updateItem(idx, "product_id", v)}>
                      <SelectTrigger className="h-9"><SelectValue placeholder="Оберіть товар" /></SelectTrigger>
                      <SelectContent>{rawMaterials.map((p) => <SelectItem key={p.id} value={p.id}>{p.name} ({formatUnit(p.unit)})</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="w-20 space-y-1.5">
                    <Label className="text-xs">К-сть</Label>
                    <Input type="number" min="0" className="h-9" value={item.quantity} onChange={(e) => updateItem(idx, "quantity", e.target.value)} />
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
              ))}
            </div>
            <div className="flex justify-end pt-2 border-t">
              <span className="text-lg font-bold text-slate-900">Разом: {total.toFixed(2)} ₴</span>
            </div>
            <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 text-xs text-amber-700">
              <Clock className="w-3.5 h-3.5" /> Товар з'явиться на складі через 5 секунд після замовлення
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setShowForm(false); resetForm(); }}>Скасувати</Button>
            <Button
              className="bg-slate-900 hover:bg-slate-800"
              disabled={!form.supplier_id || form.items.some((i) => !i.product_id || !i.quantity) || createMutation.isPending}
              onClick={() => createMutation.mutate(form)}
            >
              {createMutation.isPending ? "Замовлення..." : "Замовити"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function DeliveryCountdown({ orderedAt, delay }) {
  const [remaining, setRemaining] = useState(0);

  useEffect(() => {
    const calc = () => {
      const elapsed = Date.now() - new Date(orderedAt).getTime();
      return Math.max(0, Math.ceil((delay - elapsed) / 1000));
    };
    setRemaining(calc());
    const interval = setInterval(() => {
      const r = calc();
      setRemaining(r);
      if (r === 0) clearInterval(interval);
    }, 500);
    return () => clearInterval(interval);
  }, [orderedAt, delay]);

  const progress = Math.min(100, ((delay - remaining * 1000) / delay) * 100);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs text-amber-600">
        <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> Доставка через</span>
        <span className="font-bold tabular-nums">{remaining}с</span>
      </div>
      <div className="h-1.5 bg-amber-100 rounded-full overflow-hidden">
        <div
          className="h-full bg-amber-500 rounded-full transition-all duration-500"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}
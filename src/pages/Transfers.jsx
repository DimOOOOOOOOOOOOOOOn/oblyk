import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { db } from "@/api/db";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Plus, ArrowLeftRight, ArrowRight } from "lucide-react";
import EmptyState from "@/components/shared/EmptyState";
import { formatUnit } from "@/components/shared/UnitLabel";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";

export default function Transfers() {
  const [showForm, setShowForm] = useState(false);
  const queryClient = useQueryClient();

  const { data: transfers = [], isLoading } = useQuery({
    queryKey: ["transfers"],
    queryFn: () => db.entities.Transfer.list("-created_date"),
  });
  const { data: warehouse = [] } = useQuery({
    queryKey: ["warehouse"],
    queryFn: () => db.entities.Warehouse.list(),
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
    product_id: "",
    quantity: 0,
    direction: "warehouse_to_store",
    date: format(new Date(), "yyyy-MM-dd"),
  });

  const availableProducts = form.direction === "warehouse_to_store"
    ? warehouse.filter((w) => w.quantity > 0)
    : store.filter((s) => s.quantity > 0);

  const createMutation = useMutation({
    mutationFn: async (data) => {
      const qty = Number(data.quantity);
      const product = products.find((p) => p.id === data.product_id);

      if (data.direction === "warehouse_to_store") {
        const wItem = warehouse.find((w) => w.product_id === data.product_id);
        if (!wItem || wItem.quantity < qty) throw new Error("Недостатньо товару на складі");
        await db.entities.Warehouse.update(wItem.id, { quantity: wItem.quantity - qty });

        const sItem = store.find((s) => s.product_id === data.product_id);
        if (sItem) {
          await db.entities.Store.update(sItem.id, { quantity: sItem.quantity + qty });
        } else {
          await db.entities.Store.create({
            product_id: data.product_id,
            product_name: product?.name || "",
            product_unit: product?.unit || "",
            quantity: qty,
          });
        }
      } else {
        const sItem = store.find((s) => s.product_id === data.product_id);
        if (!sItem || sItem.quantity < qty) throw new Error("Недостатньо товару в магазині");
        await db.entities.Store.update(sItem.id, { quantity: sItem.quantity - qty });

        const wItem = warehouse.find((w) => w.product_id === data.product_id);
        if (wItem) {
          await db.entities.Warehouse.update(wItem.id, { quantity: wItem.quantity + qty });
        } else {
          await db.entities.Warehouse.create({
            product_id: data.product_id,
            product_name: product?.name || "",
            product_type: product?.type || "",
            product_unit: product?.unit || "",
            quantity: qty,
          });
        }
      }

      await db.entities.Transfer.create({
        ...data,
        product_name: product?.name || "",
        quantity: qty,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transfers"] });
      queryClient.invalidateQueries({ queryKey: ["warehouse"] });
      queryClient.invalidateQueries({ queryKey: ["store"] });
      setShowForm(false);
      setForm({ product_id: "", quantity: 0, direction: "warehouse_to_store", date: format(new Date(), "yyyy-MM-dd") });
    },
  });

  return (
    <div className="max-w-5xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Переміщення</h1>
          <p className="text-sm text-slate-500 mt-1">Переміщення товарів між складом та магазином</p>
        </div>
        <Button onClick={() => setShowForm(true)} className="bg-slate-900 hover:bg-slate-800">
          <Plus className="w-4 h-4 mr-2" /> Нове переміщення
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2].map((i) => <Skeleton key={i} className="h-16 rounded-xl" />)}
        </div>
      ) : transfers.length === 0 ? (
        <EmptyState icon={ArrowLeftRight} title="Немає переміщень" description="Перемістіть товари між складом і магазином" />
      ) : (
        <div className="space-y-3">
          {transfers.map((t) => (
            <div key={t.id} className="bg-white rounded-xl border border-slate-200/60 p-4 flex items-center justify-between hover:shadow-md transition-shadow">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-violet-100 flex items-center justify-center">
                  <ArrowLeftRight className="w-4 h-4 text-violet-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-800">{t.product_name}</p>
                  <p className="text-xs text-slate-400">{t.date}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-sm font-bold text-slate-900">{t.quantity}</span>
                <Badge variant="secondary" className={t.direction === "warehouse_to_store" ? "bg-amber-50 text-amber-700" : "bg-violet-50 text-violet-700"}>
                  {t.direction === "warehouse_to_store" ? "Склад → Магазин" : "Магазин → Склад"}
                </Badge>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={showForm} onOpenChange={() => setShowForm(false)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Нове переміщення</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Напрямок</Label>
              <Select value={form.direction} onValueChange={(v) => setForm({ ...form, direction: v, product_id: "" })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="warehouse_to_store">Склад → Магазин</SelectItem>
                  <SelectItem value="store_to_warehouse">Магазин → Склад</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Товар</Label>
              <Select value={form.product_id} onValueChange={(v) => setForm({ ...form, product_id: v })}>
                <SelectTrigger>
                  <SelectValue placeholder="Оберіть товар" />
                </SelectTrigger>
                <SelectContent>
                  {availableProducts.map((item) => (
                    <SelectItem key={item.id} value={item.product_id}>
                      {item.product_name} (залишок: {item.quantity})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Кількість</Label>
                <Input type="number" min="1" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Дата</Label>
                <Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowForm(false)}>Скасувати</Button>
            <Button
              className="bg-slate-900 hover:bg-slate-800"
              disabled={!form.product_id || !form.quantity || createMutation.isPending}
              onClick={() => createMutation.mutate(form)}
            >
              {createMutation.isPending ? "Збереження..." : "Перемістити"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
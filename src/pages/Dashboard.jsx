import React from "react";
import { useQuery } from "@tanstack/react-query";
import { db } from "@/api/db";
import { Package, Truck, Warehouse, Store, ShoppingCart, Receipt, AlertTriangle, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import StatCard from "@/components/shared/StatCard";
import { Badge } from "@/components/ui/badge";
import { formatUnit } from "@/components/shared/UnitLabel";
import { Skeleton } from "@/components/ui/skeleton";

export default function Dashboard() {
  const { data: products = [], isLoading: loadingProducts } = useQuery({
    queryKey: ["products"],
    queryFn: () => db.entities.Product.list(),
  });
  const { data: suppliers = [] } = useQuery({
    queryKey: ["suppliers"],
    queryFn: () => db.entities.Supplier.list(),
  });
  const { data: warehouse = [] } = useQuery({
    queryKey: ["warehouse"],
    queryFn: () => db.entities.Warehouse.list(),
  });
  const { data: store = [] } = useQuery({
    queryKey: ["store"],
    queryFn: () => db.entities.Store.list(),
  });
  const { data: purchases = [] } = useQuery({
    queryKey: ["purchases"],
    queryFn: () => db.entities.Purchase.list("-created_date", 5),
  });
  const { data: sales = [] } = useQuery({
    queryKey: ["sales"],
    queryFn: () => db.entities.Sale.list("-created_date", 5),
  });

  const lowStockItems = warehouse.filter((w) => {
    const product = products.find((p) => p.id === w.product_id);
    return product && product.min_stock > 0 && w.quantity <= product.min_stock;
  });

  if (loadingProducts) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-7xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Панель управління</h1>
        <p className="text-sm text-slate-500 mt-1">Огляд стану системи обліку</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Товари" value={products.length} icon={Package} color="bg-blue-500" />
        <StatCard title="Постачальники" value={suppliers.length} icon={Truck} color="bg-emerald-500" />
        <StatCard title="На складі" value={warehouse.reduce((s, w) => s + (w.quantity || 0), 0)} icon={Warehouse} color="bg-violet-500" subtitle="загальна кількість" />
        <StatCard title="В магазині" value={store.reduce((s, w) => s + (w.quantity || 0), 0)} icon={Store} color="bg-amber-500" subtitle="загальна кількість" />
      </div>

      {/* Alerts */}
      {lowStockItems.length > 0 && (
        <div className="bg-red-50 border border-red-200/60 rounded-xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle className="w-4 h-4 text-red-500" />
            <h3 className="text-sm font-semibold text-red-800">Потрібно закупити</h3>
          </div>
          <div className="space-y-2">
            {lowStockItems.map((item) => {
              const product = products.find((p) => p.id === item.product_id);
              return (
                <div key={item.id} className="flex items-center justify-between bg-white rounded-lg px-4 py-2.5 border border-red-100">
                  <span className="text-sm font-medium text-slate-700">{item.product_name}</span>
                  <div className="flex items-center gap-3">
                    <span className="text-sm text-red-600 font-medium">
                      {item.quantity} {formatUnit(item.product_unit)}
                    </span>
                    <Badge variant="destructive" className="text-[10px]">
                      мін. {product?.min_stock} {formatUnit(product?.unit)}
                    </Badge>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Quick links */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Link to={createPageUrl("Purchases")} className="group bg-white rounded-xl border border-slate-200/60 p-5 hover:shadow-md transition-all duration-300">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-500 flex items-center justify-center">
                <ShoppingCart className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-800">Нова закупівля</h3>
                <p className="text-xs text-slate-400">Закупити сировину</p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-slate-500 transition-colors" />
          </div>
        </Link>

        <Link to={createPageUrl("Sales")} className="group bg-white rounded-xl border border-slate-200/60 p-5 hover:shadow-md transition-all duration-300">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500 flex items-center justify-center">
                <Receipt className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-800">Новий продаж</h3>
                <p className="text-xs text-slate-400">Продати товар</p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-slate-500 transition-colors" />
          </div>
        </Link>
      </div>

      {/* Recent activity */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200/60 p-5">
          <h3 className="text-sm font-semibold text-slate-800 mb-4">Останні закупівлі</h3>
          {purchases.length === 0 ? (
            <p className="text-xs text-slate-400">Немає закупівель</p>
          ) : (
            <div className="space-y-2.5">
              {purchases.slice(0, 5).map((p) => (
                <div key={p.id} className="flex items-center justify-between py-1.5">
                  <div>
                    <p className="text-sm font-medium text-slate-700">{p.supplier_name}</p>
                    <p className="text-xs text-slate-400">{p.date}</p>
                  </div>
                  <span className="text-sm font-semibold text-slate-900">{p.total?.toFixed(2)} ₴</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200/60 p-5">
          <h3 className="text-sm font-semibold text-slate-800 mb-4">Останні продажі</h3>
          {sales.length === 0 ? (
            <p className="text-xs text-slate-400">Немає продажів</p>
          ) : (
            <div className="space-y-2.5">
              {sales.slice(0, 5).map((s) => (
                <div key={s.id} className="flex items-center justify-between py-1.5">
                  <div>
                    <p className="text-sm font-medium text-slate-700">
                      {s.items?.map((i) => i.product_name).join(", ")}
                    </p>
                    <p className="text-xs text-slate-400">{s.date}</p>
                  </div>
                  <span className="text-sm font-semibold text-slate-900">{s.total?.toFixed(2)} ₴</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
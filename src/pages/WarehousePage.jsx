import React from "react";
import { useQuery } from "@tanstack/react-query";
import { db } from "@/api/db";
import { Warehouse, AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import EmptyState from "@/components/shared/EmptyState";
import { formatUnit, formatType } from "@/components/shared/UnitLabel";
import { Skeleton } from "@/components/ui/skeleton";

export default function WarehousePage() {
  const { data: warehouse = [], isLoading } = useQuery({
    queryKey: ["warehouse"],
    queryFn: () => db.entities.Warehouse.list(),
  });
  const { data: products = [] } = useQuery({
    queryKey: ["products"],
    queryFn: () => db.entities.Product.list(),
  });

  return (
    <div className="max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Склад</h1>
        <p className="text-sm text-slate-500 mt-1">Залишки товарів на складі</p>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-16 rounded-xl" />)}
        </div>
      ) : warehouse.length === 0 ? (
        <EmptyState icon={Warehouse} title="Склад порожній" description="Товари з'являться після закупівлі" />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200/60 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/50">
                  <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-5 py-3">Товар</th>
                  <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-5 py-3">Тип</th>
                  <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-5 py-3">Кількість</th>
                  <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-5 py-3">Статус</th>
                </tr>
              </thead>
              <tbody>
                {warehouse.map((item) => {
                  const product = products.find((p) => p.id === item.product_id);
                  const isLow = product && product.min_stock > 0 && item.quantity <= product.min_stock;
                  return (
                    <tr key={item.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                      <td className="px-5 py-3.5">
                        <span className="text-sm font-medium text-slate-800">{item.product_name}</span>
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge variant="secondary" className={item.product_type === "raw_material" ? "bg-blue-50 text-blue-700" : "bg-emerald-50 text-emerald-700"}>
                          {formatType(item.product_type)}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="text-sm font-semibold text-slate-900">
                          {item.quantity} {formatUnit(item.product_unit)}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        {isLow ? (
                          <Badge variant="destructive" className="flex items-center gap-1 w-fit">
                            <AlertTriangle className="w-3 h-3" /> Мало
                          </Badge>
                        ) : (
                          <Badge className="bg-green-50 text-green-700 border-green-200">Норма</Badge>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
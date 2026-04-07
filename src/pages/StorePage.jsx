import React from "react";
import { useQuery } from "@tanstack/react-query";
import { db } from "@/api/db";
import { Store } from "lucide-react";
import EmptyState from "@/components/shared/EmptyState";
import { formatUnit } from "@/components/shared/UnitLabel";
import { Skeleton } from "@/components/ui/skeleton";

export default function StorePage() {
  const { data: store = [], isLoading } = useQuery({
    queryKey: ["store"],
    queryFn: () => db.entities.Store.list(),
  });

  return (
    <div className="max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Магазин</h1>
        <p className="text-sm text-slate-500 mt-1">Товари доступні для продажу</p>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-16 rounded-xl" />)}
        </div>
      ) : store.length === 0 ? (
        <EmptyState icon={Store} title="Магазин порожній" description="Перемістіть товари зі складу" />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {store.map((item) => (
            <div key={item.id} className="bg-white rounded-xl border border-slate-200/60 p-5 hover:shadow-md transition-shadow">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center">
                  <Store className="w-5 h-5 text-amber-600" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-800">{item.product_name}</h3>
                  <p className="text-lg font-bold text-slate-900 mt-0.5">
                    {item.quantity} {formatUnit(item.product_unit)}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
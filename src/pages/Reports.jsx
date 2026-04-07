import React, { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { db } from "@/api/db";
import { BarChart3, TrendingUp, TrendingDown, Package } from "lucide-react";
import StatCard from "@/components/shared/StatCard";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell
} from "recharts";

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#14b8a6", "#f97316"];

export default function Reports() {
  const [period, setPeriod] = useState("all");

  const { data: purchases = [], isLoading: loadingP } = useQuery({
    queryKey: ["purchases"],
    queryFn: () => db.entities.Purchase.list(),
  });
  const { data: sales = [], isLoading: loadingS } = useQuery({
    queryKey: ["sales"],
    queryFn: () => db.entities.Sale.list(),
  });
  const { data: warehouse = [] } = useQuery({
    queryKey: ["warehouse"],
    queryFn: () => db.entities.Warehouse.list(),
  });
  const { data: store = [] } = useQuery({
    queryKey: ["store"],
    queryFn: () => db.entities.Store.list(),
  });

  const totalPurchases = purchases.reduce((s, p) => s + (p.total || 0), 0);
  const totalSales = sales.reduce((s, p) => s + (p.total || 0), 0);
  const profit = totalSales - totalPurchases;

  // Sales by product for pie chart
  const salesByProduct = useMemo(() => {
    const map = {};
    sales.forEach((sale) => {
      sale.items?.forEach((item) => {
        map[item.product_name] = (map[item.product_name] || 0) + (item.quantity * item.price);
      });
    });
    return Object.entries(map).map(([name, value]) => ({ name, value: Number(value.toFixed(2)) }));
  }, [sales]);

  // Purchases by month for bar chart
  const purchasesByMonth = useMemo(() => {
    const map = {};
    purchases.forEach((p) => {
      const month = p.date?.substring(0, 7) || "Невідомо";
      map[month] = (map[month] || 0) + (p.total || 0);
    });
    return Object.entries(map).sort().map(([month, total]) => ({ month, total: Number(total.toFixed(2)) }));
  }, [purchases]);

  const salesByMonth = useMemo(() => {
    const map = {};
    sales.forEach((s) => {
      const month = s.date?.substring(0, 7) || "Невідомо";
      map[month] = (map[month] || 0) + (s.total || 0);
    });
    return Object.entries(map).sort().map(([month, total]) => ({ month, total: Number(total.toFixed(2)) }));
  }, [sales]);

  // Combined chart data
  const chartData = useMemo(() => {
    const months = new Set([
      ...purchasesByMonth.map((p) => p.month),
      ...salesByMonth.map((s) => s.month),
    ]);
    return Array.from(months).sort().map((month) => ({
      month,
      purchases: purchasesByMonth.find((p) => p.month === month)?.total || 0,
      sales: salesByMonth.find((s) => s.month === month)?.total || 0,
    }));
  }, [purchasesByMonth, salesByMonth]);

  if (loadingP || loadingS) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-28 rounded-xl" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Звіти</h1>
        <p className="text-sm text-slate-500 mt-1">Аналітика та статистика</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard title="Закупівлі" value={`${totalPurchases.toFixed(2)} ₴`} icon={TrendingDown} color="bg-red-500" />
        <StatCard title="Продажі" value={`${totalSales.toFixed(2)} ₴`} icon={TrendingUp} color="bg-emerald-500" />
        <StatCard
          title="Прибуток"
          value={`${profit.toFixed(2)} ₴`}
          icon={BarChart3}
          color={profit >= 0 ? "bg-emerald-500" : "bg-red-500"}
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200/60 p-6">
          <h3 className="text-sm font-semibold text-slate-800 mb-4">Закупівлі та продажі по місяцях</h3>
          {chartData.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-8">Немає даних</p>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#94a3b8" }} />
                <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} />
                <Tooltip
                  contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0", fontSize: 12 }}
                  formatter={(value) => [`${value.toFixed(2)} ₴`]}
                />
                <Bar dataKey="purchases" name="Закупівлі" fill="#ef4444" radius={[4, 4, 0, 0]} />
                <Bar dataKey="sales" name="Продажі" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200/60 p-6">
          <h3 className="text-sm font-semibold text-slate-800 mb-4">Продажі по товарах</h3>
          {salesByProduct.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-8">Немає даних</p>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie
                  data={salesByProduct}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {salesByProduct.map((_, idx) => (
                    <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0", fontSize: 12 }}
                  formatter={(value) => [`${value.toFixed(2)} ₴`]}
                />
              </PieChart>
            </ResponsiveContainer>
          )}
          <div className="flex flex-wrap gap-2 mt-4 justify-center">
            {salesByProduct.map((item, idx) => (
              <div key={item.name} className="flex items-center gap-1.5 text-xs">
                <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[idx % COLORS.length] }} />
                <span className="text-slate-600">{item.name}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Inventory summary */}
      <div className="bg-white rounded-xl border border-slate-200/60 p-6">
        <h3 className="text-sm font-semibold text-slate-800 mb-4">Зведена таблиця залишків</h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-100">
                <th className="text-left text-xs font-semibold text-slate-500 uppercase px-4 py-2">Товар</th>
                <th className="text-center text-xs font-semibold text-slate-500 uppercase px-4 py-2">На складі</th>
                <th className="text-center text-xs font-semibold text-slate-500 uppercase px-4 py-2">В магазині</th>
                <th className="text-center text-xs font-semibold text-slate-500 uppercase px-4 py-2">Разом</th>
              </tr>
            </thead>
            <tbody>
              {warehouse.map((w) => {
                const storeItem = store.find((s) => s.product_id === w.product_id);
                const storeQty = storeItem?.quantity || 0;
                return (
                  <tr key={w.id} className="border-b border-slate-50 hover:bg-slate-50/50">
                    <td className="px-4 py-2.5 text-sm font-medium text-slate-800">{w.product_name}</td>
                    <td className="px-4 py-2.5 text-sm text-center text-slate-600">{w.quantity}</td>
                    <td className="px-4 py-2.5 text-sm text-center text-slate-600">{storeQty}</td>
                    <td className="px-4 py-2.5 text-sm text-center font-semibold text-slate-900">{w.quantity + storeQty}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
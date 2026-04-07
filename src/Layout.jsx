import { supabase } from '@/api/supabaseClient';
import { LogOut } from 'lucide-react';
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import {
  LayoutDashboard, Package, Truck, ShoppingCart,
  Warehouse, Store, Receipt, BarChart3,
  ArrowLeftRight, Menu, X, ChevronRight,
  ChefHat, Factory
} from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { name: "Dashboard", label: "Головна", icon: LayoutDashboard },
  { name: "Products", label: "Товари", icon: Package },
  { name: "Suppliers", label: "Постачальники", icon: Truck },
  { name: "Purchases", label: "Закупівлі", icon: ShoppingCart },
  { name: "WarehousePage", label: "Склад", icon: Warehouse },
  { name: "StorePage", label: "Магазин", icon: Store },
  { name: "Transfers", label: "Переміщення", icon: ArrowLeftRight },
  { name: "Recipes", label: "Рецептури", icon: ChefHat },
  { name: "Production", label: "Виробництво", icon: Factory },
  { name: "Sales", label: "Продаж", icon: Receipt },
  { name: "Reports", label: "Звіти", icon: BarChart3 },
];

export default function Layout({ children, currentPageName }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-40 lg:hidden backdrop-blur-sm"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={cn(
        "fixed inset-y-0 left-0 z-50 w-64 bg-slate-900 text-white transform transition-transform duration-300 ease-out lg:translate-x-0 lg:static lg:z-auto flex flex-col",
        sidebarOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="p-6 flex items-center justify-between border-b border-slate-700/50">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-amber-500 flex items-center justify-center">
              <Package className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-lg tracking-tight">Облік</h1>
              <p className="text-[11px] text-slate-400 -mt-0.5">Система управління</p>
            </div>
          </div>
          <button className="lg:hidden text-slate-400 hover:text-white" onClick={() => setSidebarOpen(false)}>
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = currentPageName === item.name;
            return (
              <Link
                key={item.name}
                to={createPageUrl(item.name)}
                onClick={() => setSidebarOpen(false)}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200",
                  isActive
                    ? "bg-amber-500/15 text-amber-400"
                    : "text-slate-400 hover:text-white hover:bg-slate-800"
                )}
              >
                <item.icon className={cn("w-[18px] h-[18px]", isActive && "text-amber-400")} />
                <span>{item.label}</span>
                {isActive && <ChevronRight className="w-4 h-4 ml-auto text-amber-400/60" />}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-700/50">
          <div className="bg-slate-800 rounded-lg p-3">
            <p className="text-xs text-slate-400">Версія 1.0</p>
            <p className="text-[11px] text-slate-500 mt-0.5">Облік сировини та продукції</p>
            <button
                onClick={() => supabase.auth.signOut()}
                className="mt-2 flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-colors"
            >
             <LogOut className="w-3 h-3" />
             Вийти
            </button>
          </div>
        </div>
      </aside>

      <main className="flex-1 min-h-screen flex flex-col">
        <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-slate-200/60 px-4 lg:px-8 h-14 flex items-center">
          <button
            className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu className="w-5 h-5" />
          </button>
          <h2 className="text-sm font-semibold text-slate-800 ml-2 lg:ml-0">
            {navItems.find((i) => i.name === currentPageName)?.label || ""}
          </h2>
        </header>

        <div className="flex-1 p-4 lg:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
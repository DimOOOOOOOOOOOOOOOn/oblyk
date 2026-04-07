import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { db } from "@/api/db";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Plus, Factory, AlertTriangle, ArrowRight, CheckCircle2, ShoppingCart } from "lucide-react";
import EmptyState from "@/components/shared/EmptyState";
import { formatUnit } from "@/components/shared/UnitLabel";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

export default function Production() {
  const [showForm, setShowForm] = useState(false);
  const [selectedRecipe, setSelectedRecipe] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const queryClient = useQueryClient();

  const { data: recipes = [], isLoading: loadingRecipes } = useQuery({
    queryKey: ["recipes"],
    queryFn: () => db.entities.Recipe.list(),
  });
  const { data: batches = [], isLoading: loadingBatches } = useQuery({
    queryKey: ["batches"],
    queryFn: () => db.entities.ProductionBatch.list("-created_date"),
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

  // Compute ingredient availability for a recipe + quantity
  const computeIngredients = (recipe, qty) => {
    if (!recipe) return [];
    const batches_count = qty / (recipe.output_quantity || 1);
    return (recipe.ingredients || []).map((ing) => {
      const needed = ing.quantity * batches_count;
      const warehouseItem = warehouse.find((w) => w.product_id === ing.ingredient_id);
      const available = warehouseItem?.quantity || 0;
      return {
        ...ing,
        needed: Math.round(needed * 100) / 100,
        available,
        enough: available >= needed,
        short: Math.max(0, Math.round((needed - available) * 100) / 100),
      };
    });
  };

  const ingredientStatus = selectedRecipe ? computeIngredients(selectedRecipe, quantity) : [];
  const canProduce = ingredientStatus.length > 0 && ingredientStatus.every((i) => i.enough);
  const hasMissing = ingredientStatus.some((i) => !i.enough);

  const produceMutation = useMutation({
    mutationFn: async ({ recipe, qty }) => {
      const batches_count = qty / (recipe.output_quantity || 1);
      const ingredientsConsumed = [];

      // Deduct ingredients from warehouse
      for (const ing of recipe.ingredients || []) {
        const needed = ing.quantity * batches_count;
        const wItem = warehouse.find((w) => w.product_id === ing.ingredient_id);
        if (!wItem) throw new Error(`Немає ${ing.ingredient_name} на складі`);
        if (wItem.quantity < needed) throw new Error(`Недостатньо ${ing.ingredient_name}: потрібно ${needed}, є ${wItem.quantity}`);
        await db.entities.Warehouse.update(wItem.id, { quantity: Math.round((wItem.quantity - needed) * 100) / 100 });
        ingredientsConsumed.push({ ingredient_id: ing.ingredient_id, ingredient_name: ing.ingredient_name, quantity_used: needed });
      }

      // Add finished product to store
      const product = products.find((p) => p.id === recipe.product_id);
      const storeItem = store.find((s) => s.product_id === recipe.product_id);
      if (storeItem) {
        await db.entities.Store.update(storeItem.id, { quantity: storeItem.quantity + qty });
      } else {
        await db.entities.Store.create({
          product_id: recipe.product_id,
          product_name: recipe.product_name,
          product_unit: product?.unit || "pcs",
          quantity: qty,
        });
      }

      await db.entities.ProductionBatch.create({
        product_id: recipe.product_id,
        product_name: recipe.product_name,
        quantity: qty,
        status: "completed",
        started_at: new Date().toISOString(),
        ingredients_consumed: ingredientsConsumed,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["warehouse"] });
      queryClient.invalidateQueries({ queryKey: ["store"] });
      queryClient.invalidateQueries({ queryKey: ["batches"] });
      setShowForm(false);
      setSelectedRecipe(null);
      setQuantity(1);
    },
  });

  return (
    <div className="max-w-5xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Виробництво</h1>
          <p className="text-sm text-slate-500 mt-1">Виробництво готової продукції зі складу</p>
        </div>
        <Button onClick={() => setShowForm(true)} className="bg-slate-900 hover:bg-slate-800" disabled={recipes.length === 0}>
          <Plus className="w-4 h-4 mr-2" /> Виготовити
        </Button>
      </div>

      {recipes.length === 0 && !loadingRecipes && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-700 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4" />
          Спочатку створіть рецептури у{" "}
          <Link to={createPageUrl("Recipes")} className="font-semibold underline">Рецептурах</Link>
        </div>
      )}

      {loadingBatches ? (
        <div className="space-y-3">{[1,2].map(i=><Skeleton key={i} className="h-20 rounded-xl"/>)}</div>
      ) : batches.length === 0 ? (
        <EmptyState icon={Factory} title="Немає виробництва" description="Виготовте першу партію товарів" />
      ) : (
        <div className="space-y-3">
          {batches.map((batch) => (
            <div key={batch.id} className="bg-white rounded-xl border border-slate-200/60 p-5 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-emerald-100 flex items-center justify-center">
                    <Factory className="w-4 h-4 text-emerald-600" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-800">{batch.product_name}</p>
                    <p className="text-xs text-slate-400">{batch.started_at ? new Date(batch.started_at).toLocaleString("uk-UA") : ""}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-lg font-bold text-slate-900">{batch.quantity} шт</span>
                  <Badge className="bg-green-100 text-green-700 border-green-200"><CheckCircle2 className="w-3 h-3 mr-1" />Готово</Badge>
                </div>
              </div>
              {batch.ingredients_consumed?.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {batch.ingredients_consumed.map((ic, idx) => (
                    <span key={idx} className="text-xs bg-slate-50 border border-slate-100 rounded px-2 py-1 text-slate-500">
                      -{ic.quantity_used} {ic.ingredient_name}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Production dialog */}
      <Dialog open={showForm} onOpenChange={() => { setShowForm(false); setSelectedRecipe(null); setQuantity(1); }}>
        <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Виготовити партію</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Продукція</Label>
              <Select value={selectedRecipe?.id || ""} onValueChange={(v) => { setSelectedRecipe(recipes.find(r => r.id === v)); setQuantity(1); }}>
                <SelectTrigger><SelectValue placeholder="Оберіть рецептуру" /></SelectTrigger>
                <SelectContent>{recipes.map(r => <SelectItem key={r.id} value={r.id}>{r.product_name}</SelectItem>)}</SelectContent>
              </Select>
            </div>

            {selectedRecipe && (
              <div className="space-y-2">
                <Label>Кількість (шт)</Label>
                <Input type="number" min="1" value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))} />
              </div>
            )}

            {selectedRecipe && ingredientStatus.length > 0 && (
              <div className="space-y-2">
                <Label>Потрібні інгредієнти</Label>
                <div className="space-y-2">
                  {ingredientStatus.map((ing, idx) => (
                    <div key={idx} className={cn(
                      "flex items-center justify-between rounded-lg px-3 py-2.5 border text-sm",
                      ing.enough ? "bg-green-50 border-green-200" : "bg-red-50 border-red-200"
                    )}>
                      <div className="flex items-center gap-2">
                        {ing.enough
                          ? <CheckCircle2 className="w-3.5 h-3.5 text-green-500" />
                          : <AlertTriangle className="w-3.5 h-3.5 text-red-500" />}
                        <span className="font-medium text-slate-700">{ing.ingredient_name}</span>
                      </div>
                      <div className="text-right">
                        <span className={cn("font-semibold", ing.enough ? "text-green-700" : "text-red-700")}>
                          {ing.needed} {formatUnit(ing.ingredient_unit)}
                        </span>
                        <p className="text-xs text-slate-400">є: {ing.available}</p>
                      </div>
                    </div>
                  ))}
                </div>

                {hasMissing && (
                  <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-700 space-y-1">
                    <p className="font-semibold flex items-center gap-1"><ShoppingCart className="w-3.5 h-3.5" /> Потрібно замовити зі складу або закупити:</p>
                    {ingredientStatus.filter(i => !i.enough).map((ing, idx) => (
                      <p key={idx}>{ing.ingredient_name}: не вистачає <strong>{ing.short} {formatUnit(ing.ingredient_unit)}</strong></p>
                    ))}
                    <Link to={createPageUrl("Purchases")} className="inline-block mt-1 text-amber-800 font-semibold underline">
                      → Перейти до закупівель
                    </Link>
                  </div>
                )}
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setShowForm(false); setSelectedRecipe(null); setQuantity(1); }}>Скасувати</Button>
            <Button
              className="bg-emerald-600 hover:bg-emerald-700"
              disabled={!selectedRecipe || !canProduce || produceMutation.isPending}
              onClick={() => produceMutation.mutate({ recipe: selectedRecipe, qty: quantity })}
            >
              {produceMutation.isPending ? "Виробляємо..." : canProduce ? "Виготовити" : "Недостатньо інгредієнтів"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
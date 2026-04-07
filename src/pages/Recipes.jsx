import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { db } from "@/api/db";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Plus, ChefHat, Trash2, Pencil, ArrowRight } from "lucide-react";
import EmptyState from "@/components/shared/EmptyState";
import { formatUnit } from "@/components/shared/UnitLabel";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export default function Recipes() {
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const queryClient = useQueryClient();

  const { data: recipes = [], isLoading } = useQuery({
    queryKey: ["recipes"],
    queryFn: () => db.entities.Recipe.list(),
  });
  const { data: products = [] } = useQuery({
    queryKey: ["products"],
    queryFn: () => db.entities.Product.list(),
  });

  const finishedProducts = products.filter((p) => p.type === "finished_product");
  const rawMaterials = products.filter((p) => p.type === "raw_material");

  const emptyForm = {
    product_id: "",
    output_quantity: 1,
    ingredients: [{ ingredient_id: "", quantity: 0 }],
  };
  const [form, setForm] = useState(emptyForm);

  const openEdit = (recipe) => {
    setForm({
      product_id: recipe.product_id,
      output_quantity: recipe.output_quantity || 1,
      ingredients: recipe.ingredients?.map((i) => ({ ingredient_id: i.ingredient_id, quantity: i.quantity })) || [],
    });
    setEditing(recipe);
  };

  const addIngredient = () => setForm({ ...form, ingredients: [...form.ingredients, { ingredient_id: "", quantity: 0 }] });
  const removeIngredient = (idx) => setForm({ ...form, ingredients: form.ingredients.filter((_, i) => i !== idx) });
  const updateIngredient = (idx, field, value) => {
    const newIng = [...form.ingredients];
    newIng[idx] = { ...newIng[idx], [field]: value };
    setForm({ ...form, ingredients: newIng });
  };

  const buildPayload = () => {
    const product = products.find((p) => p.id === form.product_id);
    return {
      product_id: form.product_id,
      product_name: product?.name || "",
      output_quantity: Number(form.output_quantity),
      ingredients: form.ingredients.map((ing) => {
        const raw = products.find((p) => p.id === ing.ingredient_id);
        return {
          ingredient_id: ing.ingredient_id,
          ingredient_name: raw?.name || "",
          ingredient_unit: raw?.unit || "",
          quantity: Number(ing.quantity),
        };
      }),
    };
  };

  const createMutation = useMutation({
    mutationFn: (data) => db.entities.Recipe.create(data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["recipes"] }); setShowForm(false); setForm(emptyForm); },
  });
  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => db.entities.Recipe.update(id, data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["recipes"] }); setEditing(null); setForm(emptyForm); },
  });
  const deleteMutation = useMutation({
    mutationFn: (id) => db.entities.Recipe.delete(id),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["recipes"] }); setDeleting(null); },
  });

  const RecipeFormContent = () => (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Готова продукція</Label>
          <Select value={form.product_id} onValueChange={(v) => setForm({ ...form, product_id: v })}>
            <SelectTrigger><SelectValue placeholder="Оберіть" /></SelectTrigger>
            <SelectContent>{finishedProducts.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Вихід (к-сть)</Label>
          <Input type="number" min="1" value={form.output_quantity} onChange={(e) => setForm({ ...form, output_quantity: e.target.value })} />
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label>Інгредієнти</Label>
          <Button type="button" variant="outline" size="sm" onClick={addIngredient}><Plus className="w-3 h-3 mr-1" /> Додати</Button>
        </div>
        {form.ingredients.map((ing, idx) => (
          <div key={idx} className="flex items-end gap-2 bg-slate-50 rounded-lg p-3">
            <div className="flex-1 space-y-1.5">
              <Label className="text-xs">Інгредієнт</Label>
              <Select value={ing.ingredient_id} onValueChange={(v) => updateIngredient(idx, "ingredient_id", v)}>
                <SelectTrigger className="h-9"><SelectValue placeholder="Оберіть" /></SelectTrigger>
                <SelectContent>{rawMaterials.map((p) => <SelectItem key={p.id} value={p.id}>{p.name} ({formatUnit(p.unit)})</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="w-28 space-y-1.5">
              <Label className="text-xs">К-сть на {form.output_quantity} шт</Label>
              <Input type="number" min="0" step="0.01" className="h-9" value={ing.quantity} onChange={(e) => updateIngredient(idx, "quantity", e.target.value)} />
            </div>
            {form.ingredients.length > 1 && (
              <Button type="button" variant="ghost" size="icon" className="h-9 w-9" onClick={() => removeIngredient(idx)}>
                <Trash2 className="w-3.5 h-3.5 text-red-400" />
              </Button>
            )}
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="max-w-5xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Рецептури</h1>
          <p className="text-sm text-slate-500 mt-1">Склад інгредієнтів для виробництва</p>
        </div>
        <Button onClick={() => setShowForm(true)} className="bg-slate-900 hover:bg-slate-800">
          <Plus className="w-4 h-4 mr-2" /> Нова рецептура
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-3">{[1,2].map(i=><Skeleton key={i} className="h-28 rounded-xl"/>)}</div>
      ) : recipes.length === 0 ? (
        <EmptyState icon={ChefHat} title="Немає рецептур" description="Додайте рецептури для виробництва товарів" />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {recipes.map((recipe) => (
            <div key={recipe.id} className="bg-white rounded-xl border border-slate-200/60 p-5 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-9 h-9 rounded-xl bg-violet-100 flex items-center justify-center">
                    <ChefHat className="w-4.5 h-4.5 text-violet-600" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-800">{recipe.product_name}</h3>
                    <p className="text-xs text-slate-400">Вихід: {recipe.output_quantity} шт</p>
                  </div>
                </div>
                <div className="flex gap-1">
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(recipe)}>
                    <Pencil className="w-3.5 h-3.5 text-slate-400" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setDeleting(recipe)}>
                    <Trash2 className="w-3.5 h-3.5 text-red-400" />
                  </Button>
                </div>
              </div>
              <div className="space-y-1.5">
                {recipe.ingredients?.map((ing, idx) => (
                  <div key={idx} className="flex items-center gap-2 text-xs">
                    <ArrowRight className="w-3 h-3 text-slate-300" />
                    <span className="text-slate-600">{ing.ingredient_name}</span>
                    <span className="ml-auto font-medium text-slate-700">{ing.quantity} {formatUnit(ing.ingredient_unit)}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create dialog */}
      <Dialog open={showForm} onOpenChange={() => { setShowForm(false); setForm(emptyForm); }}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Нова рецептура</DialogTitle></DialogHeader>
          <RecipeFormContent />
          <DialogFooter>
            <Button variant="outline" onClick={() => { setShowForm(false); setForm(emptyForm); }}>Скасувати</Button>
            <Button className="bg-slate-900 hover:bg-slate-800"
              disabled={!form.product_id || form.ingredients.some(i => !i.ingredient_id || !i.quantity) || createMutation.isPending}
              onClick={() => createMutation.mutate(buildPayload())}>Зберегти</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit dialog */}
      <Dialog open={!!editing} onOpenChange={() => { setEditing(null); setForm(emptyForm); }}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Редагувати рецептуру</DialogTitle></DialogHeader>
          <RecipeFormContent />
          <DialogFooter>
            <Button variant="outline" onClick={() => { setEditing(null); setForm(emptyForm); }}>Скасувати</Button>
            <Button className="bg-slate-900 hover:bg-slate-800"
              disabled={!form.product_id || form.ingredients.some(i => !i.ingredient_id || !i.quantity) || updateMutation.isPending}
              onClick={() => updateMutation.mutate({ id: editing.id, data: buildPayload() })}>Зберегти</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleting} onOpenChange={() => setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Видалити рецептуру?</AlertDialogTitle>
            <AlertDialogDescription>Рецептуру "{deleting?.product_name}" буде видалено.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Скасувати</AlertDialogCancel>
            <AlertDialogAction className="bg-red-600 hover:bg-red-700" onClick={() => deleteMutation.mutate(deleting.id)}>Видалити</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";

export default function SupplierForm({ open, onClose, onSubmit, supplier }) {
  const [form, setForm] = useState(supplier || {
    name: "", phone: "", email: "", address: "",
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(form);
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{supplier ? "Редагувати постачальника" : "Новий постачальник"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Назва</Label>
            <Input value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="ТОВ Сировина" required />
          </div>
          <div className="space-y-2">
            <Label>Телефон</Label>
            <Input value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="+380..." />
          </div>
          <div className="space-y-2">
            <Label>Email</Label>
            <Input type="email" value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="email@company.com" />
          </div>
          <div className="space-y-2">
            <Label>Адреса</Label>
            <Input value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder="м. Київ" />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Скасувати</Button>
            <Button type="submit" className="bg-slate-900 hover:bg-slate-800">Зберегти</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
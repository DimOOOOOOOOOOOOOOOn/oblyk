import React from "react";

const unitMap = {
  kg: "кг", g: "г", l: "л", ml: "мл", pcs: "шт"
};

const typeMap = {
  raw_material: "Сировина",
  finished_product: "Готова продукція"
};

export function formatUnit(unit) {
  return unitMap[unit] || unit;
}

export function formatType(type) {
  return typeMap[type] || type;
}

export default function UnitLabel({ unit }) {
  return <span>{formatUnit(unit)}</span>;
}
"use client";
import { Minus, Plus } from "lucide-react";

export function QtyStepper({ value, onChange, min = 1, max = 20 }: { value: number; onChange: (n: number) => void; min?: number; max?: number }) {
  return (
    <div className="qty" role="group" aria-label="Cantidad">
      <button type="button" onClick={() => onChange(Math.max(min, value - 1))} aria-label="Quitar uno" disabled={value <= min}>
        <Minus size={16} />
      </button>
      <span aria-live="polite">{value}</span>
      <button type="button" onClick={() => onChange(Math.min(max, value + 1))} aria-label="Añadir uno" disabled={value >= max}>
        <Plus size={16} />
      </button>
    </div>
  );
}

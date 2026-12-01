"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { CartLine, Product, ProductSize } from "@/types";
import { track } from "@/lib/track";

interface CartCtx {
  lines: CartLine[];
  count: number;
  total: number;
  hasUnpriced: boolean;
  open: boolean;
  setOpen: (v: boolean) => void;
  add: (p: Product, size?: ProductSize, qty?: number) => void;
  setQty: (key: string, qty: number) => void;
  remove: (key: string) => void;
  clear: () => void;
  bump: number; // cambia al añadir (para animar el icono)
}

const Ctx = createContext<CartCtx | null>(null);
const KEY = "omr-cart-v1";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [open, setOpen] = useState(false);
  const [bump, setBump] = useState(0);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setLines(JSON.parse(raw));
    } catch {}
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(lines));
    } catch {}
  }, [lines]);

  const add = useCallback((p: Product, size?: ProductSize, qty = 1) => {
    const s = size ?? p.sizes[0];
    const key = p.id + "|" + (s?.id ?? "");
    setLines((ls) => {
      const found = ls.find((l) => l.key === key);
      if (found) return ls.map((l) => (l.key === key ? { ...l, qty: l.qty + qty } : l));
      return [
        ...ls,
        { key, productId: p.id, name: p.name, image: p.image, sizeId: s?.id, sizeLabel: s?.label, unitPrice: s?.price ?? null, qty },
      ];
    });
    setBump((b) => b + 1);
    track("AddToCart", { content_ids: [p.id], content_name: p.name, content_type: "product", value: (s?.price ?? 0) * qty, currency: "EUR" });
  }, []);

  const value = useMemo<CartCtx>(() => {
    const count = lines.reduce((a, l) => a + l.qty, 0);
    const total = lines.reduce((a, l) => a + (l.unitPrice ?? 0) * l.qty, 0);
    return {
      lines,
      count,
      total,
      hasUnpriced: lines.some((l) => l.unitPrice == null),
      open,
      setOpen,
      add,
      setQty: (key, qty) =>
        setLines((ls) => (qty <= 0 ? ls.filter((l) => l.key !== key) : ls.map((l) => (l.key === key ? { ...l, qty } : l)))),
      remove: (key) => setLines((ls) => ls.filter((l) => l.key !== key)),
      clear: () => setLines([]),
      bump,
    };
  }, [lines, open, add, bump]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCart fuera de CartProvider");
  return c;
}

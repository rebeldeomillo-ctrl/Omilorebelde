"use client";
/**
 * ALMACÉN DEL PANEL /admin.
 * Hoy guarda todo en el navegador (localStorage) a partir de los datos de prueba.
 * Para conectar el backend: sustituir `load`/`persist` y cada acción por
 * llamadas a la API manteniendo los mismos nombres y tipos.
 */
import { createContext, useContext, useEffect, useMemo, useReducer, useState } from "react";
import type {
  BusinessSettings,
  Customer,
  Invoice,
  Order,
  OrderStatus,
  Product,
  StockItem,
  StockMove,
  Supplier,
} from "@/types";
import { PRODUCTS } from "@/data/products";
import { BUSINESS } from "@/data/business";
import {
  demoCounterSales,
  demoCustomers,
  demoInvoices,
  demoMoves,
  demoOrders,
  demoStock,
  demoSuppliers,
} from "@/data/demo";

export interface AdminState {
  products: Product[];
  orders: Order[];
  customers: Customer[];
  stock: StockItem[];
  moves: StockMove[];
  suppliers: Supplier[];
  invoices: Invoice[];
  settings: BusinessSettings;
  counterSales: number[];
}

type Action =
  | { type: "reset"; state: AdminState }
  | { type: "upsertProduct"; product: Product }
  | { type: "deleteProduct"; id: string }
  | { type: "moveProduct"; id: string; dir: -1 | 1 }
  | { type: "upsertOrder"; order: Order }
  | { type: "setOrderStatus"; id: string; status: OrderStatus }
  | { type: "upsertCustomer"; customer: Customer }
  | { type: "upsertStock"; item: StockItem }
  | { type: "addMove"; move: StockMove }
  | { type: "upsertSupplier"; supplier: Supplier }
  | { type: "upsertInvoice"; invoice: Invoice }
  | { type: "saveSettings"; settings: BusinessSettings };

const upsert = <T extends { id: string }>(list: T[], item: T) =>
  list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [item, ...list];

function reducer(s: AdminState, a: Action): AdminState {
  switch (a.type) {
    case "reset":
      return a.state;
    case "upsertProduct":
      return { ...s, products: upsert(s.products, a.product).sort((x, y) => x.sort - y.sort) };
    case "deleteProduct":
      return { ...s, products: s.products.filter((p) => p.id !== a.id) };
    case "moveProduct": {
      const p = s.products.find((x) => x.id === a.id);
      if (!p) return s;
      const same = s.products.filter((x) => x.category === p.category).sort((x, y) => x.sort - y.sort);
      const i = same.findIndex((x) => x.id === a.id);
      const j = i + a.dir;
      if (j < 0 || j >= same.length) return s;
      const other = same[j];
      return {
        ...s,
        products: s.products
          .map((x) => (x.id === p.id ? { ...x, sort: other.sort } : x.id === other.id ? { ...x, sort: p.sort } : x))
          .sort((x, y) => x.sort - y.sort),
      };
    }
    case "upsertOrder":
      return { ...s, orders: upsert(s.orders, a.order) };
    case "setOrderStatus":
      return {
        ...s,
        orders: s.orders.map((o) =>
          o.id === a.id ? { ...o, status: a.status, paid: a.status === "entregado" ? true : o.paid } : o,
        ),
      };
    case "upsertCustomer":
      return { ...s, customers: upsert(s.customers, a.customer) };
    case "upsertStock":
      return { ...s, stock: upsert(s.stock, a.item) };
    case "addMove": {
      const sign = a.move.type === "entrada" ? 1 : -1;
      return {
        ...s,
        moves: [a.move, ...s.moves],
        stock: s.stock.map((i) =>
          i.id === a.move.itemId ? { ...i, qty: Math.max(0, +(i.qty + sign * a.move.qty).toFixed(3)) } : i,
        ),
      };
    }
    case "upsertSupplier":
      return { ...s, suppliers: upsert(s.suppliers, a.supplier) };
    case "upsertInvoice":
      return { ...s, invoices: upsert(s.invoices, a.invoice) };
    case "saveSettings":
      return { ...s, settings: a.settings };
  }
}

export function initialAdminState(): AdminState {
  return {
    products: PRODUCTS.map((p) => ({ ...p })),
    orders: demoOrders(),
    customers: demoCustomers(),
    stock: demoStock(),
    moves: demoMoves(),
    suppliers: demoSuppliers(),
    invoices: demoInvoices(),
    settings: structuredClone(BUSINESS),
    counterSales: demoCounterSales(),
  };
}

const KEY = "omr-admin-v1";

interface Ctx {
  state: AdminState;
  ready: boolean;
  dispatch: React.Dispatch<Action>;
  resetDemo: () => void;
}
const AdminCtx = createContext<Ctx | null>(null);

export function AdminStoreProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, initialAdminState);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) dispatch({ type: "reset", state: { ...initialAdminState(), ...JSON.parse(raw) } });
    } catch {}
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      // Fotos grandes pueden llenar el almacenamiento local: se ignora en la demo.
    }
  }, [state, ready]);

  const value = useMemo<Ctx>(
    () => ({
      state,
      ready,
      dispatch,
      resetDemo: () => {
        try {
          localStorage.removeItem(KEY);
        } catch {}
        dispatch({ type: "reset", state: initialAdminState() });
      },
    }),
    [state, ready],
  );
  return <AdminCtx.Provider value={value}>{children}</AdminCtx.Provider>;
}

export function useAdmin() {
  const c = useContext(AdminCtx);
  if (!c) throw new Error("useAdmin fuera de AdminStoreProvider");
  return c;
}

/* ───────── utilidades de cálculo ───────── */

export function orderTotal(o: Order): number {
  return o.lines.reduce((a, l) => a + (l.unitPrice ?? 0) * l.qty, 0);
}

export function invoiceTotals(inv: Invoice) {
  const byRate = new Map<number, { base: number; vat: number; total: number }>();
  for (const l of inv.lines) {
    const total = l.qty * l.unitPrice;
    const base = total / (1 + l.vat / 100);
    const r = byRate.get(l.vat) ?? { base: 0, vat: 0, total: 0 };
    r.base += base;
    r.vat += total - base;
    r.total += total;
    byRate.set(l.vat, r);
  }
  const rows = [...byRate.entries()].map(([rate, v]) => ({ rate, ...v }));
  return {
    rows,
    base: rows.reduce((a, r) => a + r.base, 0),
    vat: rows.reduce((a, r) => a + r.vat, 0),
    total: rows.reduce((a, r) => a + r.total, 0),
  };
}

export function nextInvoiceNumber(invoices: Invoice[], type: Invoice["type"], settings: BusinessSettings) {
  const prefix = (type === "completa" ? settings.invoiceSeries.completa : settings.invoiceSeries.simplificada) + new Date().getFullYear() + "-";
  const max = invoices
    .filter((i) => i.number.startsWith(prefix))
    .reduce((m, i) => Math.max(m, parseInt(i.number.slice(prefix.length), 10) || 0), 0);
  return prefix + String(max + 1).padStart(4, "0");
}

export const STATUS_META: Record<OrderStatus, { label: string; tone: string }> = {
  nuevo: { label: "Nuevo", tone: "orange" },
  confirmado: { label: "Confirmado", tone: "yellow" },
  obrador: { label: "En obrador", tone: "brown" },
  listo: { label: "Listo", tone: "green" },
  entregado: { label: "Entregado", tone: "muted" },
  cancelado: { label: "Cancelado", tone: "red" },
};
export const STATUS_ORDER: OrderStatus[] = ["nuevo", "confirmado", "obrador", "listo", "entregado", "cancelado"];

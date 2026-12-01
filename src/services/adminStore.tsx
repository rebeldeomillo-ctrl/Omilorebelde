"use client";
/**
 * ALMACÉN DEL PANEL /admin.
 * Hoy guarda todo en el navegador (localStorage) a partir de los datos de prueba.
 * Para conectar el backend: sustituir `load`/`persist` y cada acción por
 * llamadas a la API manteniendo los mismos nombres y tipos.
 */
import { createContext, useContext, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { useAdminAuth } from "./adminAuth";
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
import { BUSINESS } from "@/data/business";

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
    // El panel arranca a cero: sin datos de ejemplo. El catálogo llega del servidor.
    products: [],
    orders: [],
    customers: [],
    stock: [],
    moves: [],
    suppliers: [],
    invoices: [],
    settings: structuredClone(BUSINESS),
    counterSales: [0, 0, 0, 0, 0, 0, 0],
  };
}

const KEY = "omr-admin-v2";

/** Todo el estado del panel menos el catálogo (que se guarda aparte). */
function rest(s: AdminState) {
  const { products: _p, ...r } = s;
  void _p;
  return r;
}

interface Ctx {
  state: AdminState;
  ready: boolean;
  dispatch: React.Dispatch<Action>;
  resetDemo: () => void;
  saveState: "idle" | "saving" | "saved" | "error";
  saveError: string | null;
}
const AdminCtx = createContext<Ctx | null>(null);

export function AdminStoreProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, initialAdminState);
  const [ready, setReady] = useState(false);
  const { api } = useAdminAuth();
  const [catalogLoaded, setCatalogLoaded] = useState(false);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [saveError, setSaveError] = useState<string | null>(null);
  const lastSaved = useRef<string>("");
  const lastState = useRef<string>("");
  const latest = useRef(state);
  latest.current = state;

  // 1) estado local (encargos manuales, facturas, inventario) + 2) catálogo desde la nube
  useEffect(() => {
    let local: Partial<AdminState> = {};
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) local = JSON.parse(raw);
    } catch {}
    dispatch({ type: "reset", state: { ...initialAdminState(), ...local, products: [] } });
    setReady(true);
    Promise.all([api("/api/admin/products").then((r) => r.json()), api("/api/admin/state").then((r) => r.json())])
      .then(([d, st]) => {
        const products: Product[] = Array.isArray(d.products) ? d.products : [];
        lastSaved.current = JSON.stringify(products);
        // lo guardado en la nube manda; si aún no hay nada, se sube lo que hubiera en este navegador
        const cloud = st.state && typeof st.state === "object" ? (st.state as Partial<AdminState>) : null;
        const next = { ...latest.current, ...(cloud ?? {}), products };
        lastState.current = cloud ? JSON.stringify(rest(next)) : "";
        dispatch({ type: "reset", state: next });
        setCatalogLoaded(true);
      })
      .catch(() => setSaveError("No se pudieron cargar los datos. Recarga la página."));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // el resto de datos del panel también se guarda en la nube
  useEffect(() => {
    if (!catalogLoaded) return;
    const json = JSON.stringify(rest(state));
    if (json === lastState.current) return;
    setSaveState("saving");
    const t = setTimeout(async () => {
      try {
        const r = await api("/api/admin/state", { method: "PUT", body: JSON.stringify({ state: JSON.parse(json) }) });
        if (!r.ok) throw new Error((await r.json()).error ?? "No se pudo guardar.");
        lastState.current = json;
        setSaveError(null);
        setSaveState("saved");
      } catch (e) {
        setSaveError(e instanceof Error ? e.message : "No se pudo guardar.");
        setSaveState("error");
      }
    }, 900);
    return () => clearTimeout(t);
  }, [state, catalogLoaded, api]);

  // cada cambio en productos se guarda en la nube y la web se actualiza sola
  useEffect(() => {
    if (!catalogLoaded) return;
    const json = JSON.stringify(state.products);
    if (json === lastSaved.current) return;
    setSaveState("saving");
    const t = setTimeout(async () => {
      try {
        const r = await api("/api/admin/products", { method: "PUT", body: json });
        const d = await r.json();
        if (!r.ok) throw new Error(d.error ?? "No se pudo guardar.");
        lastSaved.current = JSON.stringify(d.products);
        if (JSON.stringify(latest.current.products) === json) dispatch({ type: "reset", state: { ...latest.current, products: d.products } });
        setSaveError(null);
        setSaveState("saved");
      } catch (e) {
        setSaveError(e instanceof Error ? e.message : "No se pudo guardar.");
        setSaveState("error");
      }
    }, 900);
    return () => clearTimeout(t);
  }, [state.products, catalogLoaded, api]);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(KEY, JSON.stringify({ ...state, products: [] }));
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
        dispatch({ type: "reset", state: { ...initialAdminState(), products: latest.current.products } });
      },
      saveState,
      saveError,
    }),
    [state, ready, saveState, saveError],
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

"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { CreditCard, Euro, ShoppingBag, RefreshCw, Trophy, Loader2, Trash2 } from "lucide-react";
import { PageHead, StatCard, EmptyState, Modal } from "@/components/admin/ui";
import { useAdminAuth } from "@/services/adminAuth";
import { formatEUR } from "@/lib/format";

interface Line {
  name: string;
  sizeLabel: string;
  qty: number;
  unitPrice: number;
  note?: string;
}
interface WebOrder {
  id: string;
  number: string;
  createdAt: string | null;
  customer: { name: string; phone: string; email?: string };
  pickupDate: string;
  pickupTime: string;
  method?: string;
  address?: string | null;
  message?: string | null;
  notes?: string | null;
  lines: Line[];
  shipping?: number;
  total: number;
  paid: boolean;
  paymentStatus: string;
  status: string;
}
interface Data {
  orders: WebOrder[];
  products: { productId: string; name: string; unitsSold: number; revenue: number }[];
  totals: { paidOrders: number; revenue: number };
}

const STATUS: Record<string, string> = {
  pendiente_pago: "Sin pagar",
  nuevo: "Nuevo",
  confirmado: "Confirmado",
  obrador: "En obrador",
  listo: "Listo",
  entregado: "Entregado",
  cancelado: "Cancelado",
};
const FLOW = ["nuevo", "confirmado", "obrador", "listo", "entregado", "cancelado"];

function fmtDate(iso?: string | null) {
  if (!iso) return "—";
  const d = iso.length === 10 ? new Date(iso + "T12:00:00") : new Date(iso);
  return d.toLocaleDateString("es-ES", { weekday: "short", day: "numeric", month: "short" });
}

export default function PedidosPage() {
  const { api } = useAdminAuth();
  const [data, setData] = useState<Data | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [filter, setFilter] = useState<"pagados" | "todos">("pagados");
  const [loading, setLoading] = useState(false);
  const [toRemove, setToRemove] = useState<WebOrder | null>(null);
  const [removing, setRemoving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const r = await api("/api/admin/orders");
    const d = await r.json().catch(() => ({}));
    setLoading(false);
    if (!r.ok) return setErr(d.error ?? "No se pudieron cargar los pedidos.");
    setErr(null);
    setData(d);
  }, [api]);

  useEffect(() => {
    load();
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, [load]);

  const setStatus = async (id: string, status: string) => {
    setData((d) => d && { ...d, orders: d.orders.map((o) => (o.id === id ? { ...o, status } : o)) });
    await api("/api/admin/orders", { method: "PATCH", body: JSON.stringify({ id, status }) });
  };

  const remove = async () => {
    if (!toRemove) return;
    setRemoving(true);
    const r = await api("/api/admin/orders", { method: "DELETE", body: JSON.stringify({ id: toRemove.id }) });
    setRemoving(false);
    if (!r.ok) {
      const d = await r.json().catch(() => ({}));
      setErr(d.error ?? "No se pudo quitar el pedido.");
    }
    setToRemove(null);
    load();
  };

  const orders = useMemo(() => (data?.orders ?? []).filter((o) => filter === "todos" || o.paid), [data, filter]);
  const today = new Date().toISOString().slice(0, 10);
  const pending = (data?.orders ?? []).filter((o) => o.paid && !["entregado", "cancelado"].includes(o.status));

  return (
    <>
      <PageHead
        eyebrow="Pedidos online · cobrados con Stripe"
        title="Encargos de la web"
        sub="Se actualiza sola cada 30 segundos."
        actions={
          <button className="a-ibtn" onClick={load} aria-label="Actualizar">
            {loading ? <Loader2 className="spin" /> : <RefreshCw />}
          </button>
        }
      />
      {err && <div className="a-note">{err}</div>}

      <div className="a-kpis">
        <StatCard dark icon={Euro} label="Cobrado online" value={formatEUR(data?.totals.revenue ?? 0)} foot="Total histórico" />
        <StatCard icon={CreditCard} label="Pedidos pagados" value={data?.totals.paidOrders ?? 0} foot="Total histórico" />
        <StatCard icon={ShoppingBag} label="Por preparar" value={pending.length} foot={`${pending.filter((o) => o.pickupDate === today).length} para hoy`} />
      </div>

      <div className="a-two a-two-wide" style={{ marginTop: 18 }}>
        <section className="a-card">
          <div className="a-card-h">
            <h2 className="a-section-t">Pedidos</h2>
            <div className="a-seg">
              <button className={filter === "pagados" ? "on" : ""} onClick={() => setFilter("pagados")}>
                Pagados
              </button>
              <button className={filter === "todos" ? "on" : ""} onClick={() => setFilter("todos")}>
                Todos
              </button>
            </div>
          </div>
          {!data ? (
            <p className="a-muted">Cargando…</p>
          ) : orders.length === 0 ? (
            <EmptyState icon={ShoppingBag} title="Aún no hay pedidos" sub="Cuando alguien pague en la web, aparecerá aquí al momento." />
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table className="a-table">
                <thead>
                  <tr>
                    <th>Pedido</th>
                    <th>Cliente</th>
                    <th>Entrega</th>
                    <th>Productos</th>
                    <th className="num">Total</th>
                    <th>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((o) => (
                    <tr key={o.id}>
                      <td>
                        <b>{o.number}</b>
                        <div className="a-small">{fmtDate(o.createdAt)}</div>
                      </td>
                      <td>
                        {o.customer?.name}
                        <div className="a-small">
                          <a href={`tel:${o.customer?.phone}`}>{o.customer?.phone}</a>
                        </div>
                      </td>
                      <td>
                        {fmtDate(o.pickupDate)}
                        <div className="a-small">{o.pickupTime}</div>
                        <div className="a-small">{o.method === "domicilio" ? `A domicilio (+${o.shipping ?? 0} €): ${o.address}` : "En tienda"}</div>
                      </td>
                      <td>
                        {o.lines.map((l, i) => (
                          <div key={i} className="a-small">
                            {l.qty}× {l.name} <span className="a-muted">· {l.sizeLabel}</span>
                            {l.note ? <em> «{l.note}»</em> : null}
                          </div>
                        ))}
                        {o.message && <div className="a-small">Texto: «{o.message}»</div>}
                        {o.notes && <div className="a-small a-muted">{o.notes}</div>}
                      </td>
                      <td className="num">
                        <b>{formatEUR(o.total)}</b>
                        <div className="a-small">{o.paid ? "Pagado ✓" : "Sin pagar"}</div>
                      </td>
                      <td>
                        {o.paid ? (
                          <select className="a-input" value={o.status} onChange={(e) => setStatus(o.id, e.target.value)} aria-label="Estado">
                            {FLOW.map((s) => (
                              <option key={s} value={s}>
                                {STATUS[s]}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span className="a-muted">{STATUS[o.status] ?? o.status}</span>
                        )}
                        <button className="a-quitar" onClick={() => setToRemove(o)}>
                          <Trash2 size={14} /> Quitar
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="a-card">
          <div className="a-card-h">
            <h2 className="a-section-t">
              <Trophy size={18} /> Lo más vendido online
            </h2>
          </div>
          {!data || data.products.length === 0 ? (
            <p className="a-muted">Todavía no hay ventas.</p>
          ) : (
            <table className="a-table">
              <tbody>
                {data.products.map((p) => (
                  <tr key={p.productId}>
                    <td>{p.name}</td>
                    <td className="num">
                      <b>{p.unitsSold}</b> uds
                    </td>
                    <td className="num">{formatEUR(p.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>

      <Modal
        open={!!toRemove}
        onClose={() => setToRemove(null)}
        title={`¿Quitar el pedido ${toRemove?.number ?? ""}?`}
        subtitle="Úsalo solo para pedidos de prueba."
        width={440}
        footer={
          <>
            <button className="btn btn-ghost-dark" onClick={() => setToRemove(null)}>
              Cancelar
            </button>
            <button className="btn a-btn-danger" disabled={removing} onClick={remove}>
              {removing ? <Loader2 className="spin" size={16} /> : <Trash2 size={16} />} Quitar pedido
            </button>
          </>
        }
      >
        <p className="a-muted" style={{ margin: 0 }}>
          Desaparece de esta lista y se resta de <b>Cobrado online</b>, <b>Pedidos pagados</b> y <b>Lo más vendido</b>. No devuelve el dinero: si fue un cobro
          real, devuélvelo desde Stripe.
        </p>
      </Modal>
    </>
  );
}

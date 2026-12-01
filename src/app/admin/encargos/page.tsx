"use client";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CalendarDays, ChevronLeft, ChevronRight, List, Plus, Trash2, AlertTriangle, CalendarClock, MessageSquareQuote, FileText } from "lucide-react";
import Link from "next/link";
import { useAdmin, orderTotal, STATUS_META, STATUS_ORDER } from "@/services/adminStore";
import type { Order, OrderLine, OrderStatus } from "@/types";
import { Drawer, EmptyState, Field, PageHead, Segmented, StatusChip, Toggle, useToast } from "@/components/admin/ui";
import { cx, formatEUR } from "@/lib/format";
import { addDays, formatLong, formatShort, fromISODate, isoOffset, toISODate, WEEKDAYS_SHORT } from "@/lib/dates";

type View = "lista" | "calendario";
type Filter = "activos" | OrderStatus | "todos";

export default function EncargosPage() {
  return (
    <Suspense>
      <Encargos />
    </Suspense>
  );
}

function Encargos() {
  const { state, dispatch } = useAdmin();
  const params = useSearchParams();
  const toast = useToast();
  const [view, setView] = useState<View>("lista");
  const [filter, setFilter] = useState<Filter>("activos");
  const [openId, setOpenId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    const id = params.get("id");
    const st = params.get("estado") as OrderStatus | null;
    if (id) setOpenId(id);
    if (st && STATUS_META[st]) setFilter(st);
    if (params.get("nuevo")) setCreating(true);
  }, [params]);

  const cust = (id: string) => state.customers.find((c) => c.id === id);
  const list = useMemo(() => {
    const l = state.orders.filter((o) =>
      filter === "todos" ? true : filter === "activos" ? !["entregado", "cancelado"].includes(o.status) : o.status === filter,
    );
    return l.sort((a, b) => (a.pickupDate + (a.pickupTime ?? "")).localeCompare(b.pickupDate + (b.pickupTime ?? "")) * (filter === "entregado" ? -1 : 1));
  }, [state.orders, filter]);

  const count = (f: Filter) =>
    state.orders.filter((o) =>
      f === "todos" ? true : f === "activos" ? !["entregado", "cancelado"].includes(o.status) : o.status === f,
    ).length;

  const open = state.orders.find((o) => o.id === openId) ?? null;

  const relDay = (iso: string) => (iso === isoOffset(0) ? "Hoy" : iso === isoOffset(1) ? "Mañana" : formatShort(iso));

  return (
    <>
      <PageHead
        eyebrow="Encargos y reservas"
        title="Encargos"
        sub="Cambia el estado según avanza cada tarta."
        actions={
          <button className="btn" onClick={() => setCreating(true)}>
            <Plus /> Nuevo encargo
          </button>
        }
      />

      <div className="a-toolbar">
        <Segmented
          value={view}
          onChange={setView}
          options={[
            { value: "lista", label: "Lista", icon: List },
            { value: "calendario", label: "Calendario", icon: CalendarDays },
          ]}
        />
      </div>

      {view === "lista" ? (
        <>
          <div className="a-toolbar">
            <div className="a-chips">
              {(["activos", ...STATUS_ORDER, "todos"] as Filter[]).map((f) => (
                <button key={f} className={cx("a-fchip", filter === f && "on")} onClick={() => setFilter(f)}>
                  {f === "activos" ? "Pendientes" : f === "todos" ? "Todos" : STATUS_META[f].label}
                  <b>{count(f)}</b>
                </button>
              ))}
            </div>
          </div>
          <section className="a-card">
            {list.length === 0 ? (
              <EmptyState icon={CalendarClock} title="No hay encargos con este filtro" />
            ) : (
              <>
                <div className="a-table-wrap">
                  <table className="a-table">
                    <thead>
                      <tr>
                        <th>Recogida</th>
                        <th>Cliente</th>
                        <th>Qué lleva</th>
                        <th className="num">Total</th>
                        <th>Estado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {list.map((o) => {
                        const c = cust(o.customerId);
                        return (
                          <tr key={o.id} className="click" onClick={() => setOpenId(o.id)}>
                            <td>
                              <div className="a-strong">{relDay(o.pickupDate)}</div>
                              <div className="a-muted a-small">{o.pickupTime ?? "Sin hora"} · {o.id}</div>
                            </td>
                            <td>
                              <div className="a-strong">{c?.name ?? "—"}</div>
                              {c?.allergies && (
                                <div className="a-small" style={{ color: "var(--rojo)", fontWeight: 650 }}>
                                  ⚠ {c.allergies}
                                </div>
                              )}
                            </td>
                            <td className="a-small">{o.lines.map((l) => `${l.qty}× ${l.name}`).join(", ")}</td>
                            <td className="num a-strong">{totalLabel(o)}</td>
                            <td>
                              <StatusChip status={o.status} />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <div className="a-mcards">
                  {list.map((o) => {
                    const c = cust(o.customerId);
                    return (
                      <button key={o.id} className="a-row" onClick={() => setOpenId(o.id)}>
                        <span className="a-time">{o.pickupTime ?? "—"}</span>
                        <div className="a-row-main">
                          <div className="a-row-t">{c?.name ?? "—"}</div>
                          <div className="a-row-s">
                            {relDay(o.pickupDate)} · {o.lines.map((l) => `${l.qty}× ${l.name}`).join(", ")}
                          </div>
                          {c?.allergies && (
                            <div className="a-row-s" style={{ color: "var(--rojo)", fontWeight: 650 }}>
                              ⚠ {c.allergies}
                            </div>
                          )}
                        </div>
                        <StatusChip status={o.status} />
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </section>
        </>
      ) : (
        <Calendar orders={state.orders} custName={(id) => cust(id)?.name ?? "—"} onOpen={setOpenId} />
      )}

      {open && (
        <OrderDrawer
          order={open}
          onClose={() => setOpenId(null)}
          onStatus={(s) => {
            dispatch({ type: "setOrderStatus", id: open.id, status: s });
            toast(`${open.id}: ${STATUS_META[s].label}`);
          }}
        />
      )}
      {creating && (
        <NewOrder
          onClose={() => setCreating(false)}
          onSave={(o) => {
            dispatch({ type: "upsertOrder", order: o });
            toast(`Encargo ${o.id} creado`);
            setCreating(false);
          }}
        />
      )}
    </>
  );
}

const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);

function totalLabel(o: Order) {
  const t = orderTotal(o);
  const unpriced = o.lines.some((l) => l.unitPrice == null);
  if (!t && unpriced) return "A consultar";
  return formatEUR(t) + (unpriced ? " +" : "");
}

/* ───────── Calendario ───────── */
function Calendar({
  orders,
  custName,
  onOpen,
}: {
  orders: Order[];
  custName: (id: string) => string;
  onOpen: (id: string) => void;
}) {
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [sel, setSel] = useState(isoOffset(0));
  const first = new Date(month);
  const offset = (first.getDay() + 6) % 7; // lunes = 0
  const start = addDays(first, -offset);
  const cells = Array.from({ length: 42 }, (_, i) => addDays(start, i));
  const visible = orders.filter((o) => o.status !== "cancelado");
  const byDay = (iso: string) =>
    visible.filter((o) => o.pickupDate === iso).sort((a, b) => (a.pickupTime ?? "").localeCompare(b.pickupTime ?? ""));
  const t0 = new Intl.DateTimeFormat("es-ES", { month: "long", year: "numeric" }).format(month);
  const title = t0.charAt(0).toUpperCase() + t0.slice(1);
  const today = isoOffset(0);
  const selOrders = byDay(sel);

  return (
    <div className="a-grid" style={{ gap: 16 }}>
      <section className="a-card">
        <div className="a-cal-h">
          <h3>{title}</h3>
          <div style={{ display: "flex", gap: 6 }}>
            <button className="a-ibtn" aria-label="Mes anterior" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}>
              <ChevronLeft />
            </button>
            <button
              className="btn btn-ghost-dark btn-sm"
              onClick={() => {
                const d = new Date();
                setMonth(new Date(d.getFullYear(), d.getMonth(), 1));
                setSel(today);
              }}
            >
              Hoy
            </button>
            <button className="a-ibtn" aria-label="Mes siguiente" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}>
              <ChevronRight />
            </button>
          </div>
        </div>
        <div className="a-cal">
          {WEEKDAYS_SHORT.map((w) => (
            <div key={w} className="a-cal-wd">
              {w}
            </div>
          ))}
          {cells.map((d) => {
            const iso = toISODate(d);
            const evs = byDay(iso);
            return (
              <button
                key={iso}
                className={cx("a-cal-d", d.getMonth() !== month.getMonth() && "out", iso === today && "today", iso === sel && "sel")}
                onClick={() => setSel(iso)}
                aria-label={`${formatLong(iso)}: ${evs.length} recogidas`}
              >
                <span className="a-cal-n">{d.getDate()}</span>
                {evs.slice(0, 3).map((o) => (
                  <span
                    key={o.id}
                    className={"a-cal-ev t-" + STATUS_META[o.status].tone}
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpen(o.id);
                    }}
                  >
                    {o.pickupTime} {custName(o.customerId).split(" ")[0]}
                  </span>
                ))}
                {evs.length > 3 && <span className="a-cal-ev a-muted">+{evs.length - 3} más</span>}
                {evs.length > 0 && (
                  <span className="a-cal-dot">
                    {evs.slice(0, 4).map((o) => (
                      <i key={o.id} className={"t-" + STATUS_META[o.status].tone} style={{ background: "currentColor" }} />
                    ))}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>
      <section className="a-card">
        <div className="a-card-h">
          <h2>
            <CalendarClock /> {cap(formatLong(sel))}
          </h2>
        </div>
        {selOrders.length === 0 ? (
          <EmptyState icon={CalendarClock} title="No hay recogidas este día" />
        ) : (
          <div className="a-list">
            {selOrders.map((o) => (
              <button key={o.id} className="a-row" onClick={() => onOpen(o.id)}>
                <span className="a-time">{o.pickupTime ?? "—"}</span>
                <div className="a-row-main">
                  <div className="a-row-t">{custName(o.customerId)}</div>
                  <div className="a-row-s">{o.lines.map((l) => `${l.qty}× ${l.name}`).join(", ")}</div>
                </div>
                <StatusChip status={o.status} />
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

/* ───────── Detalle ───────── */
function OrderDrawer({ order, onClose, onStatus }: { order: Order; onClose: () => void; onStatus: (s: OrderStatus) => void }) {
  const { state } = useAdmin();
  const c = state.customers.find((x) => x.id === order.customerId);
  return (
    <Drawer
      open
      onClose={onClose}
      title={`Encargo ${order.id}`}
      subtitle={`Recogida: ${formatLong(order.pickupDate)}${order.pickupTime ? " · " + order.pickupTime : ""}`}
      footer={
        <>
          <Link href={`/admin/facturas?pedido=${order.id}`} className="btn btn-ghost-dark">
            <FileText /> Hacer factura
          </Link>
          <button className="btn" onClick={onClose}>
            Listo
          </button>
        </>
      }
    >
      <div className="a-form">
        <div>
          <div className="a-section-t" style={{ marginBottom: 10 }}>
            Estado
          </div>
          <div className="a-check-grid" role="radiogroup" aria-label="Estado del encargo">
            {STATUS_ORDER.map((s) => (
              <button
                key={s}
                role="radio"
                aria-checked={order.status === s}
                className={cx("a-check", order.status === s && "on")}
                onClick={() => onStatus(s)}
                style={{ justifyContent: "flex-start" }}
              >
                <span className={"a-status t-" + STATUS_META[s].tone} style={{ height: 24 }}>
                  {STATUS_META[s].label}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="a-section-t">Cliente</div>
        <div className="a-card" style={{ padding: 16 }}>
          <dl className="a-kv">
            <dt>Nombre</dt>
            <dd>{c?.name ?? "—"}</dd>
            {c?.phone && (
              <>
                <dt>Teléfono</dt>
                <dd>
                  <a href={`tel:${c.phone.replace(/\s/g, "")}`} style={{ color: "var(--naranja-2)" }}>
                    {c.phone}
                  </a>
                </dd>
              </>
            )}
            {c?.instagram && (
              <>
                <dt>Instagram</dt>
                <dd>{c.instagram}</dd>
              </>
            )}
          </dl>
        </div>
        {c?.allergies && (
          <div className="a-allergy">
            <AlertTriangle /> Alergias: {c.allergies}
          </div>
        )}

        <div className="a-section-t">Qué lleva</div>
        <div className="a-list">
          {order.lines.map((l, i) => (
            <div className="a-row" key={i}>
              <span className="a-time muted">{l.qty}×</span>
              <div className="a-row-main">
                <div className="a-row-t">{l.name}</div>
                <div className="a-row-s">{l.sizeLabel}</div>
              </div>
              <span className="a-strong">{l.unitPrice == null ? "A consultar" : formatEUR(l.unitPrice * l.qty)}</span>
            </div>
          ))}
        </div>
        {order.message && (
          <div className="a-row" style={{ background: "rgba(245,184,0,.14)" }}>
            <MessageSquareQuote style={{ color: "var(--naranja)", flex: "none" }} />
            <div className="a-row-main">
              <div className="a-row-s">Texto en la tarta</div>
              <div className="a-row-t" style={{ whiteSpace: "normal" }}>«{order.message}»</div>
            </div>
          </div>
        )}
        {order.notes && <div className="a-note">📝 {order.notes}</div>}
        <div className="a-total-line">
          <span>Total {order.paid ? "· pagado" : "· sin pagar"}</span>
          <b>{totalLabel(order)}</b>
        </div>
      </div>
    </Drawer>
  );
}

/* ───────── Nuevo encargo ───────── */
function NewOrder({ onClose, onSave }: { onClose: () => void; onSave: (o: Order) => void }) {
  const { state, dispatch } = useAdmin();
  const orderable = state.products.filter((p) => p.orderable || !p.isExample);
  const [customerId, setCustomerId] = useState(state.customers[0]?.id ?? "");
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [date, setDate] = useState(isoOffset(state.settings.leadTimeHours / 24));
  const [time, setTime] = useState("11:00");
  const [message, setMessage] = useState("");
  const [notes, setNotes] = useState("");
  const [paid, setPaid] = useState(false);
  const [lines, setLines] = useState<OrderLine[]>(() => {
    const p = orderable[0];
    return p ? [lineFor(p.id, p.sizes[0]?.id)] : [];
  });

  function lineFor(productId: string, sizeId?: string): OrderLine {
    const p = state.products.find((x) => x.id === productId)!;
    const s = p.sizes.find((x) => x.id === sizeId) ?? p.sizes[0];
    return { productId, name: p.name, sizeLabel: s?.label, qty: 1, unitPrice: s?.price ?? null };
  }

  const nextId = () => {
    const max = state.orders.reduce((m, o) => Math.max(m, parseInt(o.id.replace(/\D/g, ""), 10) || 0), 1000);
    return "E-" + (max + 1);
  };
  const isNewCustomer = customerId === "__new";
  const valid = lines.length > 0 && date && (!isNewCustomer || newName.trim());
  const minDate = toISODate(new Date());
  const tooSoon = fromISODate(date) < fromISODate(isoOffset(Math.ceil(state.settings.leadTimeHours / 24)));

  return (
    <Drawer
      open
      onClose={onClose}
      title="Nuevo encargo"
      subtitle="Para encargos por teléfono, Instagram o en tienda."
      footer={
        <>
          <button className="btn btn-ghost-dark" onClick={onClose}>
            Cancelar
          </button>
          <button
            className="btn"
            disabled={!valid}
            onClick={() => {
              let cid = customerId;
              if (isNewCustomer) {
                cid = "c-" + Date.now();
                dispatch({
                  type: "upsertCustomer",
                  customer: { id: cid, name: newName.trim(), phone: newPhone || undefined, createdAt: new Date().toISOString() },
                });
              }
              onSave({
                id: nextId(),
                customerId: cid,
                createdAt: new Date().toISOString(),
                pickupDate: date,
                pickupTime: time || undefined,
                method: "tienda",
                status: "confirmado",
                lines,
                message: message || undefined,
                notes: notes || undefined,
                paid,
              });
            }}
          >
            Guardar encargo
          </button>
        </>
      }
    >
      <div className="a-form">
        <Field label="Cliente">
          <select value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
            {state.customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
            <option value="__new">+ Cliente nuevo…</option>
          </select>
        </Field>
        {isNewCustomer && (
          <div className="a-fgrid">
            <Field label="Nombre">
              <input value={newName} onChange={(e) => setNewName(e.target.value)} />
            </Field>
            <Field label="Teléfono">
              <input value={newPhone} inputMode="tel" onChange={(e) => setNewPhone(e.target.value)} />
            </Field>
          </div>
        )}
        {!isNewCustomer && state.customers.find((c) => c.id === customerId)?.allergies && (
          <div className="a-allergy">
            <AlertTriangle /> Alergias: {state.customers.find((c) => c.id === customerId)?.allergies}
          </div>
        )}

        <div className="a-section-t">Productos</div>
        <div className="a-list">
          {lines.map((l, i) => {
            const p = state.products.find((x) => x.id === l.productId);
            return (
              <div key={i} className="a-card" style={{ padding: 12, display: "grid", gap: 8 }}>
                <div style={{ display: "flex", gap: 8 }}>
                  <select
                    className="a-input"
                    value={l.productId}
                    onChange={(e) => setLines(lines.map((x, j) => (j === i ? { ...lineFor(e.target.value), qty: x.qty } : x)))}
                    aria-label="Producto"
                  >
                    {orderable.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                        {p.isExample ? " (ejemplo)" : ""}
                      </option>
                    ))}
                  </select>
                  <button className="a-ibtn" style={{ height: 48, width: 48 }} aria-label="Quitar" onClick={() => setLines(lines.filter((_, j) => j !== i))}>
                    <Trash2 />
                  </button>
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <select
                    className="a-input"
                    value={p?.sizes.find((s) => s.label === l.sizeLabel)?.id ?? ""}
                    onChange={(e) => setLines(lines.map((x, j) => (j === i ? { ...lineFor(x.productId, e.target.value), qty: x.qty } : x)))}
                    aria-label="Tamaño"
                  >
                    {p?.sizes.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label} · {s.price == null ? "a consultar" : formatEUR(s.price)}
                      </option>
                    ))}
                  </select>
                  <input
                    className="a-input"
                    style={{ width: 90, flex: "none" }}
                    type="number"
                    min={1}
                    value={l.qty}
                    onChange={(e) => setLines(lines.map((x, j) => (j === i ? { ...x, qty: Math.max(1, Number(e.target.value) || 1) } : x)))}
                    aria-label="Cantidad"
                  />
                </div>
              </div>
            );
          })}
          <button
            className="btn btn-ghost-dark btn-sm"
            style={{ alignSelf: "flex-start" }}
            onClick={() => orderable[0] && setLines([...lines, lineFor(orderable[0].id)])}
          >
            <Plus /> Añadir producto
          </button>
        </div>

        <div className="a-fgrid">
          <Field label="Día de recogida" hint={tooSoon ? `Menos de ${state.settings.leadTimeHours} h de antelación: confírmalo con el obrador.` : undefined}>
            <input type="date" value={date} min={minDate} onChange={(e) => setDate(e.target.value)} />
          </Field>
          <Field label="Hora">
            <input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
          </Field>
        </div>
        <Field label="Texto en la tarta (opcional)">
          <input value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Ej.: Feliz cumple, Antía" />
        </Field>
        <Field label="Notas (opcional)">
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Alergias, decoración, velas…" />
        </Field>
        <Toggle checked={paid} onChange={setPaid} label="Ya está pagado" />
      </div>
    </Drawer>
  );
}

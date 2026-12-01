"use client";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Download, FileText, Plus, Trash2, CheckCircle2, Receipt } from "lucide-react";
import { useAdmin, invoiceTotals, nextInvoiceNumber } from "@/services/adminStore";
import type { Invoice, InvoiceLine, InvoiceStatus, InvoiceType, Order } from "@/types";
import { EmptyState, Field, Modal, PageHead, Segmented, Tone, useToast, uid } from "@/components/admin/ui";
import { cx, formatEUR } from "@/lib/format";
import { formatFull, formatShort, todayISO } from "@/lib/dates";
import { downloadInvoicePdf } from "@/lib/invoicePdf";

type Filter = "todas" | InvoiceStatus;

export default function FacturasPage() {
  return (
    <Suspense>
      <Facturas />
    </Suspense>
  );
}

function Facturas() {
  const { state, dispatch } = useAdmin();
  const toast = useToast();
  const params = useSearchParams();
  const [filter, setFilter] = useState<Filter>("todas");
  const [typeF, setTypeF] = useState<"todas" | InvoiceType>("todas");
  const [viewing, setViewing] = useState<Invoice | null>(null);
  const [creating, setCreating] = useState<{ fromOrder?: string } | null>(null);

  useEffect(() => {
    const p = params.get("pedido");
    if (p) setCreating({ fromOrder: p });
  }, [params]);

  const list = useMemo(
    () =>
      state.invoices
        .filter((i) => (filter === "todas" || i.status === filter) && (typeF === "todas" || i.type === typeF))
        .sort((a, b) => b.date.localeCompare(a.date) || b.number.localeCompare(a.number)),
    [state.invoices, filter, typeF],
  );
  const pending = state.invoices.filter((i) => i.status === "pendiente");
  const cust = (id?: string) => state.customers.find((c) => c.id === id)?.name;
  const who = (i: Invoice) => i.customerName ?? cust(i.customerId) ?? "Cliente de mostrador";

  const download = async (i: Invoice) => {
    await downloadInvoicePdf(i, state.settings);
    toast("PDF descargado");
  };

  return (
    <>
      <PageHead
        eyebrow="Facturación"
        title="Facturas"
        sub={pending.length ? `${pending.length} pendiente${pending.length > 1 ? "s" : ""} de cobro · ${formatEUR(pending.reduce((a, i) => a + invoiceTotals(i).total, 0))}` : "Todo cobrado."}
        actions={
          <button className="btn" onClick={() => setCreating({})}>
            <Plus /> Nueva factura
          </button>
        }
      />
      <div className="a-toolbar">
        <Segmented
          value={filter}
          onChange={setFilter}
          options={[
            { value: "todas", label: "Todas" },
            { value: "pendiente", label: "Pendientes" },
            { value: "pagada", label: "Pagadas" },
          ]}
        />
        <div className="a-chips">
          {(["todas", "simplificada", "completa"] as const).map((t) => (
            <button key={t} className={cx("a-fchip", typeF === t && "on")} onClick={() => setTypeF(t)}>
              {t === "todas" ? "Todos los tipos" : t === "simplificada" ? "Simplificadas (ticket)" : "Completas"}
            </button>
          ))}
        </div>
      </div>

      <section className="a-card">
        {list.length === 0 ? (
          <EmptyState icon={FileText} title="No hay facturas con este filtro" />
        ) : (
          <>
            <div className="a-table-wrap">
              <table className="a-table">
                <thead>
                  <tr>
                    <th>Número</th>
                    <th>Fecha</th>
                    <th>Cliente</th>
                    <th>Tipo</th>
                    <th className="num">Total</th>
                    <th>Estado</th>
                    <th className="num">PDF</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((i) => (
                    <tr key={i.id} className="click" onClick={() => setViewing(i)}>
                      <td className="a-strong">{i.number}</td>
                      <td>{formatShort(i.date)}</td>
                      <td>{who(i)}</td>
                      <td className="a-small a-muted">{i.type === "completa" ? "Completa" : "Simplificada"}</td>
                      <td className="num a-strong">{formatEUR(invoiceTotals(i).total)}</td>
                      <td>
                        <Tone tone={i.status === "pagada" ? "green" : "orange"}>{i.status === "pagada" ? "Pagada" : "Pendiente"}</Tone>
                      </td>
                      <td className="num">
                        <button
                          className="a-ibtn"
                          aria-label={`Descargar ${i.number}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            download(i);
                          }}
                        >
                          <Download />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="a-mcards">
              {list.map((i) => (
                <button key={i.id} className="a-row" onClick={() => setViewing(i)}>
                  <span className="a-alert-ico t-muted">
                    <Receipt />
                  </span>
                  <div className="a-row-main">
                    <div className="a-row-t">{who(i)}</div>
                    <div className="a-row-s">
                      {i.number} · {formatShort(i.date)}
                    </div>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4, flex: "none" }}>
                    <span className="a-strong">{formatEUR(invoiceTotals(i).total)}</span>
                    <Tone tone={i.status === "pagada" ? "green" : "orange"}>{i.status === "pagada" ? "Pagada" : "Pendiente"}</Tone>
                  </div>
                </button>
              ))}
            </div>
          </>
        )}
      </section>

      {viewing && (
        <Modal
          open
          width={720}
          onClose={() => setViewing(null)}
          title={viewing.number}
          subtitle={viewing.type === "completa" ? "Factura completa" : "Factura simplificada"}
          footer={
            <>
              {viewing.status === "pendiente" && (
                <button
                  className="btn btn-ghost-dark"
                  onClick={() => {
                    const v = { ...viewing, status: "pagada" as const };
                    dispatch({ type: "upsertInvoice", invoice: v });
                    setViewing(v);
                    toast("Marcada como pagada");
                  }}
                >
                  <CheckCircle2 /> Marcar pagada
                </button>
              )}
              <button className="btn" onClick={() => download(viewing)}>
                <Download /> Descargar PDF
              </button>
            </>
          }
        >
          <Paper inv={viewing} />
        </Modal>
      )}

      {creating && (
        <NewInvoice
          fromOrder={creating.fromOrder}
          onClose={() => setCreating(null)}
          onSave={(inv) => {
            dispatch({ type: "upsertInvoice", invoice: inv });
            toast(`Factura ${inv.number} creada`);
            setCreating(null);
            setViewing(inv);
          }}
        />
      )}
    </>
  );
}

function Paper({ inv }: { inv: Invoice }) {
  const { state } = useAdmin();
  const s = state.settings;
  const t = invoiceTotals(inv);
  return (
    <div className="a-paper">
      <div className="a-paper-top">
        <div>
          <div className="a-paper-brand">
            O Millo <span>Rebelde</span>
          </div>
          <div style={{ marginTop: 8, lineHeight: 1.5 }}>
            {s.legalName}
            <br />
            NIF: {s.nif}
            <br />
            {s.address}, {s.city}
          </div>
        </div>
        <div style={{ textAlign: "right" }}>
          <h4>{inv.type === "completa" ? "Factura" : "Factura simplificada"}</h4>
          <div style={{ fontWeight: 800, fontSize: 16 }}>{inv.number}</div>
          <div>Fecha: {formatFull(inv.date)}</div>
          <div style={{ marginTop: 6 }}>
            <Tone tone={inv.status === "pagada" ? "green" : "orange"}>{inv.status === "pagada" ? "Pagada" : "Pendiente"}</Tone>
          </div>
        </div>
      </div>
      {inv.type === "completa" && (
        <div>
          <h4>Cliente</h4>
          <div style={{ lineHeight: 1.5 }}>
            {inv.customerName}
            <br />
            NIF: {inv.customerNif}
            <br />
            {inv.customerAddress}
          </div>
        </div>
      )}
      <table>
        <thead>
          <tr>
            <th>Concepto</th>
            <th className="num">Cant.</th>
            <th className="num">Precio</th>
            <th className="num">IVA</th>
            <th className="num">Importe</th>
          </tr>
        </thead>
        <tbody>
          {inv.lines.map((l, i) => (
            <tr key={i}>
              <td>{l.description}</td>
              <td className="num">{l.qty}</td>
              <td className="num">{formatEUR(l.unitPrice)}</td>
              <td className="num">{l.vat}%</td>
              <td className="num">{formatEUR(l.qty * l.unitPrice)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="a-paper-tot">
        {t.rows.map((r) => (
          <div key={r.rate} style={{ flexDirection: "column", gap: 2 }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>Base imponible {r.rate}%</span>
              <span>{formatEUR(r.base)}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>Cuota IVA {r.rate}%</span>
              <span>{formatEUR(r.vat)}</span>
            </div>
          </div>
        ))}
        <div className="big">
          <span>Total</span>
          <span>{formatEUR(t.total)}</span>
        </div>
      </div>
      <p style={{ color: "#888", fontSize: 11.5, marginTop: 12 }}>Precios con IVA incluido.{inv.orderId ? ` Encargo ${inv.orderId}.` : ""}</p>
    </div>
  );
}

function NewInvoice({ fromOrder, onClose, onSave }: { fromOrder?: string; onClose: () => void; onSave: (i: Invoice) => void }) {
  const { state } = useAdmin();
  const [type, setType] = useState<InvoiceType>("simplificada");
  const [orderId, setOrderId] = useState(fromOrder ?? "");
  const [customerId, setCustomerId] = useState("");
  const [name, setName] = useState("");
  const [nif, setNif] = useState("");
  const [address, setAddress] = useState("");
  const [date, setDate] = useState(todayISO());
  const [status, setStatus] = useState<InvoiceStatus>("pagada");
  const [payment, setPayment] = useState<NonNullable<Invoice["paymentMethod"]>>("tarjeta");
  const [lines, setLines] = useState<InvoiceLine[]>([{ description: "", qty: 1, unitPrice: 0, vat: 10 }]);

  const vatOf = (productId: string) => state.products.find((p) => p.id === productId)?.vat ?? 10;
  const applyOrder = (o: Order | undefined) => {
    if (!o) return;
    setCustomerId(o.customerId);
    const c = state.customers.find((x) => x.id === o.customerId);
    if (c) setName(c.name);
    setLines(
      o.lines.map((l) => ({
        description: `${l.name}${l.sizeLabel ? " " + l.sizeLabel : ""}`,
        qty: l.qty,
        unitPrice: l.unitPrice ?? 0,
        vat: vatOf(l.productId),
      })),
    );
    setStatus(o.paid ? "pagada" : "pendiente");
  };
  useEffect(() => {
    if (fromOrder) applyOrder(state.orders.find((o) => o.id === fromOrder));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fromOrder]);

  const number = nextInvoiceNumber(state.invoices, type, state.settings);
  const draft: Invoice = {
    id: uid("inv"),
    number,
    type,
    date,
    customerId: customerId || undefined,
    customerName: type === "completa" ? name : customerId ? state.customers.find((c) => c.id === customerId)?.name : undefined,
    customerNif: type === "completa" ? nif : undefined,
    customerAddress: type === "completa" ? address : undefined,
    orderId: orderId || undefined,
    lines: lines.filter((l) => l.description.trim()),
    status,
    paymentMethod: payment,
  };
  const t = invoiceTotals(draft);
  const missing = type === "completa" && (!name.trim() || !nif.trim() || !address.trim());
  const valid = draft.lines.length > 0 && !missing;
  const setLine = (i: number, p: Partial<InvoiceLine>) => setLines(lines.map((l, j) => (j === i ? { ...l, ...p } : l)));

  return (
    <Modal
      open
      width={680}
      onClose={onClose}
      title="Nueva factura"
      subtitle={`Se numerará como ${number}`}
      footer={
        <>
          <span className="a-strong a-ov-total" style={{ marginRight: "auto", alignSelf: "center" }}>
            Total {formatEUR(t.total)}
          </span>
          <button className="btn btn-ghost-dark" onClick={onClose}>
            Cancelar
          </button>
          <button className="btn" disabled={!valid} onClick={() => onSave(draft)}>
            Crear factura
          </button>
        </>
      }
    >
      <div className="a-form">
        <Segmented
          value={type}
          onChange={setType}
          options={[
            { value: "simplificada", label: "Simplificada (ticket)" },
            { value: "completa", label: "Completa (con NIF)" },
          ]}
        />
        <div className="a-note">
          {type === "simplificada"
            ? "Para clientes de mostrador. No hace falta NIF del cliente (hasta 400 € con IVA)."
            : "Para empresas o quien la pida: hacen falta nombre, NIF y dirección del cliente."}
        </div>
        <Field label="Crear desde un encargo (opcional)">
          <select
            value={orderId}
            onChange={(e) => {
              setOrderId(e.target.value);
              applyOrder(state.orders.find((o) => o.id === e.target.value));
            }}
          >
            <option value="">— Sin encargo —</option>
            {state.orders
              .filter((o) => o.status !== "cancelado")
              .map((o) => (
                <option key={o.id} value={o.id}>
                  {o.id} · {state.customers.find((c) => c.id === o.customerId)?.name} · {formatShort(o.pickupDate)}
                </option>
              ))}
          </select>
        </Field>
        <div className="a-fgrid">
          <Field label="Cliente (opcional)">
            <select
              value={customerId}
              onChange={(e) => {
                setCustomerId(e.target.value);
                const c = state.customers.find((x) => x.id === e.target.value);
                if (c) setName(c.name);
              }}
            >
              <option value="">Cliente de mostrador</option>
              {state.customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Fecha">
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
        </div>
        {type === "completa" && (
          <div className="a-fgrid">
            <Field label="Nombre o razón social *">
              <input value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
            <Field label="NIF / CIF *">
              <input value={nif} onChange={(e) => setNif(e.target.value.toUpperCase())} placeholder="B12345678" />
            </Field>
            <Field label="Dirección fiscal *" full>
              <input value={address} onChange={(e) => setAddress(e.target.value)} />
            </Field>
          </div>
        )}

        <div className="a-section-t">Conceptos (precio con IVA incluido)</div>
        <div className="a-list">
          {lines.map((l, i) => (
            <div key={i} className="a-card" style={{ padding: 12, display: "grid", gap: 8 }}>
              <div style={{ display: "flex", gap: 8 }}>
                <input className="a-input" placeholder="Concepto" value={l.description} onChange={(e) => setLine(i, { description: e.target.value })} aria-label="Concepto" />
                <button className="a-ibtn" style={{ width: 48, height: 48 }} aria-label="Quitar" disabled={lines.length === 1} onClick={() => setLines(lines.filter((_, j) => j !== i))}>
                  <Trash2 />
                </button>
              </div>
              <div className="a-fgrid" style={{ gridTemplateColumns: "repeat(3, minmax(0,1fr))", gap: 8 }}>
                <Field label="Cant.">
                  <input inputMode="numeric" value={l.qty} onChange={(e) => setLine(i, { qty: Math.max(1, Number(e.target.value) || 1) })} />
                </Field>
                <Field label="Precio €">
                  <input
                    inputMode="decimal"
                    defaultValue={l.unitPrice || ""}
                    key={l.description + l.unitPrice}
                    onBlur={(e) => setLine(i, { unitPrice: Number(e.target.value.replace(",", ".")) || 0 })}
                  />
                </Field>
                <Field label="IVA">
                  <select value={l.vat} onChange={(e) => setLine(i, { vat: Number(e.target.value) })}>
                    <option value={4}>4 %</option>
                    <option value={10}>10 %</option>
                    <option value={21}>21 %</option>
                  </select>
                </Field>
              </div>
            </div>
          ))}
          <button className="btn btn-ghost-dark btn-sm" style={{ alignSelf: "flex-start" }} onClick={() => setLines([...lines, { description: "", qty: 1, unitPrice: 0, vat: 10 }])}>
            <Plus /> Añadir concepto
          </button>
        </div>
        <div className="a-fgrid">
          <Field label="Estado">
            <select value={status} onChange={(e) => setStatus(e.target.value as InvoiceStatus)}>
              <option value="pagada">Pagada</option>
              <option value="pendiente">Pendiente</option>
            </select>
          </Field>
          <Field label="Forma de pago">
            <select value={payment} onChange={(e) => setPayment(e.target.value as typeof payment)}>
              <option value="tarjeta">Tarjeta</option>
              <option value="efectivo">Efectivo</option>
              <option value="bizum">Bizum</option>
              <option value="transferencia">Transferencia</option>
            </select>
          </Field>
        </div>
        {t.rows.length > 0 && (
          <div className="a-card" style={{ padding: 14 }}>
            {t.rows.map((r) => (
              <div key={r.rate} className="a-small" style={{ display: "flex", justifyContent: "space-between", padding: "2px 0" }}>
                <span className="a-muted">
                  Base {r.rate}% {formatEUR(r.base)} · IVA {formatEUR(r.vat)}
                </span>
                <span className="a-strong">{formatEUR(r.total)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}

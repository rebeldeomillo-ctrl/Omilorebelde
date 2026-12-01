"use client";
import { useMemo, useState } from "react";
import { AlertTriangle, Instagram, Mail, Phone, Plus, Search, Users } from "lucide-react";
import { useAdmin, orderTotal } from "@/services/adminStore";
import type { Customer } from "@/types";
import { Drawer, EmptyState, Field, PageHead, StatusChip, useToast, uid } from "@/components/admin/ui";
import { formatEUR } from "@/lib/format";
import { formatShort } from "@/lib/dates";

export default function ClientesPage() {
  const { state, dispatch } = useAdmin();
  const toast = useToast();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<Customer | null>(null);
  const [isNew, setIsNew] = useState(false);

  const stats = (id: string) => {
    const os = state.orders.filter((o) => o.customerId === id && o.status !== "cancelado");
    return { n: os.length, total: os.reduce((a, o) => a + orderTotal(o), 0), last: os.map((o) => o.pickupDate).sort().at(-1) };
  };
  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return state.customers
      .filter((c) => !t || [c.name, c.phone, c.email, c.instagram].some((x) => x?.toLowerCase().includes(t)))
      .sort((a, b) => a.name.localeCompare(b.name, "es"));
  }, [state.customers, q]);

  return (
    <>
      <PageHead
        eyebrow="Clientela"
        title="Clientes"
        sub="Fichas con contacto, alergias e historial de encargos."
        actions={
          <button
            className="btn"
            onClick={() => {
              setIsNew(true);
              setOpen({ id: uid("c"), name: "", createdAt: new Date().toISOString() });
            }}
          >
            <Plus /> Añadir cliente
          </button>
        }
      />
      <div className="a-toolbar">
        <label className="a-search">
          <Search />
          <input placeholder="Buscar por nombre, teléfono o Instagram" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar cliente" />
        </label>
      </div>
      <section className="a-card">
        {list.length === 0 ? (
          <EmptyState icon={Users} title="No encontramos a nadie" sub="Prueba con otro nombre." />
        ) : (
          <>
            <div className="a-table-wrap">
              <table className="a-table">
                <thead>
                  <tr>
                    <th>Nombre</th>
                    <th>Contacto</th>
                    <th>Alergias</th>
                    <th className="num">Encargos</th>
                    <th className="num">Gastado</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((c) => {
                    const s = stats(c.id);
                    return (
                      <tr key={c.id} className="click" onClick={() => (setIsNew(false), setOpen(c))}>
                        <td>
                          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                            <Avatar name={c.name} />
                            <div>
                              <div className="a-strong">{c.name}</div>
                              <div className="a-small a-muted">{s.last ? `Último: ${formatShort(s.last)}` : "Sin encargos"}</div>
                            </div>
                          </div>
                        </td>
                        <td className="a-small">{c.phone ?? c.email ?? c.instagram ?? "—"}</td>
                        <td>{c.allergies ? <span className="a-status t-red">{c.allergies}</span> : <span className="a-muted a-small">—</span>}</td>
                        <td className="num">{s.n}</td>
                        <td className="num a-strong">{s.total ? formatEUR(s.total) : "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="a-mcards">
              {list.map((c) => {
                const s = stats(c.id);
                return (
                  <button key={c.id} className="a-row" onClick={() => (setIsNew(false), setOpen(c))}>
                    <Avatar name={c.name} />
                    <div className="a-row-main">
                      <div className="a-row-t">{c.name}</div>
                      <div className="a-row-s">
                        {s.n} encargo{s.n === 1 ? "" : "s"} · {formatEUR(s.total)}
                      </div>
                      {c.allergies && (
                        <div className="a-row-s" style={{ color: "var(--rojo)", fontWeight: 650 }}>
                          ⚠ {c.allergies}
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </section>
      {open && (
        <CustomerDrawer
          key={open.id}
          customer={open}
          isNew={isNew}
          onClose={() => setOpen(null)}
          onSave={(c) => {
            dispatch({ type: "upsertCustomer", customer: c });
            toast("Ficha guardada");
            setOpen(null);
          }}
        />
      )}
    </>
  );
}

function Avatar({ name }: { name: string }) {
  const ini = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
  return (
    <span
      style={{
        width: 42,
        height: 42,
        flex: "none",
        borderRadius: 14,
        display: "grid",
        placeItems: "center",
        background: "linear-gradient(145deg, var(--maiz), #ffcf4d)",
        color: "var(--espresso)",
        fontWeight: 800,
        fontSize: 14,
        boxShadow: "0 6px 14px -8px rgba(245,184,0,.9)",
      }}
    >
      {ini || "?"}
    </span>
  );
}

function CustomerDrawer({ customer, isNew, onClose, onSave }: { customer: Customer; isNew: boolean; onClose: () => void; onSave: (c: Customer) => void }) {
  const { state } = useAdmin();
  const [c, setC] = useState(customer);
  const set = (k: keyof Customer, v: string) => setC({ ...c, [k]: v || undefined });
  const orders = state.orders.filter((o) => o.customerId === c.id).sort((a, b) => b.pickupDate.localeCompare(a.pickupDate));
  const total = orders.filter((o) => o.status !== "cancelado").reduce((a, o) => a + orderTotal(o), 0);

  return (
    <Drawer
      open
      onClose={onClose}
      title={isNew ? "Nuevo cliente" : c.name}
      subtitle={isNew ? undefined : `Cliente desde ${formatShort(c.createdAt)}`}
      footer={
        <>
          <button className="btn btn-ghost-dark" onClick={onClose}>
            Cancelar
          </button>
          <button className="btn" disabled={!c.name?.trim()} onClick={() => onSave(c)}>
            Guardar
          </button>
        </>
      }
    >
      <div className="a-form">
        {!isNew && (
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {c.phone && (
              <a className="btn btn-ghost-dark btn-sm" href={`tel:${c.phone.replace(/\s/g, "")}`}>
                <Phone /> Llamar
              </a>
            )}
            {c.email && (
              <a className="btn btn-ghost-dark btn-sm" href={`mailto:${c.email}`}>
                <Mail /> Email
              </a>
            )}
            {c.instagram && (
              <a className="btn btn-ghost-dark btn-sm" href={`https://instagram.com/${c.instagram.replace("@", "")}`} target="_blank" rel="noreferrer">
                <Instagram /> Instagram
              </a>
            )}
          </div>
        )}
        {c.allergies && (
          <div className="a-allergy">
            <AlertTriangle /> Alergias: {c.allergies}
          </div>
        )}
        <Field label="Nombre">
          <input value={c.name} onChange={(e) => setC({ ...c, name: e.target.value })} />
        </Field>
        <div className="a-fgrid">
          <Field label="Teléfono">
            <input inputMode="tel" value={c.phone ?? ""} onChange={(e) => set("phone", e.target.value)} />
          </Field>
          <Field label="Email">
            <input type="email" value={c.email ?? ""} onChange={(e) => set("email", e.target.value)} />
          </Field>
          <Field label="Instagram">
            <input value={c.instagram ?? ""} onChange={(e) => set("instagram", e.target.value)} placeholder="@usuario" />
          </Field>
          <Field label="Alergias / intolerancias">
            <input value={c.allergies ?? ""} onChange={(e) => set("allergies", e.target.value)} placeholder="Ej.: frutos secos" />
          </Field>
        </div>
        <Field label="Notas">
          <textarea value={c.notes ?? ""} onChange={(e) => set("notes", e.target.value)} placeholder="Gustos, fechas importantes…" />
        </Field>

        {!isNew && (
          <>
            <div className="a-section-t">Historial · {orders.length} encargos · {formatEUR(total)}</div>
            {orders.length === 0 ? (
              <EmptyState icon={Users} title="Todavía no ha hecho encargos" />
            ) : (
              <div className="a-list">
                {orders.map((o) => (
                  <a key={o.id} href={`/admin/encargos?id=${o.id}`} className="a-row">
                    <div className="a-row-main">
                      <div className="a-row-t">
                        {o.id} · {formatShort(o.pickupDate)}
                      </div>
                      <div className="a-row-s">{o.lines.map((l) => `${l.qty}× ${l.name}`).join(", ")}</div>
                    </div>
                    <span className="a-strong a-small">{formatEUR(orderTotal(o))}</span>
                    <StatusChip status={o.status} />
                  </a>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </Drawer>
  );
}

"use client";
import { useState } from "react";
import { ArrowDownToLine, ArrowUpFromLine, Plus, Truck, Wheat, Cake, History, Phone, Mail, Pencil } from "lucide-react";
import { useAdmin } from "@/services/adminStore";
import type { StockItem, StockKind, StockMove, Supplier } from "@/types";
import { EmptyState, Field, Modal, PageHead, Segmented, useToast, uid } from "@/components/admin/ui";
import { cx } from "@/lib/format";
import { formatShort } from "@/lib/dates";

type Tab = "ingrediente" | "terminado" | "movimientos" | "proveedores";

export default function InventarioPage() {
  const { state, dispatch } = useAdmin();
  const toast = useToast();
  const [tab, setTab] = useState<Tab>("ingrediente");
  const [moveFor, setMoveFor] = useState<{ item: StockItem; type: StockMove["type"] } | null>(null);
  const [editItem, setEditItem] = useState<StockItem | null>(null);
  const [editSup, setEditSup] = useState<Supplier | null>(null);

  const items = state.stock.filter((s) => s.kind === tab);
  const supName = (id?: string) => state.suppliers.find((s) => s.id === id)?.name;
  const low = (k: StockKind) => state.stock.filter((s) => s.kind === k && s.qty < s.min).length;

  return (
    <>
      <PageHead
        eyebrow="Almacén"
        title="Inventario"
        sub="Apunta lo que entra y lo que sale. Te avisamos cuando algo baja del mínimo."
        actions={
          tab === "proveedores" ? (
            <button className="btn" onClick={() => setEditSup({ id: uid("sup"), name: "", supplies: "" })}>
              <Plus /> Añadir proveedor
            </button>
          ) : tab !== "movimientos" ? (
            <button className="btn" onClick={() => setEditItem({ id: uid("st"), kind: tab, name: "", unit: tab === "terminado" ? "ud" : "kg", qty: 0, min: 0 })}>
              <Plus /> {tab === "terminado" ? "Añadir producto" : "Añadir ingrediente"}
            </button>
          ) : null
        }
      />
      <div className="a-toolbar">
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: "ingrediente", label: `Ingredientes${low("ingrediente") ? ` · ${low("ingrediente")}⚠` : ""}`, icon: Wheat },
            { value: "terminado", label: `Producto terminado${low("terminado") ? ` · ${low("terminado")}⚠` : ""}`, icon: Cake },
            { value: "movimientos", label: "Movimientos", icon: History },
            { value: "proveedores", label: "Proveedores", icon: Truck },
          ]}
        />
      </div>

      {(tab === "ingrediente" || tab === "terminado") && (
        <section className="a-card">
          {items.length === 0 ? (
            <EmptyState icon={Wheat} title="Nada apuntado todavía" />
          ) : (
            <>
              <div className="a-table-wrap">
                <table className="a-table">
                  <thead>
                    <tr>
                      <th>Nombre</th>
                      <th>Stock</th>
                      {tab === "ingrediente" && <th>Proveedor</th>}
                      <th className="num">Apuntar</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((s) => (
                      <tr key={s.id}>
                        <td>
                          <button className="a-strong" onClick={() => setEditItem(s)} style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>
                            {s.name} <Pencil size={14} style={{ color: "var(--ink-3)" }} />
                          </button>
                        </td>
                        <td style={{ width: "34%" }}>
                          <StockBar s={s} />
                        </td>
                        {tab === "ingrediente" && <td className="a-small a-muted">{supName(s.supplierId) ?? "—"}</td>}
                        <td className="num">
                          <MoveButtons onIn={() => setMoveFor({ item: s, type: "entrada" })} onOut={() => setMoveFor({ item: s, type: "salida" })} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="a-mcards">
                {items.map((s) => (
                  <div key={s.id} className="a-row" style={{ flexDirection: "column", alignItems: "stretch", gap: 10 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" }}>
                      <button className="a-row-t" onClick={() => setEditItem(s)} style={{ textAlign: "left" }}>
                        {s.name}
                      </button>
                      <MoveButtons onIn={() => setMoveFor({ item: s, type: "entrada" })} onOut={() => setMoveFor({ item: s, type: "salida" })} />
                    </div>
                    <StockBar s={s} />
                  </div>
                ))}
              </div>
            </>
          )}
        </section>
      )}

      {tab === "movimientos" && (
        <section className="a-card">
          {state.moves.length === 0 ? (
            <EmptyState icon={History} title="Aún no hay movimientos" />
          ) : (
            <div className="a-list">
              {state.moves.map((m) => {
                const it = state.stock.find((s) => s.id === m.itemId);
                return (
                  <div key={m.id} className="a-row">
                    <span className={"a-alert-ico " + (m.type === "entrada" ? "t-green" : "t-orange")}>
                      {m.type === "entrada" ? <ArrowDownToLine /> : <ArrowUpFromLine />}
                    </span>
                    <div className="a-row-main">
                      <div className="a-row-t">
                        {m.type === "entrada" ? "+" : "−"}
                        {m.qty} {it?.unit} · {it?.name ?? "Artículo borrado"}
                      </div>
                      <div className="a-row-s">
                        {formatShort(m.date)} · {m.date.slice(11, 16)}
                        {m.note ? ` · ${m.note}` : ""}
                      </div>
                    </div>
                    <span className={"a-status " + (m.type === "entrada" ? "t-green" : "t-orange")}>{m.type === "entrada" ? "Entrada" : "Salida"}</span>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {tab === "proveedores" && (
        <div className="a-grid a-two">
          {state.suppliers.map((s) => (
            <section key={s.id} className="a-card">
              <div className="a-card-h">
                <h2>
                  <Truck /> {s.name}
                </h2>
                <button className="a-ibtn" aria-label="Editar proveedor" onClick={() => setEditSup(s)}>
                  <Pencil />
                </button>
              </div>
              <p className="a-small" style={{ color: "var(--ink-2)", marginBottom: 12 }}>
                {s.supplies}
              </p>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {s.phone && (
                  <a className="btn btn-ghost-dark btn-sm" href={`tel:${s.phone.replace(/\s/g, "")}`}>
                    <Phone /> {s.phone}
                  </a>
                )}
                {s.email && (
                  <a className="btn btn-ghost-dark btn-sm" href={`mailto:${s.email}`}>
                    <Mail /> Email
                  </a>
                )}
              </div>
              <p className="a-small a-muted" style={{ marginTop: 12 }}>
                {state.stock.filter((i) => i.supplierId === s.id).map((i) => i.name).join(", ") || "Sin ingredientes asignados"}
              </p>
            </section>
          ))}
        </div>
      )}

      {moveFor && (
        <MoveModal
          item={moveFor.item}
          type={moveFor.type}
          onClose={() => setMoveFor(null)}
          onSave={(m) => {
            dispatch({ type: "addMove", move: m });
            toast(`${m.type === "entrada" ? "Entrada" : "Salida"} apuntada`);
            setMoveFor(null);
          }}
        />
      )}
      {editItem && (
        <ItemModal
          item={editItem}
          onClose={() => setEditItem(null)}
          onSave={(i) => {
            dispatch({ type: "upsertStock", item: i });
            toast("Guardado");
            setEditItem(null);
          }}
        />
      )}
      {editSup && (
        <SupplierModal
          supplier={editSup}
          onClose={() => setEditSup(null)}
          onSave={(s) => {
            dispatch({ type: "upsertSupplier", supplier: s });
            toast("Proveedor guardado");
            setEditSup(null);
          }}
        />
      )}
    </>
  );
}

function StockBar({ s }: { s: StockItem }) {
  const isLow = s.qty < s.min;
  const pct = Math.min(100, (s.qty / Math.max(s.min * 2, 1)) * 100);
  return (
    <div className={cx("a-stock", isLow && "low")}>
      <div className="a-stock-t">
        <b>
          {s.qty} {s.unit}
        </b>
        <span className="a-muted">
          {isLow ? "Por debajo del mínimo · " : ""}mín. {s.min}
        </span>
      </div>
      <div className="a-stock-track">
        <div className="a-stock-fill" style={{ width: `${Math.max(3, pct)}%` }} />
      </div>
    </div>
  );
}

function MoveButtons({ onIn, onOut }: { onIn: () => void; onOut: () => void }) {
  return (
    <span style={{ display: "inline-flex", gap: 6 }}>
      <button className="a-ibtn" onClick={onIn} aria-label="Apuntar entrada" title="Entrada" style={{ color: "var(--verde)" }}>
        <ArrowDownToLine />
      </button>
      <button className="a-ibtn" onClick={onOut} aria-label="Apuntar salida" title="Salida" style={{ color: "var(--naranja-2)" }}>
        <ArrowUpFromLine />
      </button>
    </span>
  );
}

function MoveModal({ item, type, onClose, onSave }: { item: StockItem; type: StockMove["type"]; onClose: () => void; onSave: (m: StockMove) => void }) {
  const [qty, setQty] = useState("");
  const [note, setNote] = useState("");
  const n = Number(qty.replace(",", "."));
  return (
    <Modal
      open
      onClose={onClose}
      title={type === "entrada" ? "Apuntar entrada" : "Apuntar salida"}
      subtitle={`${item.name} · ahora hay ${item.qty} ${item.unit}`}
      footer={
        <>
          <button className="btn btn-ghost-dark" onClick={onClose}>
            Cancelar
          </button>
          <button
            className="btn"
            disabled={!(n > 0)}
            onClick={() => onSave({ id: uid("mv"), itemId: item.id, type, qty: n, date: new Date().toISOString().slice(0, 19), note: note || undefined })}
          >
            Apuntar
          </button>
        </>
      }
    >
      <div className="a-form">
        <Field label={`Cantidad (${item.unit})`}>
          <input autoFocus inputMode="decimal" value={qty} onChange={(e) => setQty(e.target.value)} placeholder="0" />
        </Field>
        <Field label="Nota (opcional)">
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder={type === "entrada" ? "Ej.: pedido semanal" : "Ej.: tartas del sábado"} />
        </Field>
        {n > 0 && (
          <div className="a-note">
            Quedarán {Math.max(0, +(item.qty + (type === "entrada" ? n : -n)).toFixed(3))} {item.unit}.
          </div>
        )}
      </div>
    </Modal>
  );
}

function ItemModal({ item, onClose, onSave }: { item: StockItem; onClose: () => void; onSave: (i: StockItem) => void }) {
  const { state } = useAdmin();
  const [i, setI] = useState(item);
  return (
    <Modal
      open
      onClose={onClose}
      title={item.name ? "Editar artículo" : item.kind === "terminado" ? "Nuevo producto terminado" : "Nuevo ingrediente"}
      footer={
        <>
          <button className="btn btn-ghost-dark" onClick={onClose}>
            Cancelar
          </button>
          <button className="btn" disabled={!i.name.trim()} onClick={() => onSave(i)}>
            Guardar
          </button>
        </>
      }
    >
      <div className="a-form">
        <Field label="Nombre">
          <input value={i.name} onChange={(e) => setI({ ...i, name: e.target.value })} />
        </Field>
        <div className="a-fgrid">
          <Field label="Unidad">
            <select value={i.unit} onChange={(e) => setI({ ...i, unit: e.target.value })}>
              {["kg", "g", "l", "ud", "caja"].map((u) => (
                <option key={u}>{u}</option>
              ))}
            </select>
          </Field>
          <Field label="Stock mínimo" hint="Te avisamos si baja de aquí.">
            <input inputMode="decimal" value={i.min} onChange={(e) => setI({ ...i, min: Number(e.target.value.replace(",", ".")) || 0 })} />
          </Field>
          {!item.name && (
            <Field label="Cantidad actual">
              <input inputMode="decimal" value={i.qty} onChange={(e) => setI({ ...i, qty: Number(e.target.value.replace(",", ".")) || 0 })} />
            </Field>
          )}
          {i.kind === "ingrediente" && (
            <Field label="Proveedor">
              <select value={i.supplierId ?? ""} onChange={(e) => setI({ ...i, supplierId: e.target.value || undefined })}>
                <option value="">Sin proveedor</option>
                {state.suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </Field>
          )}
        </div>
      </div>
    </Modal>
  );
}

function SupplierModal({ supplier, onClose, onSave }: { supplier: Supplier; onClose: () => void; onSave: (s: Supplier) => void }) {
  const [s, setS] = useState(supplier);
  return (
    <Modal
      open
      onClose={onClose}
      title={supplier.name ? "Editar proveedor" : "Nuevo proveedor"}
      footer={
        <>
          <button className="btn btn-ghost-dark" onClick={onClose}>
            Cancelar
          </button>
          <button className="btn" disabled={!s.name.trim()} onClick={() => onSave(s)}>
            Guardar
          </button>
        </>
      }
    >
      <div className="a-form">
        <Field label="Nombre">
          <input value={s.name} onChange={(e) => setS({ ...s, name: e.target.value })} />
        </Field>
        <Field label="Qué te sirve">
          <input value={s.supplies} onChange={(e) => setS({ ...s, supplies: e.target.value })} placeholder="Ej.: harinas, levadura" />
        </Field>
        <div className="a-fgrid">
          <Field label="Teléfono">
            <input inputMode="tel" value={s.phone ?? ""} onChange={(e) => setS({ ...s, phone: e.target.value || undefined })} />
          </Field>
          <Field label="Email">
            <input type="email" value={s.email ?? ""} onChange={(e) => setS({ ...s, email: e.target.value || undefined })} />
          </Field>
        </div>
        <Field label="Persona de contacto">
          <input value={s.contact ?? ""} onChange={(e) => setS({ ...s, contact: e.target.value || undefined })} />
        </Field>
      </div>
    </Modal>
  );
}

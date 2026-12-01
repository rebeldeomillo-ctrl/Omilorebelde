"use client";
import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2, ImagePlus, Cake } from "lucide-react";
import { useAdmin } from "@/services/adminStore";
import { CATEGORIES } from "@/data/products";
import { ALLERGENS, type Allergen, type CategoryId, type Product, type ProductSize } from "@/types";
import { Drawer, EmptyState, Field, PageHead, Toggle, useToast, uid } from "@/components/admin/ui";
import { cx, priceLabel } from "@/lib/format";

type Filter = "todos" | CategoryId;

export default function ProductosPage() {
  const { state, dispatch } = useAdmin();
  const toast = useToast();
  const [filter, setFilter] = useState<Filter>("todos");
  const [editing, setEditing] = useState<Product | null>(null);
  const [isNew, setIsNew] = useState(false);

  const list = useMemo(
    () =>
      state.products
        .filter((p) => filter === "todos" || p.category === filter)
        .sort((a, b) => (filter === "todos" ? 0 : a.sort - b.sort)),
    [state.products, filter],
  );
  const count = (c: Filter) => (c === "todos" ? state.products.length : state.products.filter((p) => p.category === c).length);

  const openNew = () => {
    const cat = filter === "todos" ? "tartas" : filter;
    setIsNew(true);
    setEditing({
      id: uid("prod"),
      name: "",
      category: cat,
      isExample: false,
      description: "",
      image: "",
      sizes: [{ id: uid("s"), label: cat === "tartas" ? "22 cm" : "Unidad", price: null }],
      allergens: [],
      vat: cat === "pan" ? 4 : 10,
      visible: true,
      orderable: cat === "tartas",
      sort: Math.max(0, ...state.products.map((p) => p.sort)) + 1,
    });
  };

  return (
    <>
      <PageHead
        eyebrow="Catálogo"
        title="Productos"
        sub="Lo que se ve en la web. Toca un producto para cambiarlo."
        actions={
          <button className="btn" onClick={openNew}>
            <Plus /> Añadir producto
          </button>
        }
      />

      <div className="a-toolbar">
        <div className="a-chips" role="tablist">
          {(["todos", ...CATEGORIES.map((c) => c.id)] as Filter[]).map((c) => (
            <button key={c} className={cx("a-fchip", filter === c && "on")} onClick={() => setFilter(c)}>
              {c === "todos" ? "Todos" : CATEGORIES.find((x) => x.id === c)?.name}
              <b>{count(c)}</b>
            </button>
          ))}
        </div>
      </div>

      {list.length === 0 ? (
        <div className="a-card">
          <EmptyState icon={Cake} title="Aún no hay productos aquí" sub="Pulsa «Añadir producto» para crear el primero." />
        </div>
      ) : (
        <div className="a-pgrid">
          {list.map((p, i) => (
            <article key={p.id} className={cx("a-card a-pcard", !p.visible && "hidden-p")}>
              <button className="a-pimg" onClick={() => (setIsNew(false), setEditing(p))} aria-label={`Editar ${p.name}`}>
                {p.image ? <img src={p.image} alt="" loading="lazy" /> : <ImagePlus style={{ color: "var(--ink-3)" }} />}
                {p.isExample ? <span className="chip chip-ejemplo">Ejemplo</span> : <span className="chip chip-real">Real</span>}
              </button>
              <div className="a-pname">{p.name || "Sin nombre"}</div>
              <div className="a-pmeta">
                <span className={cx("a-price", !p.sizes.some((s) => s.price != null) && "na")}>{priceLabel(p)}</span>
                <span className="a-muted a-small">{CATEGORIES.find((c) => c.id === p.category)?.name}</span>
              </div>
              <div className="a-pactions">
                <Toggle
                  checked={p.visible}
                  onChange={(v) => {
                    dispatch({ type: "upsertProduct", product: { ...p, visible: v } });
                    toast(v ? "Ahora se ve en la web" : "Oculto en la web");
                  }}
                  label={<span className="a-small a-muted">{p.visible ? "En la web" : "Oculto"}</span>}
                />
                <span style={{ flex: 1 }} />
                {filter !== "todos" && (
                  <>
                    <button className="a-ibtn" aria-label="Subir" disabled={i === 0} onClick={() => dispatch({ type: "moveProduct", id: p.id, dir: -1 })}>
                      <ArrowUp />
                    </button>
                    <button className="a-ibtn" aria-label="Bajar" disabled={i === list.length - 1} onClick={() => dispatch({ type: "moveProduct", id: p.id, dir: 1 })}>
                      <ArrowDown />
                    </button>
                  </>
                )}
                <button className="a-ibtn" aria-label="Editar" onClick={() => (setIsNew(false), setEditing(p))}>
                  <Pencil />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
      {filter === "todos" && list.length > 0 && (
        <p className="a-muted a-small" style={{ marginTop: 14 }}>
          Para cambiar el orden en la web, elige primero una categoría.
        </p>
      )}

      {editing && (
        <ProductEditor
          key={editing.id}
          product={editing}
          isNew={isNew}
          onClose={() => setEditing(null)}
          onSave={(p) => {
            dispatch({ type: "upsertProduct", product: p });
            toast(isNew ? "Producto creado" : "Cambios guardados");
            setEditing(null);
          }}
          onDelete={() => {
            if (!confirm(`¿Borrar «${editing.name || "este producto"}»? No se puede deshacer.`)) return;
            dispatch({ type: "deleteProduct", id: editing.id });
            toast("Producto borrado");
            setEditing(null);
          }}
        />
      )}
    </>
  );
}

async function downscale(file: File, max = 800): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = url;
    });
    const k = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * k);
    c.height = Math.round(img.height * k);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    const webp = c.toDataURL("image/webp", 0.82);
    return webp.startsWith("data:image/webp") ? webp : c.toDataURL("image/jpeg", 0.85);
  } finally {
    URL.revokeObjectURL(url);
  }
}

function ProductEditor({
  product,
  isNew,
  onClose,
  onSave,
  onDelete,
}: {
  product: Product;
  isNew: boolean;
  onClose: () => void;
  onSave: (p: Product) => void;
  onDelete: () => void;
}) {
  const [p, setP] = useState<Product>(structuredClone(product));
  const set = <K extends keyof Product>(k: K, v: Product[K]) => setP((x) => ({ ...x, [k]: v }));
  const setSize = (i: number, patch: Partial<ProductSize>) =>
    set("sizes", p.sizes.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  const toggleAllergen = (a: Allergen) =>
    set("allergens", p.allergens.includes(a) ? p.allergens.filter((x) => x !== a) : [...p.allergens, a]);

  const valid = p.name.trim().length > 0 && p.sizes.length > 0;

  return (
    <Drawer
      open
      onClose={onClose}
      title={isNew ? "Nuevo producto" : "Editar producto"}
      subtitle={isNew ? undefined : p.name}
      footer={
        <>
          {!isNew && (
            <button className="btn btn-ghost-dark" onClick={onDelete} style={{ marginRight: "auto" }}>
              <Trash2 /> Borrar
            </button>
          )}
          <button className="btn btn-ghost-dark" onClick={onClose}>
            Cancelar
          </button>
          <button className="btn" disabled={!valid} onClick={() => onSave({ ...p, name: p.name.trim() })}>
            Guardar
          </button>
        </>
      }
    >
      <div className="a-form">
        <div className="a-photo">
          <div className="a-pimg">
            {p.image ? <img src={p.image} alt="Vista previa" /> : <ImagePlus style={{ color: "var(--ink-3)" }} />}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <span className="btn btn-ghost-dark btn-sm a-file">
              <ImagePlus /> {p.image ? "Cambiar foto" : "Subir foto"}
              <input
                type="file"
                accept="image/*"
                aria-label="Subir foto"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (f) set("image", await downscale(f));
                }}
              />
            </span>
            <small className="a-muted a-small">Mejor con el fondo quitado. Vista previa local.</small>
          </div>
        </div>

        <Field label="Nombre">
          <input value={p.name} onChange={(e) => set("name", e.target.value)} placeholder="Ej.: Tarta Ferrero" />
        </Field>
        <div className="a-fgrid">
          <Field label="Categoría">
            <select value={p.category} onChange={(e) => set("category", e.target.value as CategoryId)}>
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="IVA" hint="Pan común 4 %, pastelería 10 %. Confírmalo con tu gestoría.">
            <select value={p.vat} onChange={(e) => set("vat", Number(e.target.value))}>
              <option value={4}>4 %</option>
              <option value={10}>10 %</option>
              <option value={21}>21 %</option>
            </select>
          </Field>
        </div>
        <Field label="Descripción corta">
          <textarea value={p.description} onChange={(e) => set("description", e.target.value)} placeholder="Una o dos frases que se verán en la web." />
        </Field>

        <div className="a-section-t">Tamaños y precios</div>
        <div className="a-list">
          <div className="a-size-row a-small a-muted" style={{ fontWeight: 650 }}>
            <span>Tamaño</span>
            <span>Precio (€)</span>
            <span className="srv">Raciones</span>
            <span />
          </div>
          {p.sizes.map((s, i) => (
            <div className="a-size-row" key={s.id}>
              <input className="a-input" value={s.label} onChange={(e) => setSize(i, { label: e.target.value })} aria-label="Tamaño" />
              <input
                className="a-input"
                inputMode="decimal"
                placeholder="A consultar"
                value={s.price ?? ""}
                onChange={(e) => {
                  const v = e.target.value.replace(",", ".");
                  setSize(i, { price: v === "" ? null : isNaN(Number(v)) ? s.price : Number(v) });
                }}
                aria-label="Precio"
              />
              <input className="a-input srv" value={s.servings ?? ""} placeholder="Consultar" onChange={(e) => setSize(i, { servings: e.target.value })} aria-label="Raciones" />
              <button className="a-ibtn" aria-label="Quitar tamaño" disabled={p.sizes.length === 1} onClick={() => set("sizes", p.sizes.filter((_, j) => j !== i))}>
                <Trash2 />
              </button>
            </div>
          ))}
          <button
            className="btn btn-ghost-dark btn-sm"
            style={{ alignSelf: "flex-start" }}
            onClick={() => set("sizes", [...p.sizes, { id: uid("s"), label: "", price: null }])}
          >
            <Plus /> Añadir tamaño
          </button>
        </div>
        <Field label="Texto si no hay precio" hint="Se muestra cuando el precio está vacío.">
          <input value={p.priceNote ?? ""} onChange={(e) => set("priceNote", e.target.value || undefined)} placeholder="Precio a consultar" />
        </Field>

        <div className="a-section-t">Alérgenos</div>
        {p.allergens.length === 0 && <div className="a-note">Sin marcar: en la web saldrá «Alérgenos pendientes de confirmar».</div>}
        <div className="a-check-grid">
          {ALLERGENS.map((a) => (
            <label key={a} className={cx("a-check", p.allergens.includes(a) && "on")}>
              <input type="checkbox" checked={p.allergens.includes(a)} onChange={() => toggleAllergen(a)} />
              {a}
            </label>
          ))}
        </div>

        <div className="a-section-t">En la web</div>
        <div className="a-list">
          <div className="a-row">
            <div className="a-row-main">
              <div className="a-row-t">Visible en la web</div>
              <div className="a-row-s">Si lo apagas, desaparece de la carta y la tienda.</div>
            </div>
            <Toggle checked={p.visible} onChange={(v) => set("visible", v)} />
          </div>
          <div className="a-row">
            <div className="a-row-main">
              <div className="a-row-t">Se puede encargar</div>
              <div className="a-row-s">Aparece en el formulario de encargos.</div>
            </div>
            <Toggle checked={p.orderable} onChange={(v) => set("orderable", v)} />
          </div>
          <div className="a-row">
            <div className="a-row-main">
              <div className="a-row-t">Es un ejemplo</div>
              <div className="a-row-s">Se marca «Ejemplo» en la web. Apágalo cuando sea real.</div>
            </div>
            <Toggle checked={p.isExample} onChange={(v) => set("isExample", v)} />
          </div>
        </div>
      </div>
    </Drawer>
  );
}

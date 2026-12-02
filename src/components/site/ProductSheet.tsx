"use client";
import { productPath } from "@/lib/slug";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { X, Check, CalendarClock, ChevronLeft, ChevronRight } from "lucide-react";
import type { Product } from "@/types";
import { useCart } from "@/services/cart";
import { cx, priceLabel, sizePrice } from "@/lib/format";
import { CATEGORIES } from "@/data/products";
import { QtyStepper } from "./QtyStepper";
import { flyToCart } from "./fly";

interface Props {
  product: Product | null;
  onClose: () => void;
  onStep?: (dir: 1 | -1) => void;
  variant?: "sheet" | "store";
}

export function ProductSheet({ product, onClose, onStep, variant = "sheet" }: Props) {
  const { add } = useCart();
  const [sizeId, setSizeId] = useState<string>("");
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);
  const [shown, setShown] = useState<Product | null>(product);

  useEffect(() => {
    if (product) {
      setShown(product);
      setSizeId(product.sizes[0]?.id ?? "");
      setQty(1);
      setAdded(false);
    }
  }, [product]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);

  const p = shown;
  const open = !!product;
  const size = p?.sizes.find((s) => s.id === sizeId) ?? p?.sizes[0];
  const cat = CATEGORIES.find((c) => c.id === p?.category);

  const onAdd = () => {
    if (!p) return;
    add(p, size, qty);
    flyToCart(imgRef.current);
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  };

  return (
    <>
      {variant === "sheet" && <div className={cx("scrim", open && "is-open")} onClick={onClose} />}
      <aside
        className={cx("sheet sheet-product", variant === "store" && "is-store", open && "is-open")}
        role="dialog"
        aria-modal={variant === "sheet"}
        aria-label={p?.name}
        aria-hidden={!open}
      >
        <div className="sheet-grab" />
        {p && (
          <>
            <div className="ps-media">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img ref={imgRef} src={p.image} alt={p.name} key={p.id} />
              <div className="ps-media-top">
                <span className="chip">{cat?.name}</span>
                {p.isExample ? <span className="chip chip-ejemplo">Ejemplo</span> : <span className="chip chip-real">De la casa</span>}
              </div>
              <button className="icon-btn ps-close" onClick={onClose} aria-label="Cerrar">
                <X />
              </button>
              {onStep && (
                <div className="ps-steps">
                  <button className="icon-btn" onClick={() => onStep(-1)} aria-label="Anterior">
                    <ChevronLeft />
                  </button>
                  <button className="icon-btn" onClick={() => onStep(1)} aria-label="Siguiente">
                    <ChevronRight />
                  </button>
                </div>
              )}
            </div>
            <div className="ps-body">
              <div className="ps-title">
                <h2>{p.name}</h2>
                <p className={cx("ps-price", (size?.price ?? null) == null && "is-note")}>
                  {p.sizes.length > 1 ? sizePrice(size, p) : priceLabel(p)}
                </p>
              </div>
              <p className="ps-desc">{p.description}</p>
              {!p.isExample && (
                <a className="sheet-page-link" href={productPath(p)}>
                  Ver la página de {p.name}
                </a>
              )}

              {!p.isExample && (
                <>
                  <div className="ps-row">
                    <span className="ps-label">Tamaño</span>
                    <div className="seg">
                      {p.sizes.map((s) => (
                        <button key={s.id} className={cx(s.id === size?.id && "is-on")} onClick={() => setSizeId(s.id)}>
                          {s.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <dl className="ps-facts">
                    <div>
                      <dt>Raciones</dt>
                      <dd>{size?.servings ?? p.servings ?? "Consultar"}</dd>
                    </div>
                    <div>
                      <dt>Alérgenos</dt>
                      <dd>{p.allergens.length ? p.allergens.join(", ") : "Consultar en tienda"}</dd>
                    </div>
                    <div>
                      <dt>Antelación</dt>
                      <dd>48 h</dd>
                    </div>
                  </dl>
                </>
              )}

              {p.orderable ? (
                <div className="ps-actions">
                  <QtyStepper value={qty} onChange={setQty} />
                  <button className={cx("btn btn-grow", added && "is-done")} onClick={onAdd}>
                    {added ? (
                      <>
                        <Check /> Añadido
                      </>
                    ) : (
                      "Añadir a tu pedido"
                    )}
                  </button>
                  <Link href={`/encargar?p=${p.id}`} className="btn btn-ghost-dark btn-icon" aria-label="Encargar con fecha" title="Encargar con fecha">
                    <CalendarClock />
                  </Link>
                </div>
              ) : (
                <div className="ps-soon">
                  <b>Próximamente</b>
                  <span>Producto de ejemplo. Pronto estará en la carta real.</span>
                </div>
              )}
            </div>
          </>
        )}
      </aside>
    </>
  );
}

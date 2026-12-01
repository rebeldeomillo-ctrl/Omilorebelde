"use client";
import Link from "next/link";
import { useEffect } from "react";
import { X, ShoppingBag, Trash2, ArrowRight } from "lucide-react";
import { useCart } from "@/services/cart";
import { cx, formatEUR } from "@/lib/format";
import { QtyStepper } from "./QtyStepper";

export function CartSheet() {
  const { lines, open, setOpen, total, hasUnpriced, setQty, remove, count } = useCart();
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [setOpen]);

  return (
    <>
      <div className={cx("scrim", open && "is-open")} onClick={() => setOpen(false)} />
      <aside className={cx("sheet sheet-cart", open && "is-open")} role="dialog" aria-modal="true" aria-label="Tu pedido" aria-hidden={!open}>
        <div className="sheet-grab" />
        <div className="sheet-head">
          <div>
            <p className="eyebrow">Tu pedido</p>
            <h2>{count ? `${count} ${count === 1 ? "producto" : "productos"}` : "Todavía vacío"}</h2>
          </div>
          <button className="icon-btn" onClick={() => setOpen(false)} aria-label="Cerrar">
            <X />
          </button>
        </div>

        {lines.length === 0 ? (
          <div className="cart-empty">
            <div className="cart-empty-ico">
              <ShoppingBag />
            </div>
            <p>
              Elige una tarta en la <b>carta</b> o paséate por la <b>tienda 3D</b>.
            </p>
            <div className="cart-empty-cta">
              <Link href="/carta" className="btn btn-dark btn-sm" onClick={() => setOpen(false)}>
                Ver la carta
              </Link>
              <Link href="/tienda" className="btn btn-ghost-dark btn-sm" onClick={() => setOpen(false)}>
                Tienda 3D
              </Link>
            </div>
          </div>
        ) : (
          <>
            <ul className="cart-lines">
              {lines.map((l) => (
                <li key={l.key}>
                  <div className="cart-thumb">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={l.image} alt="" />
                  </div>
                  <div className="cart-info">
                    <b>{l.name}</b>
                    <span>
                      {l.sizeLabel} · {l.unitPrice != null ? formatEUR(l.unitPrice) : "A consultar"}
                    </span>
                    <QtyStepper value={l.qty} onChange={(n) => setQty(l.key, n)} />
                  </div>
                  <button className="icon-btn icon-btn-sm" onClick={() => remove(l.key)} aria-label={`Quitar ${l.name}`}>
                    <Trash2 size={16} />
                  </button>
                </li>
              ))}
            </ul>
            <div className="cart-foot">
              <div className="cart-total">
                <span>Total estimado</span>
                <b>{formatEUR(total)}</b>
              </div>
              {hasUnpriced && <p className="cart-note">+ productos con precio a consultar. Marta te lo confirma.</p>}
              <Link href="/encargar?desde=pedido" className="btn btn-block" onClick={() => setOpen(false)}>
                Elegir recogida y pagar <ArrowRight />
              </Link>
              <p className="cart-note">Recogida en tienda con 48 h de antelación. Pago seguro con Stripe.</p>
            </div>
          </>
        )}
      </aside>
    </>
  );
}

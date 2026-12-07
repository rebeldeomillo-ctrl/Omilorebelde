"use client";
import { DELIVERY_FEE } from "@/lib/shop";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Check, ChevronLeft, ChevronRight, ShoppingBag, Sun, Sunset, PartyPopper } from "lucide-react";
import type { OrderLine, Product } from "@/types";
import { useCart } from "@/services/cart";
import { startCheckout } from "@/services/catalog";
import { track } from "@/lib/track";
import { cx, formatEUR, priceLabel, sizePrice } from "@/lib/format";
import { addDays, earliestPickup, formatLong, toISODate, WEEKDAYS_SHORT } from "@/lib/dates";
import { QtyStepper } from "@/components/site/QtyStepper";

const STEPS = ["Tarta", "Tamaño", "Fecha", "Resumen"];

export function OrderWizard({ tartas, leadHours }: { tartas: Product[]; leadHours: number }) {
  const params = useSearchParams();
  const cart = useCart();
  const orderable = tartas.filter((t) => t.orderable);
  const soon = tartas.filter((t) => !t.orderable);

  const [step, setStep] = useState(0);
  const [productId, setProductId] = useState<string | null>(null);
  const [sizeId, setSizeId] = useState("");
  const [qty, setQty] = useState(1);
  const [message, setMessage] = useState("");
  const [notes, setNotes] = useState("");
  const [date, setDate] = useState<string | null>(null);
  const [slot, setSlot] = useState<"mañana" | "tarde">("mañana");
  const [method, setMethod] = useState<"tienda" | "domicilio">("tienda");
  const [address, setAddress] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [accept, setAccept] = useState(false);
  const [includeCart, setIncludeCart] = useState(true);
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [payError, setPayError] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);

  // entrada desde una ficha (?p=) o desde "Tu pedido" (?desde=pedido)
  useEffect(() => {
    const p = params.get("p");
    const entry = orderable.find((t) => t.id === p);
    if (p && entry) {
      setProductId(p);
      setStep(1);
      // pulsó "Encargar" en la ficha
      track("AddToCart", { content_ids: [p], content_type: "product", value: entry.sizes[0]?.price ?? 0, currency: "EUR" });
    } else if (params.get("desde") === "pedido") {
      setStep(2);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const product = orderable.find((t) => t.id === productId) ?? null;
  const size = product?.sizes.find((s) => s.id === sizeId) ?? product?.sizes[0];
  useEffect(() => {
    if (product) setSizeId(product.sizes[0]?.id ?? "");
  }, [product]);

  const cartLines = includeCart ? cart.lines : [];
  const lines: OrderLine[] = useMemo(() => {
    const l: OrderLine[] = cartLines.map((c) => ({ productId: c.productId, name: c.name, sizeId: c.sizeId ?? c.key.split("|")[1], sizeLabel: c.sizeLabel, qty: c.qty, unitPrice: c.unitPrice }));
    if (product)
      l.unshift({ productId: product.id, name: product.name, sizeId: size?.id, sizeLabel: size?.label, qty, unitPrice: size?.price ?? null, note: message || undefined });
    return l;
  }, [cartLines, product, size, qty, message]);
  const shipping = method === "domicilio" ? DELIVERY_FEE : 0;
  const total = lines.reduce((a, l) => a + (l.unitPrice ?? 0) * l.qty, 0) + shipping;
  const unpriced = lines.some((l) => l.unitPrice == null);

  const phoneOk = /^[+\d][\d\s]{8,}$/.test(phone.trim());
  const canNext = [
    !!product || cartLines.length > 0,
    lines.length > 0,
    !!date && (method === "tienda" || address.trim().length > 7),
    name.trim().length > 1 && phoneOk && accept && lines.length > 0 && !!date,
  ][step];

  const next = () => {
    if (!canNext) {
      setTouched(true);
      return;
    }
    setTouched(false);
    if (step === 0 && !product) return setStep(2); // solo lo de "Tu pedido": salta el tamaño
    // llegó a "Tus datos": ya eligió tarta, entrega y fecha
    if (step === 2) track("InitiateCheckout", { value: total, currency: "EUR", num_items: lines.reduce((a, l) => a + l.qty, 0) });
    setStep((s) => Math.min(3, s + 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const back = () => {
    setTouched(false);
    setStep((s) => (s === 2 && !product ? 0 : Math.max(0, s - 1)));
  };

  const send = async () => {
    if (!canNext) return setTouched(true);
    if (unpriced) {
      setPayError("Hay productos con precio a consultar. Quítalos del pedido o escríbenos para encargarlos.");
      return;
    }
    setPayError(null);
    setSending(true);
    track("AddPaymentInfo", { value: total, currency: "EUR" });
    const res = await startCheckout({
      name,
      phone,
      email: email || undefined,
      pickupDate: date!,
      pickupTime: slot,
      method,
      address: method === "domicilio" ? address.trim() : undefined,
      lines,
      message: message || undefined,
      notes: notes || undefined,
    });
    if (res.ok) {
      if (includeCart) cart.clear();
      window.location.href = res.url;
      return;
    }
    setSending(false);
    setPayError(res.error);
  };

  if (done)
    return (
      <section className="order-done wrap">
        <div className="order-done-card rv in">
          <span className="order-done-ico">
            <PartyPopper />
          </span>
          <p className="eyebrow">Encargo enviado · simulación</p>
          <h1>
            ¡Gracias, <span className="hl">{name.split(" ")[0]}</span>!
          </h1>
          <p>
            Tu referencia es <b>{done}</b>. Marta te escribirá para <b>confirmar</b> el encargo para el{" "}
            <b>{formatLong(date!)}</b> ({slot}).
          </p>
          <p className="muted">Esto es una demostración: todavía no se envía ni se cobra nada.</p>
          <div className="order-done-ctas">
            <Link href="/" className="btn btn-dark">
              Volver al inicio
            </Link>
            <Link href="/carta" className="btn btn-ghost-dark">
              Seguir mirando
            </Link>
          </div>
        </div>
      </section>
    );

  return (
    <section className="order wrap">
      <header className="order-head">
        <p className="eyebrow">Encargos</p>
        <h1 className="page-title">
          Encarga tu <span className="hl">tarta</span>
        </h1>
        <ol className="order-steps" aria-label="Pasos">
          {STEPS.map((s, i) => (
            <li key={s} className={cx(i === step && "is-on", i < step && "is-done")}>
              <span>{i < step ? <Check size={14} /> : i + 1}</span>
              {s}
            </li>
          ))}
        </ol>
      </header>

      <div className="order-grid">
        <div className="order-main">
          {/* PASO 1 */}
          {step === 0 && (
            <div className="order-panel" key="s0">
              <h2 className="order-q">¿Qué tarta te apetece?</h2>
              {cart.lines.length > 0 && (
                <label className="cart-include">
                  <input type="checkbox" checked={includeCart} onChange={(e) => setIncludeCart(e.target.checked)} />
                  <ShoppingBag size={18} />
                  <span>
                    Incluir <b>Tu pedido</b> ({cart.count} {cart.count === 1 ? "producto" : "productos"})
                  </span>
                </label>
              )}
              <div className="pick-grid">
                {orderable.map((t) => (
                  <button
                    key={t.id}
                    className={cx("pick", productId === t.id && "is-on")}
                    onClick={() => setProductId(productId === t.id ? null : t.id)}
                    aria-pressed={productId === t.id}
                  >
                    <div className="pick-img">
                      <Image src={t.image} alt="" fill sizes="(max-width: 760px) 44vw, 220px" style={{ objectFit: "contain" }} />
                    </div>
                    <b>{t.name}</b>
                    <span>{priceLabel(t)}</span>
                    <i className="pick-check">
                      <Check size={16} />
                    </i>
                  </button>
                ))}
              </div>
              {soon.length > 0 && (
                <div className="soon-row">
                  <span className="chip chip-ejemplo">Próximamente</span>
                  <p>{soon.map((s) => s.name).join(" · ")}</p>
                </div>
              )}
            </div>
          )}

          {/* PASO 2 */}
          {step === 1 && product && (
            <div className="order-panel" key="s1">
              <h2 className="order-q">
                Tamaño y cantidad de <span className="hl">{product.name}</span>
              </h2>
              <div className="size-grid">
                {product.sizes.map((s) => (
                  <button key={s.id} className={cx("size-opt", size?.id === s.id && "is-on")} onClick={() => setSizeId(s.id)}>
                    <b>{s.label}</b>
                    <span>{sizePrice(s, product)}</span>
                    <small>Raciones: {s.servings ?? "Consultar"}</small>
                  </button>
                ))}
                <div className="size-opt is-static">
                  <b>¿Otro tamaño?</b>
                  <small>Escríbelo en las notas y Marta te dice precio.</small>
                </div>
              </div>
              <div className="field-row">
                <span className="field-label">Cantidad</span>
                <QtyStepper value={qty} onChange={setQty} max={10} />
              </div>
              <label className="field">
                <span className="field-label">
                  Texto en la tarta <em>opcional</em>
                </span>
                <input value={message} onChange={(e) => setMessage(e.target.value.slice(0, 40))} placeholder="Feliz cumple, Antía" />
                <small>{message.length}/40</small>
              </label>
              <label className="field">
                <span className="field-label">
                  Notas y alergias <em>opcional</em>
                </span>
                <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Alergias, colores, otro tamaño…" />
              </label>
            </div>
          )}

          {/* PASO 3 */}
          {step === 2 && (
            <div className="order-panel" key="s2">
              <h2 className="order-q">¿Recoges o te lo llevamos?</h2>
              <div className="slot-row" style={{ marginBottom: 14 }}>
                <button className={cx("slot", method === "tienda" && "is-on")} onClick={() => setMethod("tienda")}>
                  Recojo en tienda
                </button>
                <button className={cx("slot", method === "domicilio" && "is-on")} onClick={() => setMethod("domicilio")}>
                  A domicilio · +{DELIVERY_FEE} €
                </button>
              </div>
              {method === "domicilio" && (
                <p className="order-help">
                  Solo en <b>Vigo</b>. El envío son <b>{formatEUR(DELIVERY_FEE)}</b> y se suman al total. Marta te confirma la hora antes de salir.
                </p>
              )}
              {method === "domicilio" && (
                <label className="field">
                  <span className="field-label">Dirección de entrega</span>
                  <input value={address} onChange={(e) => setAddress(e.target.value.slice(0, 160))} placeholder="Calle, número, piso y código postal" autoComplete="street-address" />
                </label>
              )}
              <h2 className="order-q">{method === "tienda" ? "¿Qué día la recoges?" : "¿Para qué día?"}</h2>
              <p className="order-help">
                Necesitamos <b>{leadHours} h</b> de antelación. La fecha queda <b>a confirmar</b> por Marta.
              </p>
              <Calendar value={date} onChange={setDate} earliest={earliestPickup(leadHours)} />
              <div className="slot-row">
                {(
                  [
                    ["mañana", "Por la mañana", Sun],
                    ["tarde", "Por la tarde", Sunset],
                  ] as const
                ).map(([k, l, Icon]) => (
                  <button key={k} className={cx("slot", slot === k && "is-on")} onClick={() => setSlot(k)}>
                    <Icon size={20} /> {l}
                  </button>
                ))}
              </div>
              <p className="order-help small">{method === "tienda" ? "Recogida en tienda: José Antela Conde 7, bajo." : "Entrega en la dirección que nos has dado."}</p>
            </div>
          )}

          {/* PASO 4 */}
          {step === 3 && (
            <div className="order-panel" key="s3">
              <h2 className="order-q">Tus datos para confirmarlo</h2>
              <div className="field-2">
                <label className={cx("field", touched && name.trim().length < 2 && "is-error")}>
                  <span className="field-label">Nombre</span>
                  <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder="Tu nombre" />
                </label>
                <label className={cx("field", touched && !phoneOk && "is-error")}>
                  <span className="field-label">Teléfono</span>
                  <input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="tel" placeholder="600 000 000" />
                </label>
              </div>
              <label className="field">
                <span className="field-label">
                  Email <em>opcional</em>
                </span>
                <input value={email} onChange={(e) => setEmail(e.target.value)} inputMode="email" autoComplete="email" placeholder="tu@email.com" />
              </label>
              <label className={cx("check", touched && !accept && "is-error")}>
                <input type="checkbox" checked={accept} onChange={(e) => setAccept(e.target.checked)} />
                <span>Entiendo que el encargo queda <b>pendiente</b> hasta que Marta lo confirme.</span>
              </label>
            </div>
          )}

          {touched && !canNext && (
            <p className="order-error" role="alert">
              {["Elige una tarta para seguir.", "Revisa el tamaño.", "Elige un día de recogida.", "Completa nombre, teléfono y la casilla."][step]}
            </p>
          )}

          <div className="order-nav">
            {step > 0 ? (
              <button className="btn btn-ghost-dark" onClick={back}>
                <ArrowLeft /> Atrás
              </button>
            ) : (
              <span />
            )}
            {step < 3 ? (
              <button className={cx("btn", !canNext && "is-soft")} onClick={next}>
                Continuar <ArrowRight />
              </button>
            ) : (
              <button className={cx("btn", !canNext && "is-soft")} onClick={send} disabled={sending}>
                {sending ? "Abriendo pago seguro…" : `Pagar ${formatEUR(total)}`}
                {!sending && <ArrowRight />}
              </button>
            )}
          </div>
        </div>

        {/* RESUMEN */}
        <aside className="order-summary" aria-label="Resumen">
          <p className="eyebrow">Resumen</p>
          {lines.length === 0 ? (
            <p className="muted">Aún no has elegido nada.</p>
          ) : (
            <ul>
              {lines.map((l, i) => (
                <li key={i}>
                  <span>
                    <b>
                      {l.qty}× {l.name}
                    </b>
                    <small>
                      {l.sizeLabel}
                      {l.note ? ` · «${l.note}»` : ""}
                    </small>
                  </span>
                  <em>{l.unitPrice != null ? formatEUR(l.unitPrice * l.qty) : "A consultar"}</em>
                </li>
              ))}
            </ul>
          )}
          <div className="sum-row">
            <span>{method === "tienda" ? "Recogida" : "Entrega a domicilio"}</span>
            <b>{date ? `${formatLong(date)} · ${slot}` : "—"}</b>
          </div>
          {shipping > 0 && (
            <div className="sum-row">
              <span>Envío a domicilio</span>
              <b>{formatEUR(shipping)}</b>
            </div>
          )}
          <div className="sum-total">
            <span>Total</span>
            <b>{formatEUR(total)}</b>
          </div>
          {unpriced && <p className="sum-note">+ productos con precio a consultar</p>}
          <p className="sum-note">Precios con IVA incluido. Pago seguro con tarjeta a través de Stripe.</p>
          <p className="sum-note">
            Al pagar aceptas las <a href="/legal/condiciones" target="_blank" style={{ textDecoration: "underline" }}>condiciones de compra</a> y la{" "}
            <a href="/legal/privacidad" target="_blank" style={{ textDecoration: "underline" }}>política de privacidad</a>.
          </p>
          {payError && <p className="sum-note" role="alert" style={{ color: "#c0262d", fontWeight: 600 }}>{payError}</p>}
        </aside>
      </div>
    </section>
  );
}

function Calendar({ value, onChange, earliest }: { value: string | null; onChange: (d: string) => void; earliest: Date }) {
  const [month, setMonth] = useState(() => new Date(earliest.getFullYear(), earliest.getMonth(), 1));
  const first = new Date(earliest.getFullYear(), earliest.getMonth(), 1);
  const maxMonth = new Date(first.getFullYear(), first.getMonth() + 3, 1);
  const startOffset = (month.getDay() + 6) % 7; // lunes primero
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const raw = new Intl.DateTimeFormat("es-ES", { month: "long", year: "numeric" }).format(month);
  const label = raw.charAt(0).toUpperCase() + raw.slice(1);
  const minISO = toISODate(earliest);
  const todayISO = toISODate(new Date());
  const maxISO = toISODate(addDays(earliest, 90));

  return (
    <div className="cal">
      <div className="cal-head">
        <button
          className="icon-btn"
          onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}
          disabled={month <= first}
          aria-label="Mes anterior"
        >
          <ChevronLeft />
        </button>
        <b>{label}</b>
        <button
          className="icon-btn"
          onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}
          disabled={month >= maxMonth}
          aria-label="Mes siguiente"
        >
          <ChevronRight />
        </button>
      </div>
      <div className="cal-grid" role="grid">
        {WEEKDAYS_SHORT.map((d) => (
          <span key={d} className="cal-wd">
            {d}
          </span>
        ))}
        {Array.from({ length: startOffset }).map((_, i) => (
          <span key={"e" + i} />
        ))}
        {Array.from({ length: days }).map((_, i) => {
          const iso = toISODate(new Date(month.getFullYear(), month.getMonth(), i + 1));
          const disabled = iso < minISO || iso > maxISO;
          return (
            <button
              key={iso}
              className={cx("cal-day", value === iso && "is-on", iso === todayISO && "is-today")}
              disabled={disabled}
              onClick={() => onChange(iso)}
              aria-pressed={value === iso}
              aria-label={formatLong(iso)}
            >
              {i + 1}
            </button>
          );
        })}
      </div>
      <p className="cal-legend">
        <i /> Días con menos de 48 h: no disponibles
      </p>
    </div>
  );
}

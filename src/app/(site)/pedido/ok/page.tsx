"use client";
import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { PartyPopper, Loader2, AlertCircle } from "lucide-react";
import { formatEUR } from "@/lib/format";
import { track } from "@/lib/track";

interface Confirm {
  paid: boolean;
  number?: string;
  name?: string;
  pickupDate?: string;
  pickupTime?: string;
  method?: string;
  address?: string | null;
  total?: number;
  lines?: { name: string; qty: number; sizeLabel: string }[];
  error?: string;
}

function longDate(iso?: string) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" });
}

function Inner() {
  const id = useSearchParams().get("session_id");
  const [data, setData] = useState<Confirm | null>(null);

  useEffect(() => {
    if (!id) return setData({ paid: false, error: "Falta la referencia del pago." });
    let tries = 0;
    const load = async () => {
      const r = await fetch(`/api/checkout/confirm?session_id=${encodeURIComponent(id)}`, { cache: "no-store" });
      const d: Confirm = await r.json().catch(() => ({ paid: false, error: "No se pudo comprobar el pago." }));
      if (!d.paid && !d.error && tries++ < 5) return setTimeout(load, 1500);
      setData(d);
      if (d.paid) {
        // una sola vez por pedido, aunque recargue la página
        const k = "omr-compra-" + d.number;
        try {
          if (!sessionStorage.getItem(k)) {
            sessionStorage.setItem(k, "1");
            track("Purchase", { value: d.total ?? 0, currency: "EUR" });
          }
        } catch {}
      }
    };
    load();
  }, [id]);

  return (
    <section className="order-done wrap">
      <div className="order-done-card rv in">
        {!data ? (
          <>
            <span className="order-done-ico">
              <Loader2 className="spin" />
            </span>
            <p className="eyebrow">Comprobando el pago…</p>
            <h1>Un segundo</h1>
          </>
        ) : data.paid ? (
          <>
            <span className="order-done-ico">
              <PartyPopper />
            </span>
            <p className="eyebrow">Pago recibido · Pedido {data.number}</p>
            <h1>
              ¡Gracias, <span className="hl">{data.name?.split(" ")[0]}</span>!
            </h1>
            <p>
              Tu pedido está pagado y <b>entra en preparación</b>.{" "}
              {data.method === "domicilio" ? (
                <>
                  Te lo llevamos el <b>{longDate(data.pickupDate)}</b> ({data.pickupTime}) a <b>{data.address}</b>. Envío incluido en el total. Marta te llamará para confirmar la hora.
                </>
              ) : (
                <>
                  Lo tendrás listo el <b>{longDate(data.pickupDate)}</b> ({data.pickupTime}) en José Antela Conde 7, bajo, Vigo.
                </>
              )}
            </p>
            {data.lines && (
              <ul style={{ listStyle: "none", padding: 0, margin: "18px 0", textAlign: "left" }}>
                {data.lines.map((l, i) => (
                  <li key={i}>
                    {l.qty}× <b>{l.name}</b> · {l.sizeLabel}
                  </li>
                ))}
              </ul>
            )}
            {data.total != null && (
              <p>
                Total pagado: <b>{formatEUR(data.total)}</b> <span className="muted">(IVA incluido)</span>
              </p>
            )}
            <p className="muted">Recibirás el recibo de Stripe en tu email.</p>
          </>
        ) : (
          <>
            <span className="order-done-ico">
              <AlertCircle />
            </span>
            <p className="eyebrow">Pago no completado</p>
            <h1>No hemos recibido el pago</h1>
            <p>{data.error ?? "Si crees que es un error, llámanos o escríbenos por Instagram con tu nombre."}</p>
          </>
        )}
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
}

export default function PedidoOk() {
  return (
    <Suspense>
      <Inner />
    </Suspense>
  );
}

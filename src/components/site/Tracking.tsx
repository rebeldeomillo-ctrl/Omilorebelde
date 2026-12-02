"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

const PIXEL = process.env.NEXT_PUBLIC_META_PIXEL_ID;
const KEY = "omr-cookies-v1";

interface Fbq {
  (...args: unknown[]): void;
  queue: unknown[];
  loaded: boolean;
  version: string;
  callMethod?: (...a: unknown[]) => void;
}

function loadPixel(id: string) {
  const w = window as unknown as { fbq?: Fbq; _fbq?: Fbq };
  if (w.fbq) return;
  const fbq = ((...args: unknown[]) => {
    if (fbq.callMethod) fbq.callMethod(...args);
    else fbq.queue.push(args);
  }) as Fbq;
  fbq.queue = [];
  fbq.loaded = true;
  fbq.version = "2.0";
  w.fbq = fbq;
  w._fbq = fbq;
  const s = document.createElement("script");
  s.async = true;
  s.src = "https://connect.facebook.net/es_ES/fbevents.js";
  document.head.appendChild(s);
  fbq("init", id);
  fbq("track", "PageView");
}

/** Píxel de Meta + aviso de cookies. No hace nada hasta que exista NEXT_PUBLIC_META_PIXEL_ID y el visitante acepte. */
export function Tracking() {
  const path = usePathname();
  const [ask, setAsk] = useState(false);

  useEffect(() => {
    if (!PIXEL) return;
    let v: string | null = null;
    try {
      v = localStorage.getItem(KEY);
    } catch {}
    if (v === "si") loadPixel(PIXEL);
    else if (v !== "no") setAsk(true);
  }, []);

  useEffect(() => {
    const w = window as unknown as { fbq?: (...a: unknown[]) => void };
    w.fbq?.("track", "PageView");
  }, [path]);

  if (!PIXEL || !ask) return null;
  const answer = (ok: boolean) => {
    try {
      localStorage.setItem(KEY, ok ? "si" : "no");
    } catch {}
    setAsk(false);
    if (ok) loadPixel(PIXEL);
  };
  return (
    <div className="cookie-bar" role="dialog" aria-label="Cookies">
      <p>
        Usamos cookies de <b>Meta</b> para medir nuestros anuncios. Puedes aceptarlas o rechazarlas. <a href="/legal/cookies" style={{ textDecoration: "underline" }}>Más información</a>
      </p>
      <div>
        <button className="btn btn-ghost-dark btn-sm" onClick={() => answer(false)}>
          Rechazar
        </button>
        <button className="btn btn-dark btn-sm" onClick={() => answer(true)}>
          Aceptar
        </button>
      </div>
    </div>
  );
}

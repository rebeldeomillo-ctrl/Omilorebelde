"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { ADS_KEY, rememberAdClick, rememberOrigin, track } from "@/lib/track";

const ON = !!process.env.NEXT_PUBLIC_META_DATASET_ID;

/** Aviso de medición de anuncios. No se carga ningún código de Meta en el navegador: todo va por nuestro servidor, y solo si se acepta. */
export function Tracking() {
  const path = usePathname();
  const [ask, setAsk] = useState(false);

  useEffect(() => {
    if (!ON) return;
    let v: string | null = null;
    try {
      v = localStorage.getItem(ADS_KEY);
    } catch {}
    if (v !== "si" && v !== "no") setAsk(true);
  }, []);

  useEffect(() => {
    if (!path?.startsWith("/admin")) rememberOrigin();
    if (!ON || path?.startsWith("/admin")) return;
    rememberAdClick();
    track("PageView");
  }, [path]);

  if (!ON || !ask || path?.startsWith("/admin")) return null;
  const answer = (ok: boolean) => {
    try {
      localStorage.setItem(ADS_KEY, ok ? "si" : "no");
    } catch {}
    setAsk(false);
    if (ok) {
      rememberAdClick();
      track("PageView");
    }
  };
  return (
    <div className="cookie-bar" role="dialog" aria-label="Medición de anuncios">
      <p>
        ¿Nos dejas avisar a <b>Meta</b> (Instagram y Facebook) de tu visita y tu pedido para saber si nuestros anuncios funcionan?{" "}
        <a href="/legal/cookies" style={{ textDecoration: "underline" }}>
          Más información
        </a>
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

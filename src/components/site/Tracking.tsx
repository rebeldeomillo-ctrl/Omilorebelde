"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { ADS_KEY, PIXEL_ID, rememberAdClick, rememberOrigin, track } from "@/lib/track";

const ON = !!PIXEL_ID;

/** Aviso de medición de anuncios. El píxel de Meta solo se carga si el visitante acepta. */
export function Tracking() {
  const path = usePathname();
  const [ask, setAsk] = useState(false);

  useEffect(() => {
    if (!ON) return;
    let v: string | null = null;
    try {
      v = localStorage.getItem(ADS_KEY);
    } catch {}
    if (v === "si" || v === "no") return;
    const t = setTimeout(() => setAsk(true), 2500);
    return () => clearTimeout(t);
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
    <div className="cookie-bar" role="dialog" aria-label="Cookies de anuncios">
      <p>
        Usamos cookies de Instagram y Facebook para medir nuestros anuncios.{" "}
        <a href="/legal/cookies">Saber más</a>
      </p>
      <div>
        <button className="btn btn-ghost-dark btn-sm" onClick={() => answer(false)}>
          No, gracias
        </button>
        <button className="btn btn-dark btn-sm" onClick={() => answer(true)}>
          Vale
        </button>
      </div>
    </div>
  );
}

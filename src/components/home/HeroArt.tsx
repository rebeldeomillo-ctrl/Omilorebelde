"use client";
import Image from "next/image";
import { useEffect, useRef } from "react";

/** Tarta flotante + sello giratorio. Se mueve suave con el ratón/scroll. */
export function HeroArt() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    let tx = 0,
      ty = 0,
      x = 0,
      y = 0,
      sy = 0;
    const tick = () => {
      raf = 0;
      const ts = Math.min(window.scrollY, 900);
      x += (tx - x) * 0.08;
      y += (ty - y) * 0.08;
      sy += (ts - sy) * 0.15;
      el.style.setProperty("--px", x.toFixed(4));
      el.style.setProperty("--py", y.toFixed(4));
      el.style.setProperty("--sy", (sy / 900).toFixed(4));
      if (Math.abs(tx - x) > 0.001 || Math.abs(ty - y) > 0.001 || Math.abs(ts - sy) > 0.5) raf = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      tx = e.clientX / innerWidth - 0.5;
      ty = e.clientY / innerHeight - 0.5;
      wake();
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("scroll", wake, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", wake);
    };
  }, []);

  return (
    <div className="hero-art" ref={ref} aria-hidden>
      <div className="hero-cake">
        <Image src="/img/p/malcriada.webp" alt="" width={1400} height={1010} priority sizes="(max-width: 760px) 62vw, 30vw" />
      </div>
      <div className="hero-stamp">
        <svg viewBox="0 0 200 200">
          <defs>
            <path id="stampPath" d="M100,100 m-74,0 a74,74 0 1,1 148,0 a74,74 0 1,1 -148,0" />
          </defs>
          <text>
            <textPath href="#stampPath" textLength="462" lengthAdjust="spacing">TARTAS POR ENCARGO · HECHO A MANO · VIGO ·</textPath>
          </text>
        </svg>
        <span>
          48<small>h</small>
        </span>
      </div>
      <div className="hero-tag">
        <b>La Malcriada</b>
        <span>La novedad de la casa</span>
      </div>
    </div>
  );
}

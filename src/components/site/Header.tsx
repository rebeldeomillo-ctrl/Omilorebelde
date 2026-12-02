"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ShoppingBag, Menu, X, ArrowUpRight } from "lucide-react";
import { useCart } from "@/services/cart";
import { Wordmark } from "./Wordmark";
import { cx } from "@/lib/format";
import { INSTAGRAM_URL } from "@/data/business";

const NAV = [
  { href: "/carta", label: "Carta" },
  { href: "/tienda", label: "Ver tienda" },
  { href: "/encargar", label: "Encargar" },
  { href: "/#local", label: "El local" },
];

export function Header() {
  const { count, setOpen, bump } = useCart();
  const [menu, setMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [pop, setPop] = useState(false);
  const path = usePathname();

  useEffect(() => setMenu(false), [path]);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => {
    if (!bump) return;
    setPop(true);
    const t = setTimeout(() => setPop(false), 600);
    return () => clearTimeout(t);
  }, [bump]);
  useEffect(() => {
    document.documentElement.style.overflow = menu ? "hidden" : "";
  }, [menu]);

  return (
    <>
      <header className={cx("s-header", scrolled && "is-scrolled", path === "/tienda" && "is-store")}>
        <div className="s-header-bar">
          <Link href="/" className="s-header-logo" aria-label="Inicio">
            <Wordmark tone="dark" />
          </Link>
          <nav className="s-nav" aria-label="Principal">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className={cx(path === n.href && "is-active")}>
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="s-header-actions">
            <button
              className={cx("s-cart-btn", pop && "is-pop")}
              onClick={() => setOpen(true)}
              aria-label={`Tu pedido, ${count} productos`}
              data-cart-target
            >
              <ShoppingBag />
              <span className="s-cart-label">Tu pedido</span>
              {count > 0 && <span className="s-cart-count">{count}</span>}
            </button>
            <button className="s-menu-btn" onClick={() => setMenu(true)} aria-label="Abrir menú">
              <Menu />
            </button>
          </div>
        </div>
      </header>

      <div className={cx("s-menu", menu && "is-open")} role="dialog" aria-modal="true" aria-hidden={!menu}>
        <div className="s-menu-top">
          <Wordmark />
          <button className="s-menu-close" onClick={() => setMenu(false)} aria-label="Cerrar menú">
            <X />
          </button>
        </div>
        <nav className="s-menu-links">
          {[{ href: "/", label: "Inicio" }, ...NAV, { href: "/#contacto", label: "Contacto" }].map((n, i) => (
            <Link key={n.href} href={n.href} style={{ transitionDelay: menu ? `${80 + i * 45}ms` : "0ms" }}>
              <span>{String(i + 1).padStart(2, "0")}</span>
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="s-menu-foot">
          <Link href="/encargar" className="btn">
            Encargar una tarta
          </Link>
          <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer" className="s-menu-ig">
            @o_millo_rebelde <ArrowUpRight size={16} />
          </a>
        </div>
      </div>
    </>
  );
}

"use client";
import "./admin.css";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  CalendarClock,
  Cake,
  FileText,
  Users,
  Boxes,
  Settings,
  LayoutDashboard,
  MoreHorizontal,
  ExternalLink,
  CreditCard,
  LogOut,
  LifeBuoy,
  Megaphone,
  BarChart3,
} from "lucide-react";
import { AdminAuthGate, useAdminAuth } from "@/services/adminAuth";
import { Guide, useGuide } from "@/components/admin/Guide";
import { AdminStoreProvider, useAdmin } from "@/services/adminStore";
import { ToastProvider } from "@/components/admin/ui";
import { cx } from "@/lib/format";
import { TEAM_KEY } from "@/lib/track";

const NAV = [
  { href: "/admin/pedidos", label: "Encargos web", short: "Encargos", icon: CreditCard },
  { href: "/admin", label: "Resumen", short: "Resumen", icon: LayoutDashboard },
  { href: "/admin/encargos", label: "Encargos manuales", short: "Manuales", icon: CalendarClock },
  { href: "/admin/productos", label: "Productos", short: "Productos", icon: Cake },
  { href: "/admin/publicidad", label: "Publicidad", short: "Publicidad", icon: Megaphone },
  { href: "/admin/visitas", label: "Visitas web", short: "Visitas", icon: BarChart3 },
  { href: "/admin/facturas", label: "Facturas", short: "Facturas", icon: FileText },
  { href: "/admin/inventario", label: "Inventario", short: "Inventario", icon: Boxes },
  { href: "/admin/clientes", label: "Clientes", short: "Clientes", icon: Users },
  { href: "/admin/ajustes", label: "Ajustes", short: "Ajustes", icon: Settings },
];
const MOBILE_MAIN = 4;

function isOn(path: string, href: string) {
  return href === "/admin" ? path === "/admin" : path.startsWith(href);
}

function Brand() {
  return (
    <Link href="/admin" className="a-brand" aria-label="Panel de O Millo Rebelde">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="a-brand-logo" src="/img/wordmark-dark.webp" alt="O Millo Rebelde" width={160} height={90} />
      <div className="a-brand-sub">
        <i /> Panel de gestión
      </div>
    </Link>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname() ?? "/admin";
  const { state, saveError } = useAdmin();
  const { user, logout } = useAdminAuth();
  const guide = useGuide();
  const [more, setMore] = useState(false);
  const newOrders = state.orders.filter((o) => o.status === "nuevo").length;

  useEffect(() => setMore(false), [path]);
  // quien entra al panel es del equipo: sus visitas a la web no cuentan
  useEffect(() => {
    try {
      localStorage.setItem(TEAM_KEY, "1");
    } catch {}
  }, []);

  const badge = (href: string) =>
    href === "/admin/encargos" && newOrders > 0 ? <span className="a-badge">{newOrders}</span> : null;

  const moreActive = NAV.slice(MOBILE_MAIN).some((n) => isOn(path, n.href));

  return (
    <div className="a-root">
      <meta name="robots" content="noindex, nofollow" />
      <aside className="a-side">
        <Brand />
        <nav className="a-nav" aria-label="Secciones del panel">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className={cx(isOn(path, n.href) && "on")}>
              <n.icon /> {n.label}
              {badge(n.href)}
            </Link>
          ))}
        </nav>
        <div className="a-side-foot">
          <Link href="/" target="_blank">
            <ExternalLink /> Ver la web
          </Link>
          <button className="a-logout" onClick={guide.show}>
            <LifeBuoy /> Guía
          </button>
          <button className="a-logout" onClick={logout} title={user.email ?? ""}>
            <LogOut /> Salir
          </button>
        </div>
      </aside>

      <div className="a-mtop">
        <Brand />
        <Link href="/" className="a-web" target="_blank">
          Ver web <ExternalLink />
        </Link>
      </div>

      <Guide open={guide.open} onClose={guide.close} />
      <main className="a-main">
        {saveError && (
          <div className="a-demo" role="alert">
            <span>{saveError}</span>
          </div>
        )}
        {children}
      </main>

      <nav className="a-bnav" aria-label="Secciones del panel">
        {NAV.slice(0, MOBILE_MAIN).map((n) => (
          <Link key={n.href} href={n.href} className={cx(isOn(path, n.href) && "on")}>
            <n.icon />
            {n.short}
            {badge(n.href)}
          </Link>
        ))}
        <button className={cx((more || moreActive) && "on")} onClick={() => setMore((m) => !m)} aria-expanded={more}>
          <MoreHorizontal />
          Más
        </button>
      </nav>
      {more && (
        <>
          <div className="a-scrim" style={{ zIndex: 69 }} onClick={() => setMore(false)} />
          <div className="a-more">
            {NAV.slice(MOBILE_MAIN).map((n) => (
              <Link key={n.href} href={n.href} className={cx(isOn(path, n.href) && "on")}>
                <n.icon /> {n.label}
              </Link>
            ))}
            <Link href="/" target="_blank">
              <ExternalLink /> Ver la web
            </Link>
            <button onClick={guide.show}>
              <LifeBuoy /> Guía
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AdminAuthGate>
      <AdminStoreProvider>
        <ToastProvider>
          <Shell>{children}</Shell>
        </ToastProvider>
      </AdminStoreProvider>
    </AdminAuthGate>
  );
}

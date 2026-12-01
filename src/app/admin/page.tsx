"use client";
import Link from "next/link";
import {
  Euro,
  TrendingUp,
  CalendarClock,
  PackageOpen,
  AlertTriangle,
  BellRing,
  FileWarning,
  Settings2,
  ChevronRight,
  CheckCircle2,
} from "lucide-react";
import { useAdmin, orderTotal, invoiceTotals } from "@/services/adminStore";
import { PageHead, StatCard, StatusChip, EmptyState } from "@/components/admin/ui";
import { formatEUR, formatEURShort } from "@/lib/format";
import { addDays, formatLong, isoOffset, toISODate } from "@/lib/dates";
import type { Order } from "@/types";

export default function ResumenPage() {
  const { state } = useAdmin();
  const today = isoOffset(0);
  const tomorrow = isoOffset(1);
  const custName = (id: string) => state.customers.find((c) => c.id === id)?.name ?? "Cliente";

  // ventas por día: mostrador (demo) + encargos entregados ese día
  const days = Array.from({ length: 7 }, (_, i) => addDays(new Date(), i - 6));
  const sales = days.map((d, i) => {
    const iso = toISODate(d);
    const orders = state.orders
      .filter((o) => o.status === "entregado" && o.pickupDate === iso)
      .reduce((a, o) => a + orderTotal(o), 0);
    return { iso, d, value: (state.counterSales[i] ?? 0) + orders };
  });
  const max = Math.max(...sales.map((s) => s.value), 1);
  const todaySales = sales[6].value;
  const weekSales = sales.reduce((a, s) => a + s.value, 0);

  const active = (o: Order) => o.status !== "cancelado" && o.status !== "entregado";
  const byTime = (a: Order, b: Order) => (a.pickupTime ?? "").localeCompare(b.pickupTime ?? "");
  const ordersToday = state.orders.filter((o) => o.pickupDate === today && o.status !== "cancelado").sort(byTime);
  const ordersTomorrow = state.orders.filter((o) => o.pickupDate === tomorrow && active(o)).sort(byTime);
  const lowStock = state.stock.filter((s) => s.qty < s.min);
  const newOrders = state.orders.filter((o) => o.status === "nuevo");
  const pendingInv = state.invoices.filter((i) => i.status === "pendiente");
  const pendingSettings = [
    state.settings.nif === "Pendiente" && "NIF",
    state.settings.phone === "Pendiente" && "teléfono",
    !state.settings.hoursConfirmed && "horario",
    state.settings.postalCode === "Pendiente" && "código postal",
  ].filter(Boolean) as string[];

  const wd = new Intl.DateTimeFormat("es-ES", { weekday: "short" });

  return (
    <>
      <PageHead
        eyebrow={formatLong(today)}
        title="Hola, Marta"
        sub="Así va el obrador hoy."
        actions={
          <Link href="/admin/encargos?nuevo=1" className="btn">
            <CalendarClock /> Nuevo encargo
          </Link>
        }
      />

      <div className="a-grid a-kpis" style={{ marginBottom: 16 }}>
        <StatCard dark icon={Euro} label="Ventas de hoy" value={formatEURShort(Math.round(todaySales))} foot="Mostrador + encargos" />
        <StatCard icon={TrendingUp} label="Últimos 7 días" value={formatEURShort(Math.round(weekSales))} foot={`Media ${formatEURShort(Math.round(weekSales / 7))} al día`} />
        <StatCard icon={CalendarClock} label="Recogidas hoy" value={ordersToday.length} foot={`${ordersTomorrow.length} para mañana`} />
        <StatCard icon={PackageOpen} label="Poco stock" value={lowStock.length} foot={lowStock.length ? "Revisa inventario" : "Todo en orden"} />
      </div>

      <div className="a-grid a-split" style={{ marginBottom: 16 }}>
        <section className="a-card a-chart-card">
          <div className="a-card-h">
            <h2>
              <TrendingUp /> Ventas de la semana
            </h2>
            <Link href="/admin/facturas" className="a-link">
              Facturas <ChevronRight />
            </Link>
          </div>
          <div className="a-chart" role="img" aria-label="Ventas de los últimos 7 días">
            {sales.map((s, i) => (
              <div key={s.iso} className={"a-bar" + (i === 6 ? " today" : "")}>
                <span className="a-bar-v">{Math.round(s.value)}€</span>
                <div className="a-bar-col" style={{ height: `${Math.max(4, (s.value / max) * 100)}%` }} />
                <span className="a-bar-d">{i === 6 ? "Hoy" : wd.format(s.d).replace(".", "")}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="a-card">
          <div className="a-card-h">
            <h2>
              <BellRing /> Avisos
            </h2>
          </div>
          <div className="a-list">
            {newOrders.length > 0 && (
              <Alert
                tone="orange"
                icon={<BellRing />}
                title={`${newOrders.length} encargo${newOrders.length > 1 ? "s" : ""} sin confirmar`}
                sub="Confírmalos para que el cliente sepa que está en marcha."
                href="/admin/encargos?estado=nuevo"
              />
            )}
            {lowStock.length > 0 && (
              <Alert
                tone="red"
                icon={<AlertTriangle />}
                title={`Quedan pocos: ${lowStock.slice(0, 3).map((s) => s.name.toLowerCase()).join(", ")}${lowStock.length > 3 ? "…" : ""}`}
                sub="Por debajo del mínimo que marcaste."
                href="/admin/inventario"
              />
            )}
            {pendingInv.length > 0 && (
              <Alert
                tone="yellow"
                icon={<FileWarning />}
                title={`${pendingInv.length} factura${pendingInv.length > 1 ? "s" : ""} pendiente${pendingInv.length > 1 ? "s" : ""} de cobro`}
                sub={formatEUR(pendingInv.reduce((a, i) => a + invoiceTotals(i).total, 0)) + " en total"}
                href="/admin/facturas"
              />
            )}
            {pendingSettings.length > 0 && (
              <Alert
                tone="muted"
                icon={<Settings2 />}
                title="Faltan datos del negocio"
                sub={"Pendiente: " + pendingSettings.join(", ") + "."}
                href="/admin/ajustes"
              />
            )}
            {!newOrders.length && !lowStock.length && !pendingInv.length && !pendingSettings.length && (
              <EmptyState icon={CheckCircle2} title="Sin avisos" sub="Todo en orden por hoy." />
            )}
          </div>
        </section>
      </div>

      <div className="a-grid a-two">
        <OrdersCard title="Recogidas de hoy" orders={ordersToday} custName={custName} empty="Hoy no hay recogidas." />
        <OrdersCard title="Recogidas de mañana" orders={ordersTomorrow} custName={custName} empty="Mañana no hay recogidas." muted />
      </div>

      {lowStock.length > 0 && (
        <section className="a-card" style={{ marginTop: 16 }}>
          <div className="a-card-h">
            <h2>
              <PackageOpen /> Poco stock
            </h2>
            <Link href="/admin/inventario" className="a-link">
              Inventario <ChevronRight />
            </Link>
          </div>
          <div className="a-list">
            {lowStock.map((s) => (
              <div className="a-row" key={s.id}>
                <div className="a-row-main">
                  <div className="a-row-t">{s.name}</div>
                  <div className="a-row-s">
                    Quedan {s.qty} {s.unit} · mínimo {s.min} {s.unit}
                  </div>
                </div>
                <span className="a-status t-red">Reponer</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </>
  );
}

function Alert({
  tone,
  icon,
  title,
  sub,
  href,
}: {
  tone: string;
  icon: React.ReactNode;
  title: string;
  sub: string;
  href: string;
}) {
  return (
    <Link href={href} className="a-alert">
      <span className={"a-alert-ico t-" + tone}>{icon}</span>
      <div style={{ minWidth: 0, flex: 1 }}>
        <div className="a-alert-t">{title}</div>
        <div className="a-alert-s">{sub}</div>
      </div>
      <ChevronRight style={{ width: 18, color: "var(--ink-3)", flex: "none", alignSelf: "center" }} />
    </Link>
  );
}

function OrdersCard({
  title,
  orders,
  custName,
  empty,
  muted,
}: {
  title: string;
  orders: Order[];
  custName: (id: string) => string;
  empty: string;
  muted?: boolean;
}) {
  return (
    <section className="a-card">
      <div className="a-card-h">
        <h2>
          <CalendarClock /> {title}
        </h2>
        <Link href="/admin/encargos" className="a-link">
          Ver todos <ChevronRight />
        </Link>
      </div>
      {orders.length === 0 ? (
        <EmptyState icon={CalendarClock} title={empty} />
      ) : (
        <div className="a-list">
          {orders.map((o) => (
            <Link href={`/admin/encargos?id=${o.id}`} className="a-row" key={o.id}>
              <span className={"a-time" + (muted ? " muted" : "")}>{o.pickupTime ?? "—"}</span>
              <div className="a-row-main">
                <div className="a-row-t">{custName(o.customerId)}</div>
                <div className="a-row-s">{o.lines.map((l) => `${l.qty}× ${l.name}`).join(" · ")}</div>
              </div>
              <StatusChip status={o.status} />
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}

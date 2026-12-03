"use client";
import { useCallback, useEffect, useState } from "react";
import { Megaphone, Euro, ShoppingBag, MousePointerClick, TrendingUp, RefreshCw, Loader2, PlugZap } from "lucide-react";
import { PageHead, StatCard, EmptyState, Tone } from "@/components/admin/ui";
import { useAdminAuth } from "@/services/adminAuth";
import { formatEUR } from "@/lib/format";

interface AdRow {
  id: string;
  name: string;
  campaign: string;
  adset: string;
  spend: number;
  impressions: number;
  reach: number;
  clicks: number;
  purchases: number;
  purchaseValue: number;
  profileVisits: number;
}
interface Data {
  connected: boolean;
  conversions: boolean;
  days: number;
  error?: string;
  web: {
    orders: number;
    revenue: number;
    adOrders: number;
    adRevenue: number;
    byAd: Record<string, { orders: number; revenue: number }>;
    bySource?: Record<string, { orders: number; revenue: number }>;
  };
  rows?: AdRow[];
  daily?: { date: string; spend: number; clicks: number }[];
  campaigns?: { id: string; name: string; status: string; budget: number; daily: boolean; remaining: number; stop: string | null }[];
}

const RANGES = [7, 14, 30, 90];
const STATUS: Record<string, [string, string]> = {
  ACTIVE: ["En marcha", "green"],
  PAUSED: ["En pausa", "yellow"],
  IN_PROCESS: ["En revisión", "yellow"],
  PENDING_REVIEW: ["En revisión", "yellow"],
  WITH_ISSUES: ["Con problemas", "red"],
  DISAPPROVED: ["Rechazada", "red"],
  ARCHIVED: ["Archivada", "muted"],
};
const n = new Intl.NumberFormat("es-ES");
const SOURCE_LABEL: Record<string, string> = {
  meta: "Anuncios",
  instagram: "Instagram (perfil e historias)",
  directo: "Directo o buscador",
};
const AD_LABEL: Record<string, string> = {
  a_novedad: "A · Novedad",
  b_por_encargo: "B · Por encargo",
  c_domicilio: "C · A domicilio",
};

export default function PublicidadPage() {
  const { api } = useAdminAuth();
  const [data, setData] = useState<Data | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [days, setDays] = useState(30);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const r = await api(`/api/admin/ads?days=${days}`);
    const d = await r.json().catch(() => ({}));
    setLoading(false);
    if (!r.ok) return setErr(d.error ?? "No se pudo cargar la publicidad.");
    setErr(null);
    setData(d);
  }, [api, days]);

  useEffect(() => {
    load();
    const t = setInterval(load, 5 * 60000);
    return () => clearInterval(t);
  }, [load]);

  const rows = data?.rows ?? [];
  const spend = rows.reduce((s, r) => s + r.spend, 0);
  const clicks = rows.reduce((s, r) => s + r.clicks, 0);
  const impressions = rows.reduce((s, r) => s + r.impressions, 0);
  const web = data?.web;
  const roas = spend > 0 && web ? web.adRevenue / spend : 0;
  const costPerSale = web && web.adOrders > 0 ? spend / web.adOrders : 0;
  const sources = Object.entries(web?.bySource ?? {}).sort((a, b) => b[1].revenue - a[1].revenue);
  const sourceMax = Math.max(1, ...sources.map(([, v]) => v.revenue));
  const daily = data?.daily ?? [];
  const max = Math.max(1, ...daily.map((d) => d.spend));

  return (
    <>
      <PageHead
        eyebrow="Anuncios de Instagram y Facebook"
        title="Publicidad"
        sub="Lo que se gasta y lo que vuelve en ventas. Las ventas son las reales de la web, no las que estima Meta."
        actions={
          <>
            <div className="a-seg">
              {RANGES.map((d) => (
                <button key={d} className={days === d ? "on" : ""} onClick={() => setDays(d)}>
                  {d} días
                </button>
              ))}
            </div>
            <button className="a-ibtn" onClick={load} aria-label="Actualizar">
              {loading ? <Loader2 className="spin" /> : <RefreshCw />}
            </button>
          </>
        }
      />
      {err && <div className="a-note">{err}</div>}
      {data && !data.connected && (
        <div className="a-note">
          <b>
            <PlugZap size={15} style={{ verticalAlign: "-2px" }} /> Falta enchufar la cuenta de anuncios.
          </b>{" "}
          {data.error
            ? `Meta responde: ${data.error}`
            : "Las ventas que llegan desde los anuncios ya se cuentan aquí. El gasto, los clics y cada anuncio aparecerán en cuanto se conecte la cuenta de Meta."}
        </div>
      )}
      {data && !data.conversions && (
        <div className="a-note">
          Meta todavía no recibe las ventas de la web, así que aún no puede buscar compradores por su cuenta. Se activa al conectar la medición de ventas.
        </div>
      )}

      <div className="a-kpis">
        <StatCard dark icon={Euro} label="Gastado" value={data?.connected ? formatEUR(spend) : "—"} foot={`Últimos ${days} días`} />
        <StatCard
          icon={ShoppingBag}
          label="Ventas desde anuncios"
          value={web ? formatEUR(web.adRevenue) : "—"}
          foot={web ? `${web.adOrders} de ${web.orders} pedidos pagados` : undefined}
        />
        <StatCard
          icon={TrendingUp}
          label="Retorno"
          value={roas > 0 ? `× ${roas.toFixed(1).replace(".", ",")}` : "—"}
          foot={costPerSale > 0 ? `${formatEUR(costPerSale)} por cada venta` : "Por cada euro gastado"}
        />
        <StatCard
          icon={MousePointerClick}
          label="Clics a la web"
          value={data?.connected ? n.format(clicks) : "—"}
          foot={clicks > 0 ? `${formatEUR(spend / clicks)} por clic · visto ${n.format(impressions)} veces` : undefined}
        />
      </div>

      <div className="a-two" style={{ marginTop: 18 }}>
        <section className="a-card">
          <div className="a-card-h">
            <h2 className="a-section-t">Anuncio por anuncio</h2>
          </div>
          {!data ? (
            <p className="a-muted">Cargando…</p>
          ) : rows.length === 0 ? (
            <EmptyState
              icon={Megaphone}
              title={data.connected ? "Aún no hay anuncios en marcha" : "Sin datos de Meta todavía"}
              sub={data.connected ? "En cuanto se activen, aquí verás cuál vende más." : "Cuando se conecte la cuenta, aquí verás cuál vende más."}
            />
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table className="a-table">
                <thead>
                  <tr>
                    <th>Anuncio</th>
                    <th className="num">Gastado</th>
                    <th className="num">Clics</th>
                    <th className="num">Ventas</th>
                    <th className="num">Vendido</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => {
                    const key = Object.keys(AD_LABEL).find((k) => r.name.toLowerCase().includes(AD_LABEL[k].slice(4).toLowerCase()));
                    const sold = key ? web?.byAd[key] : undefined;
                    return (
                      <tr key={r.id}>
                        <td style={{ whiteSpace: "nowrap" }}>
                          <b>{r.name}</b>
                          <div className="a-small a-muted">{r.adset}</div>
                        </td>
                        <td className="num">{formatEUR(r.spend)}</td>
                        <td className="num">
                          {n.format(r.clicks)}
                          {r.clicks > 0 && <div className="a-small a-muted" style={{ whiteSpace: "nowrap" }}>{formatEUR(r.spend / r.clicks)} / clic</div>}
                          {r.profileVisits > 0 && <div className="a-small" style={{ whiteSpace: "nowrap" }}>{n.format(r.profileVisits)} visitas al perfil</div>}
                        </td>
                        <td className="num">{sold?.orders ?? r.purchases ?? 0}</td>
                        <td className="num">
                          <b>{formatEUR(sold?.revenue ?? r.purchaseValue ?? 0)}</b>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          {web && Object.keys(web.byAd).length > 0 && (
            <>
              <h3 className="a-section-t" style={{ marginTop: 22, fontSize: 15 }}>
                Ventas de la web por anuncio
              </h3>
              <table className="a-table">
                <tbody>
                  {Object.entries(web.byAd).map(([k, v]) => (
                    <tr key={k}>
                      <td>{AD_LABEL[k] ?? k}</td>
                      <td className="num" style={{ whiteSpace: "nowrap" }}>{v.orders} {v.orders === 1 ? "pedido" : "pedidos"}</td>
                      <td className="num">
                        <b>{formatEUR(v.revenue)}</b>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </section>

        <div style={{ display: "grid", gap: 16, alignContent: "start" }}>
          <section className="a-card">
            <div className="a-card-h">
              <h2 className="a-section-t">Campañas</h2>
            </div>
            {!data?.campaigns?.length ? (
              <p className="a-muted">Nada publicado todavía.</p>
            ) : (
              data.campaigns.map((c) => {
                const [label, tone] = STATUS[c.status] ?? [c.status, "muted"];
                const used = c.budget > 0 && !c.daily ? Math.min(100, ((c.budget - c.remaining) / c.budget) * 100) : 0;
                return (
                  <div key={c.id} style={{ padding: "12px 0", borderTop: "1px solid rgba(64,34,45,.07)" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" }}>
                      <b style={{ fontSize: 14 }}>{c.name}</b>
                      <Tone tone={tone}>{label}</Tone>
                    </div>
                    {c.budget > 0 && (
                      <>
                        <div className="a-small a-muted" style={{ marginTop: 6 }}>
                          {c.daily ? `${formatEUR(c.budget)} al día` : `${formatEUR(c.budget - c.remaining)} de ${formatEUR(c.budget)}`}
                          {c.stop ? ` · hasta el ${new Date(c.stop).toLocaleDateString("es-ES", { day: "numeric", month: "short" })}` : ""}
                        </div>
                        {!c.daily && (
                          <div style={{ height: 8, borderRadius: 99, background: "rgba(64,34,45,.08)", marginTop: 8, overflow: "hidden" }}>
                            <div style={{ width: `${used}%`, height: "100%", borderRadius: 99, background: "linear-gradient(90deg,#d98aa3,#c2446f)" }} />
                          </div>
                        )}
                      </>
                    )}
                  </div>
                );
              })
            )}
          </section>

          <section className="a-card">
            <div className="a-card-h">
              <h2 className="a-section-t">De dónde vienen los pedidos</h2>
            </div>
            {!sources.length ? (
              <p className="a-muted">Sin pedidos pagados en este periodo.</p>
            ) : (
              sources.map(([k, v]) => (
                <div key={k} style={{ padding: "10px 0", borderTop: "1px solid rgba(64,34,45,.07)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 10, fontSize: 14 }}>
                    <span>
                      <b>{SOURCE_LABEL[k] ?? k}</b> <span className="a-muted">· {v.orders} {v.orders === 1 ? "pedido" : "pedidos"}</span>
                    </span>
                    <b>{formatEUR(v.revenue)}</b>
                  </div>
                  <div style={{ height: 8, borderRadius: 99, background: "rgba(64,34,45,.08)", marginTop: 8, overflow: "hidden" }}>
                    <div
                      style={{
                        width: `${Math.max(3, (v.revenue / sourceMax) * 100)}%`,
                        height: "100%",
                        borderRadius: 99,
                        background: k === "meta" ? "linear-gradient(90deg,#d98aa3,#c2446f)" : "linear-gradient(90deg,#5a3342,#40222d)",
                      }}
                    />
                  </div>
                </div>
              ))
            )}
          </section>

          <section className="a-card">
            <div className="a-card-h">
              <h2 className="a-section-t">Gasto por día</h2>
            </div>
            {daily.length === 0 ? (
              <p className="a-muted">Sin gasto en este periodo.</p>
            ) : (
              <div style={{ display: "flex", alignItems: "flex-end", gap: 3, height: 130 }}>
                {daily.map((d) => (
                  <div
                    key={d.date}
                    title={`${new Date(d.date + "T12:00:00").toLocaleDateString("es-ES", { day: "numeric", month: "short" })}: ${formatEUR(d.spend)} · ${d.clicks} clics`}
                    style={{
                      flex: 1,
                      minWidth: 3,
                      height: `${Math.max(4, (d.spend / max) * 100)}%`,
                      borderRadius: 6,
                      background: "linear-gradient(180deg,#d98aa3,#c2446f)",
                    }}
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </>
  );
}

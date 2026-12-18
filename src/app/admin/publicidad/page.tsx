"use client";
import { Fragment, useCallback, useEffect, useState } from "react";
import { Megaphone, Euro, ShoppingBag, MousePointerClick, TrendingUp, RefreshCw, Loader2, PlugZap, Clock } from "lucide-react";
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
  status?: string;
}
interface Data {
  connected: boolean;
  conversions: boolean;
  days: number;
  error?: string;
  /** Hora de la última foto guardada de la cuenta (cuando los datos no llegan en directo). */
  snapshotAt?: string | null;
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
  campaigns?: { id: string; name: string; status: string; budget: number; daily: boolean; remaining: number; start?: string | null; stop: string | null }[];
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
  ADSET_PAUSED: ["En pausa", "yellow"],
  CAMPAIGN_PAUSED: ["En pausa", "yellow"],
};
const OFF = new Set(["PAUSED", "ADSET_PAUSED", "CAMPAIGN_PAUSED", "ARCHIVED", "DELETED"]);
const n = new Intl.NumberFormat("es-ES");
const when = (iso: string) =>
  new Date(iso).toLocaleString("es-ES", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" });
/** Lo que gasta al día una campaña con tope total: lo que queda repartido entre los días que faltan. */
const perDay = (c: { remaining: number; start?: string | null; stop: string | null }) => {
  if (!c.stop || c.remaining <= 0) return 0;
  const from = Math.max(Date.now(), c.start ? new Date(c.start).getTime() : 0);
  const left = (new Date(c.stop).getTime() - from) / 86400000;
  return left > 0 ? c.remaining / Math.max(1, left) : 0;
};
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

  // Los anuncios parados que nunca gastaron nada (versiones sustituidas) no se enseñan: solo meten ruido.
  const rows = (data?.rows ?? []).filter((r) => !(OFF.has(r.status ?? "") && r.spend === 0 && r.clicks === 0));
  const spend = rows.reduce((s, r) => s + r.spend, 0);
  const clicks = rows.reduce((s, r) => s + r.clicks, 0);
  const impressions = rows.reduce((s, r) => s + r.impressions, 0);
  const web = data?.web;
  const roas = spend > 0 && web ? web.adRevenue / spend : 0;
  const costPerSale = web && web.adOrders > 0 ? spend / web.adOrders : 0;
  const sources = Object.entries(web?.bySource ?? {}).sort((a, b) => b[1].revenue - a[1].revenue);
  const sourceMax = Math.max(1, ...sources.map(([, v]) => v.revenue));
  // anuncios agrupados por conjunto (ventas, seguidores…), el conjunto que más gasta primero
  const groups = Object.entries(
    rows.reduce<Record<string, AdRow[]>>((g, r) => {
      (g[r.adset] ??= []).push(r);
      return g;
    }, {}),
  ).sort(
    (a, b) =>
      // lo que está en marcha primero; dentro de cada bloque, el que más gasta
      Number(a[1].every((r) => OFF.has(r.status ?? ""))) - Number(b[1].every((r) => OFF.has(r.status ?? ""))) ||
      b[1].reduce((s, r) => s + r.spend, 0) - a[1].reduce((s, r) => s + r.spend, 0),
  );
  /** Estado del anuncio y ventas reales de la web que trajo (si no hay, las que cuenta Meta). */
  const sale = (r: AdRow) => {
    const key = Object.keys(AD_LABEL).find((k) => r.name.toLowerCase().includes(AD_LABEL[k].slice(4).toLowerCase()));
    const sold = key ? web?.byAd[key] : undefined;
    return {
      st: r.status ? STATUS[r.status] ?? [r.status, "muted"] : null,
      // los anuncios de seguidores no venden: su resultado son las visitas al perfil de Instagram
      follow: /seguidores/i.test(r.adset) || /seguidores/i.test(r.campaign ?? ""),
      orders: sold?.orders ?? r.purchases ?? 0,
      revenue: sold?.revenue ?? r.purchaseValue ?? 0,
    };
  };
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
      {data?.connected && data.snapshotAt && (
        <p className="a-small a-muted" style={{ margin: "-6px 0 14px", display: "flex", alignItems: "center", gap: 6 }}>
          <Clock size={14} /> Datos de Meta actualizados el {when(data.snapshotAt)}
        </p>
      )}
      {data && !data.conversions && (
        <div className="a-note">
          Las ventas de los anuncios se cuentan aquí, desde la web. De momento Meta busca a quien hace clic; cuando se active el píxel de Meta buscará directamente a quien compra.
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

      <div className="a-two a-pub" style={{ marginTop: 18 }}>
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
            <>
              <div className="a-table-wrap">
                <table className="a-table">
                  <thead>
                    <tr>
                      <th>Anuncio</th>
                      <th className="num">Gastado</th>
                      <th className="num">Clics</th>
                      <th className="num">Resultado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {groups.map(([adset, list]) => (
                      <Fragment key={adset}>
                        <tr>
                          <td colSpan={4} className="a-small a-muted" style={{ paddingBottom: 2, maxWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={adset}>
                            {adset}
                          </td>
                        </tr>
                        {list.map((r) => {
                          const v = sale(r);
                          return (
                            <tr key={r.id}>
                              <td className="a-pub-name">
                                <b>{r.name}</b>
                                {v.st && (
                                  <div style={{ marginTop: 5 }}>
                                    <Tone tone={v.st[1]}>{v.st[0]}</Tone>
                                  </div>
                                )}
                              </td>
                              <td className="num">{formatEUR(r.spend)}</td>
                              <td className="num">
                                {n.format(r.clicks)}
                                {r.clicks > 0 && <div className="a-small a-muted" style={{ whiteSpace: "nowrap" }}>{formatEUR(r.spend / r.clicks)} / clic</div>}
                              </td>
                              <td className="num">
                                {v.follow ? (
                                  <>
                                    <b>{n.format(r.profileVisits)}</b>
                                    <div className="a-small a-muted" style={{ whiteSpace: "nowrap" }}>
                                      {r.profileVisits === 1 ? "visita al perfil" : "visitas al perfil"}
                                    </div>
                                  </>
                                ) : (
                                  <>
                                    <b>{formatEUR(v.revenue)}</b>
                                    <div className="a-small a-muted" style={{ whiteSpace: "nowrap" }}>
                                      {v.orders} {v.orders === 1 ? "venta" : "ventas"}
                                    </div>
                                  </>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </Fragment>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="a-mcards">
                {groups.map(([adset, list]) => (
                  <Fragment key={adset}>
                    <div className="a-small a-muted" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{adset}</div>
                    {list.map((r) => {
                      const v = sale(r);
                      return (
                        <div key={r.id} className="a-row">
                          <div className="a-row-main">
                            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                              <div className="a-row-t">{r.name}</div>
                              {v.st && <Tone tone={v.st[1]}>{v.st[0]}</Tone>}
                            </div>
                            <div className="a-row-s">
                              Gastado <b>{formatEUR(r.spend)}</b> · {n.format(r.clicks)} {r.clicks === 1 ? "clic" : "clics"}
                              {r.clicks > 0 ? ` · ${formatEUR(r.spend / r.clicks)} / clic` : ""}
                            </div>
                            <div className="a-row-s">
                              {v.follow ? (
                                <>
                                  Trajo <b>{n.format(r.profileVisits)}</b> {r.profileVisits === 1 ? "visita al perfil" : "visitas al perfil"}
                                </>
                              ) : (
                                <>
                                  Vendido <b>{formatEUR(v.revenue)}</b> · {v.orders} {v.orders === 1 ? "venta" : "ventas"}
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </Fragment>
                ))}
              </div>
            </>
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
              [...data.campaigns].sort((a, b) => Number(OFF.has(a.status)) - Number(OFF.has(b.status))).map((c) => {
                const [label, tone] = STATUS[c.status] ?? [c.status, "muted"];
                const used = c.budget > 0 && !c.daily ? Math.min(100, ((c.budget - c.remaining) / c.budget) * 100) : 0;
                const paused = OFF.has(c.status);
                const rate = c.daily || paused ? 0 : perDay(c);
                return (
                  <div key={c.id} style={{ padding: "12px 0", borderTop: "1px solid rgba(64,34,45,.07)" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "flex-start" }}>
                      <b style={{ fontSize: 14, minWidth: 0, overflowWrap: "anywhere" }}>{c.name}</b>
                      <span style={{ flexShrink: 0, whiteSpace: "nowrap" }}>
                        <Tone tone={tone}>{label}</Tone>
                      </span>
                    </div>
                    {c.budget > 0 && (
                      <>
                        <div className="a-small a-muted" style={{ marginTop: 6 }}>
                          {c.daily ? `${formatEUR(c.budget)} al día` : `${formatEUR(c.budget - c.remaining)} de ${formatEUR(c.budget)}`}
                          {c.stop ? ` · hasta el ${new Date(c.stop).toLocaleDateString("es-ES", { day: "numeric", month: "short" })}` : ""}
                        </div>
                        {rate > 0 && (
                          <div className="a-small" style={{ marginTop: 4 }}>
                            Gasta unos <b>{formatEUR(rate)} al día</b> · tope total {formatEUR(c.budget)}
                          </div>
                        )}
                        {paused && !c.daily && c.remaining > 0 && (
                          <div className="a-small a-muted" style={{ marginTop: 4 }}>
                            Parada · {formatEUR(c.remaining)} sin gastar (no se cobran)
                          </div>
                        )}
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

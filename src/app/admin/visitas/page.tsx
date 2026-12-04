"use client";
import { useCallback, useEffect, useState } from "react";
import { Users, Eye, Smartphone, Instagram, RefreshCw, Loader2, MapPin, Compass, FileText, ShieldCheck, UserX } from "lucide-react";
import { PageHead, StatCard, EmptyState } from "@/components/admin/ui";
import { useAdminAuth } from "@/services/adminAuth";

interface Item {
  name: string;
  value: number;
}
interface Data {
  days: number;
  visitors: number;
  pageviews: number;
  daily: { day: string; visitors: number; pageviews: number }[];
  sources: Item[];
  countries: Item[];
  cities: Item[];
  pages: Item[];
  devices: Item[];
  excluded: boolean;
}

const RANGES = [7, 30, 90] as const;
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
let regions: Intl.DisplayNames | null = null;
const country = (code: string) => {
  try {
    regions ??= new Intl.DisplayNames(["es"], { type: "region" });
    return code.length === 2 ? (regions.of(code) ?? code) : code;
  } catch {
    return code;
  }
};
const page = (p: string) => (p === "inicio" ? "Inicio" : p.replace(/-/g, " ").replace(/\//g, " › ").replace(/^./, (c) => c.toUpperCase()));
const shortDay = (iso: string) => new Date(iso + "T12:00:00").toLocaleDateString("es-ES", { day: "numeric", month: "short" });

function Bars({ items, label, total }: { items: Item[]; label?: (n: string) => string; total: number }) {
  if (!items.length) return <p className="a-muted">Sin datos todavía.</p>;
  const max = Math.max(...items.map((i) => i.value));
  return (
    <div className="a-hbars">
      {items.map((i) => (
        <div key={i.name} className="a-hbar">
          <div className="a-hbar-top">
            <span>{label ? label(i.name) : i.name}</span>
            <b>
              {i.value} <small>{pct(i.value, total)} %</small>
            </b>
          </div>
          <div className="a-hbar-track">
            <div className="a-hbar-fill" style={{ width: `${Math.max(4, (i.value / max) * 100)}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function VisitasPage() {
  const { api } = useAdminAuth();
  const [days, setDays] = useState<(typeof RANGES)[number]>(30);
  const [data, setData] = useState<Data | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const r = await api(`/api/admin/visits?days=${days}`);
    const d = await r.json().catch(() => ({}));
    setLoading(false);
    if (!r.ok) return setErr(d.error ?? "No se pudieron cargar las visitas.");
    setErr(null);
    setData(d);
  }, [api, days]);

  useEffect(() => {
    load();
    const t = setInterval(load, 60000);
    return () => clearInterval(t);
  }, [load]);

  const exclude = async (on: boolean) => {
    setSaving(true);
    await api("/api/admin/visits", { method: "POST", body: JSON.stringify({ exclude: on }) });
    setSaving(false);
    load();
  };

  const v = data?.visitors ?? 0;
  const social = (data?.sources ?? []).filter((s) => /instagram|facebook|anuncios/i.test(s.name)).reduce((a, s) => a + s.value, 0);
  const mobile = data?.devices.find((d) => d.name === "Móvil")?.value ?? 0;
  const chart = (data?.daily ?? []).slice(-Math.min(days, 30));
  const maxDay = Math.max(1, ...chart.map((d) => d.visitors));

  return (
    <>
      <PageHead
        eyebrow="Web · sin cookies"
        title="Visitas a la web"
        sub="Personas reales: sin robots y sin contarte a ti ni al equipo."
        actions={
          <>
            <div className="a-seg">
              {RANGES.map((r) => (
                <button key={r} className={days === r ? "on" : ""} onClick={() => setDays(r)}>
                  {r} días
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

      {data && (
        <div className={"a-me" + (data.excluded ? " on" : "")}>
          {data.excluded ? <ShieldCheck size={18} /> : <UserX size={18} />}
          <p>
            {data.excluded ? (
              <>
                <b>Tus visitas desde esta conexión no cuentan.</b> Si cambias de wifi o usas datos del móvil, vuelve a pulsarlo desde allí.
              </>
            ) : (
              <>
                <b>¿Esta es tu conexión?</b> Púlsalo para que tus visitas no se cuenten (hazlo en casa, en la tienda y en tu móvil).
              </>
            )}
          </p>
          {data.excluded ? (
            <button className="a-me-undo" disabled={saving} onClick={() => exclude(false)}>
              Volver a contar
            </button>
          ) : (
            <button className="btn btn-sm" disabled={saving} onClick={() => exclude(true)}>
              {saving ? <Loader2 className="spin" size={15} /> : null} No contar mis visitas
            </button>
          )}
        </div>
      )}

      <div className="a-kpis">
        <StatCard dark icon={Users} label="Personas" value={v} foot={`Últimos ${days} días`} />
        <StatCard icon={Eye} label="Páginas vistas" value={data?.pageviews ?? 0} foot={v ? `${(Number(data?.pageviews ?? 0) / v).toFixed(1).replace(".", ",")} por persona` : "—"} />
        <StatCard icon={Instagram} label="Desde Instagram y anuncios" value={`${pct(social, v)} %`} foot={`${social} personas`} />
        <StatCard icon={Smartphone} label="Desde el móvil" value={`${pct(mobile, v)} %`} foot={`${mobile} personas`} />
      </div>

      <section className="a-card" style={{ marginTop: 18 }}>
        <div className="a-card-h">
          <h2 className="a-section-t">Personas por día</h2>
        </div>
        {!data ? (
          <p className="a-muted">Cargando…</p>
        ) : v === 0 ? (
          <EmptyState icon={Users} title="Aún no hay visitas contadas" sub="Se empiezan a contar desde hoy. En cuanto entre alguien a la web, aparece aquí." />
        ) : (
          <div className="a-vchart" style={{ gridTemplateColumns: `repeat(${chart.length}, minmax(0, 1fr))` }}>
            {chart.map((d, i) => (
              <div key={d.day} className={"a-vbar" + (i === chart.length - 1 ? " today" : "")} title={`${shortDay(d.day)}: ${d.visitors} personas, ${d.pageviews} páginas`}>
                <span className="a-vbar-v">{d.visitors || ""}</span>
                <div className="a-vbar-col" style={{ height: `${(d.visitors / maxDay) * 100}%` }} />
                <span className="a-vbar-d">{chart.length <= 14 || i % 5 === 0 || i === chart.length - 1 ? shortDay(d.day) : ""}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="a-two" style={{ marginTop: 18 }}>
        <section className="a-card">
          <div className="a-card-h">
            <h2 className="a-section-t">
              <Compass size={18} /> De dónde llegan
            </h2>
          </div>
          <Bars items={data?.sources ?? []} total={v} />
        </section>
        <section className="a-card">
          <div className="a-card-h">
            <h2 className="a-section-t">
              <MapPin size={18} /> Desde qué ciudad
            </h2>
          </div>
          <Bars items={data?.cities ?? []} total={v} />
          {(data?.countries.length ?? 0) > 1 && (
            <>
              <div className="a-card-h" style={{ marginTop: 18 }}>
                <h2 className="a-section-t">Países</h2>
              </div>
              <Bars items={data?.countries ?? []} total={v} label={country} />
            </>
          )}
        </section>
      </div>

      <div className="a-two" style={{ marginTop: 18 }}>
        <section className="a-card">
          <div className="a-card-h">
            <h2 className="a-section-t">
              <FileText size={18} /> Páginas más vistas
            </h2>
          </div>
          <Bars items={data?.pages ?? []} total={data?.pageviews ?? 0} label={page} />
        </section>
        <section className="a-card">
          <div className="a-card-h">
            <h2 className="a-section-t">
              <Smartphone size={18} /> Dispositivo
            </h2>
          </div>
          <Bars items={data?.devices ?? []} total={v} />
          <p className="a-small a-muted" style={{ marginTop: 16 }}>
            Se cuenta a cada persona una vez al día, sin cookies y sin guardar su IP. La ciudad es aproximada (la de su conexión).
          </p>
        </section>
      </div>
    </>
  );
}

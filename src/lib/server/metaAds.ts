import "server-only";

/** Lectura de la publicidad de Meta (gasto y resultados) por API, para enseñarla en el panel. */
// Solo una clave con permiso de lectura de anuncios. La de la API de conversiones solo sirve para enviar eventos.
const TOKEN = process.env.META_ADS_TOKEN;
const ACCOUNT = (process.env.META_AD_ACCOUNT_ID ?? "416498310561876").replace(/^act_/, "");
const API = "https://graph.facebook.com/v21.0";

export const adsReady = () => !!TOKEN && !!ACCOUNT;

type Row = Record<string, unknown>;
const num = (v: unknown) => Number(v ?? 0) || 0;
const action = (list: unknown, types: string[]) =>
  (Array.isArray(list) ? (list as { action_type: string; value: string }[]) : [])
    .filter((a) => types.includes(a.action_type))
    .reduce((s, a) => Math.max(s, num(a.value)), 0);

async function get(path: string, params: Record<string, string>): Promise<Row[]> {
  const q = new URLSearchParams({ ...params, access_token: TOKEN!, limit: "200" });
  const r = await fetch(`${API}/${path}?${q}`, { cache: "no-store" });
  const d = (await r.json()) as { data?: Row[]; error?: { message?: string } };
  if (!r.ok) throw new Error(d.error?.message ?? `Meta respondió ${r.status}`);
  return d.data ?? [];
}

export interface AdRow {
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
  /** Estado del anuncio en Meta (ACTIVE, IN_PROCESS…), cuando se conoce. */
  status?: string;
}
export interface DayRow {
  date: string;
  spend: number;
  clicks: number;
}
export interface CampaignRow {
  id: string;
  name: string;
  status: string;
  budget: number;
  daily: boolean;
  remaining: number;
  start?: string | null;
  stop: string | null;
}

const FIELDS = "ad_id,ad_name,campaign_name,adset_name,spend,impressions,reach,inline_link_clicks,actions,action_values";
const PURCHASE = ["purchase", "omni_purchase", "offsite_conversion.fb_pixel_purchase"];

export async function readMetaAds(since: string, until: string) {
  const time_range = JSON.stringify({ since, until });
  const [ads, days, status] = await Promise.all([
    get(`act_${ACCOUNT}/insights`, { level: "ad", fields: FIELDS, time_range }),
    get(`act_${ACCOUNT}/insights`, { level: "account", fields: "spend,inline_link_clicks", time_range, time_increment: "1" }),
    get(`act_${ACCOUNT}/campaigns`, { fields: "name,effective_status,lifetime_budget,daily_budget,budget_remaining,start_time,stop_time" }),
  ]);
  const rows: AdRow[] = ads
    .map((a) => ({
      id: String(a.ad_id),
      name: String(a.ad_name ?? ""),
      campaign: String(a.campaign_name ?? ""),
      adset: String(a.adset_name ?? ""),
      spend: num(a.spend),
      impressions: num(a.impressions),
      reach: num(a.reach),
      clicks: num(a.inline_link_clicks),
      purchases: action(a.actions, PURCHASE),
      purchaseValue: action(a.action_values, PURCHASE),
      profileVisits: action(a.actions, ["instagram_profile_visit", "profile_visit_view"]),
    }))
    .sort((a, b) => b.spend - a.spend);
  const daily: DayRow[] = days.map((d) => ({ date: String(d.date_start), spend: num(d.spend), clicks: num(d.inline_link_clicks) }));
  const campaigns: CampaignRow[] = status.map((c) => ({
    id: String(c.id),
    name: String(c.name ?? ""),
    status: String(c.effective_status ?? ""),
    budget: num(c.lifetime_budget ?? c.daily_budget) / 100,
    daily: !c.lifetime_budget && !!c.daily_budget,
    remaining: num(c.budget_remaining) / 100,
    start: (c.start_time as string) ?? null,
    stop: (c.stop_time as string) ?? null,
  }));
  return { rows, daily, campaigns };
}

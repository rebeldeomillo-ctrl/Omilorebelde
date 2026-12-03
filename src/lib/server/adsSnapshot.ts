import snapshot from "@/data/ads-snapshot.json";
import type { AdRow, DayRow, CampaignRow } from "./metaAds";

/**
 * Última foto de la cuenta de anuncios, guardada en el proyecto (src/data/ads-snapshot.json).
 * Se usa mientras la web no tenga conexión directa con Meta: el panel enseña estos datos y la hora a la que se tomaron.
 * `days` lleva una fila por anuncio y día, así el panel puede sumar el periodo que se elija.
 */
interface SnapAd {
  id: string;
  name: string;
  campaign: string;
  adset: string;
  status?: string;
  reach?: number;
}
interface SnapDay {
  date: string;
  adId: string;
  spend?: number;
  impressions?: number;
  clicks?: number;
  purchases?: number;
  purchaseValue?: number;
  profileVisits?: number;
}
export interface AdsSnapshot {
  updatedAt: string | null;
  campaigns: CampaignRow[];
  ads: SnapAd[];
  days: SnapDay[];
}

const num = (v: unknown) => Number(v ?? 0) || 0;

export function aggregateSnapshot(s: AdsSnapshot, since: string, until: string) {
  const inRange = s.days.filter((d) => d.date >= since && d.date <= until);
  const rows: AdRow[] = s.ads
    .map((a) => {
      const mine = inRange.filter((d) => d.adId === a.id);
      const sum = (k: Exclude<keyof SnapDay, "date" | "adId">) => mine.reduce((t, d) => t + num(d[k]), 0);
      return {
        id: a.id,
        name: a.name,
        campaign: a.campaign,
        adset: a.adset,
        status: a.status,
        spend: sum("spend"),
        impressions: sum("impressions"),
        reach: num(a.reach),
        clicks: sum("clicks"),
        purchases: sum("purchases"),
        purchaseValue: sum("purchaseValue"),
        profileVisits: sum("profileVisits"),
      };
    })
    .sort((a, b) => b.spend - a.spend);
  const byDate = new Map<string, DayRow>();
  for (const d of inRange) {
    const cur = byDate.get(d.date) ?? { date: d.date, spend: 0, clicks: 0 };
    cur.spend += num(d.spend);
    cur.clicks += num(d.clicks);
    byDate.set(d.date, cur);
  }
  const daily = [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
  return { rows, daily, campaigns: s.campaigns, snapshotAt: s.updatedAt };
}

/** Devuelve null si todavía no se ha guardado ninguna foto de la cuenta. */
export function readAdsSnapshot(since: string, until: string) {
  const s = snapshot as AdsSnapshot;
  return s.updatedAt ? aggregateSnapshot(s, since, until) : null;
}

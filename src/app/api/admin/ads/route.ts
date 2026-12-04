import { db } from "@/lib/server/firebaseAdmin";
import { errorResponse, requireAdmin } from "@/lib/server/adminGuard";
import { adsReady, readMetaAds } from "@/lib/server/metaAds";
import { readAdsSnapshot } from "@/lib/server/adsSnapshot";
import { metaReady } from "@/lib/server/metaCapi";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const day = (d: Date) => d.toISOString().slice(0, 10);

/** Publicidad: lo gastado en Meta (por API) cruzado con las ventas reales de la web que vinieron de un anuncio. */
export async function GET(req: Request) {
  try {
    await requireAdmin(req);
    const days = Math.min(90, Math.max(1, Number(new URL(req.url).searchParams.get("days")) || 30));
    const until = new Date();
    const since = new Date(until.getTime() - (days - 1) * 86400000);

    // ventas de la web que llegaron desde un anuncio (etiqueta del enlace o clic de Meta)
    const snap = await db().collection("orders").where("createdAt", ">=", new Date(day(since) + "T00:00:00Z")).get();
    const paid = snap.docs.map((d) => d.data()).filter((o) => o.paid && !o.removed);
    const fromAds = paid.filter((o) => o.origin?.source === "meta" || o.ads?.fbc);
    const byAd: Record<string, { orders: number; revenue: number }> = {};
    for (const o of fromAds) {
      const k = String(o.origin?.content || "sin etiqueta");
      byAd[k] = { orders: (byAd[k]?.orders ?? 0) + 1, revenue: (byAd[k]?.revenue ?? 0) + Number(o.total ?? 0) };
    }
    // de dónde viene cada pedido pagado: anuncios, Instagram (perfil o historias) o directo
    const bySource: Record<string, { orders: number; revenue: number }> = {};
    for (const o of paid) {
      const k = o.origin?.source === "meta" || o.ads?.fbc ? "meta" : String(o.origin?.source || "directo").toLowerCase().slice(0, 24);
      bySource[k] = { orders: (bySource[k]?.orders ?? 0) + 1, revenue: (bySource[k]?.revenue ?? 0) + Number(o.total ?? 0) };
    }
    const web = {
      bySource,
      orders: paid.length,
      revenue: paid.reduce((s, o) => s + Number(o.total ?? 0), 0),
      adOrders: fromAds.length,
      adRevenue: fromAds.reduce((s, o) => s + Number(o.total ?? 0), 0),
      byAd,
    };

    if (!adsReady()) {
      // sin conexión directa con Meta: se enseña la última foto guardada de la cuenta, con su hora
      const snapshot = readAdsSnapshot(day(since), day(until));
      if (snapshot) return Response.json({ connected: true, conversions: metaReady(), days, web, ...snapshot });
      return Response.json({ connected: false, conversions: metaReady(), days, web });
    }
    try {
      const meta = await readMetaAds(day(since), day(until));
      return Response.json({ connected: true, conversions: metaReady(), days, web, ...meta });
    } catch (e) {
      // si Meta falla, se enseña la última foto guardada en vez de un error
      const snapshot = readAdsSnapshot(day(since), day(until));
      if (snapshot) return Response.json({ connected: true, conversions: metaReady(), days, web, ...snapshot });
      return Response.json({ connected: false, conversions: metaReady(), days, web, error: e instanceof Error ? e.message : "Meta no responde." });
    }
  } catch (e) {
    return errorResponse(e);
  }
}

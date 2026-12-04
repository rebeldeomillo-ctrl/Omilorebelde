import { FieldValue } from "firebase-admin/firestore";
import { db } from "@/lib/server/firebaseAdmin";
import { errorResponse, requireAdmin } from "@/lib/server/adminGuard";
import { excludedIps, forgetExcludedCache, ipKey } from "@/lib/server/visits";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Counts = Record<string, number>;
const add = (into: Counts, from?: Counts) => {
  for (const [k, v] of Object.entries(from ?? {})) into[k] = (into[k] ?? 0) + Number(v || 0);
};
const top = (c: Counts, n = 8) =>
  Object.entries(c)
    .filter(([, v]) => v > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([name, value]) => ({ name, value }));
const ipOf = (req: Request) => (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim();
const fmt = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(d);

/** Visitas de la web (sin cookies): personas, páginas vistas y de dónde llegan. Solo administradores. */
export async function GET(req: Request) {
  try {
    await requireAdmin(req);
    const days = Math.min(90, Math.max(1, Number(new URL(req.url).searchParams.get("days")) || 30));
    const list: string[] = [];
    for (let i = days - 1; i >= 0; i--) list.push(fmt(new Date(Date.now() - i * 86400000)));
    const snaps = await db().getAll(...list.map((d) => db().collection("visits").doc(d)));
    const sources: Counts = {};
    const countries: Counts = {};
    const cities: Counts = {};
    const pages: Counts = {};
    const devices: Counts = {};
    let visitors = 0;
    let pageviews = 0;
    const daily = snaps.map((s, i) => {
      const d = s.data() ?? {};
      visitors += Number(d.visitors ?? 0);
      pageviews += Number(d.pageviews ?? 0);
      add(sources, d.sources);
      add(countries, d.countries);
      add(cities, d.cities);
      add(pages, d.pages);
      add(devices, d.devices);
      return { day: list[i], visitors: Number(d.visitors ?? 0), pageviews: Number(d.pageviews ?? 0) };
    });
    const ip = ipOf(req);
    return Response.json({
      days,
      visitors,
      pageviews,
      daily,
      sources: top(sources, 10),
      countries: top(countries, 8),
      cities: top(cities, 10),
      pages: top(pages, 10),
      devices: top(devices, 3),
      excluded: ip ? (await excludedIps()).has(ipKey(ip)) : false,
    });
  } catch (e) {
    return errorResponse(e);
  }
}

/** { exclude: true | false }: deja de contar (o vuelve a contar) las visitas desde la conexión actual. */
export async function POST(req: Request) {
  try {
    await requireAdmin(req);
    const { exclude } = (await req.json().catch(() => ({}))) as { exclude?: boolean };
    const ip = ipOf(req);
    if (!ip) return Response.json({ ok: false });
    await db()
      .collection("meta")
      .doc("visitsConfig")
      .set({ excludedIps: exclude === false ? FieldValue.arrayRemove(ipKey(ip)) : FieldValue.arrayUnion(ipKey(ip)) }, { merge: true });
    forgetExcludedCache();
    return Response.json({ ok: true, excluded: exclude !== false });
  } catch (e) {
    return errorResponse(e);
  }
}

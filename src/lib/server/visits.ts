import "server-only";
import { createHash } from "crypto";
import { FieldValue } from "firebase-admin/firestore";
import { db } from "@/lib/server/firebaseAdmin";

/**
 * Estadísticas propias de visitas, sin cookies: cada persona se cuenta una vez al día con una huella
 * irreversible (día + IP + navegador), nunca se guarda la IP. Las conexiones excluidas (el equipo) no cuentan.
 */
const SALT = process.env.VISITS_SALT ?? "omr-visitas";
const hash = (v: string) => createHash("sha256").update(v).digest("hex").slice(0, 32);
export const ipKey = (ip: string) => hash(`ip|${SALT}|${ip}`);

const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|headless|lighthouse|vercel|monitor|curl|python|node-fetch|axios/i;

let excluded: { at: number; set: Set<string> } | null = null;
export async function excludedIps(): Promise<Set<string>> {
  if (excluded && Date.now() - excluded.at < 60_000) return excluded.set;
  const d = (await db().collection("meta").doc("visitsConfig").get()).data();
  excluded = { at: Date.now(), set: new Set<string>((d?.excludedIps as string[]) ?? []) };
  return excluded.set;
}
export function forgetExcludedCache() {
  excluded = null;
}

/** De dónde llega la visita, en palabras de Marta. */
export function sourceOf(url: string | null, ref: string | null): string {
  let q = new URLSearchParams();
  try {
    if (url) q = new URL(url).searchParams;
  } catch {}
  const utm = (q.get("utm_source") ?? "").toLowerCase();
  if (utm === "meta" || utm.includes("ads")) return "Anuncios";
  if (utm === "instagram" || utm === "ig") return "Instagram";
  if (utm === "facebook" || utm === "fb") return "Facebook";
  if (utm === "google") return "Google";
  if (utm) return utm.slice(0, 24);
  let host = "";
  try {
    if (ref) host = new URL(ref).hostname.replace(/^www\./, "");
  } catch {}
  if (host.includes("omillorebelde")) host = "";
  if (host.includes("instagram")) return "Instagram";
  if (host.includes("facebook") || host === "fb.com" || host.startsWith("l.facebook") || host.startsWith("lm.facebook")) return "Facebook";
  if (q.get("fbclid")) return "Facebook / Instagram";
  if (host.includes("google")) return "Google";
  if (host.includes("bing") || host.includes("duckduckgo") || host.includes("yahoo") || host.includes("ecosia")) return "Otros buscadores";
  if (host.includes("whatsapp") || host === "wa.me") return "WhatsApp";
  if (host.includes("tiktok")) return "TikTok";
  if (host) return host.slice(0, 40);
  return "Directo";
}

const safe = (v: string) => v.replace(/[.~*/[\]`]/g, " ").trim().slice(0, 60) || "—";
const madridDay = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(new Date());

/** Cuenta una página vista. Devuelve false si la visita no cuenta (bot o conexión excluida). */
export async function recordVisit(req: Request, url: string | null, ref: string | null): Promise<boolean> {
  try {
    const h = req.headers;
    const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim();
    const ua = h.get("user-agent") ?? "";
    if (!ip || !ua || BOT.test(ua)) return false;
    if ((await excludedIps()).has(ipKey(ip))) return false;

    let path = "/";
    try {
      if (url) path = new URL(url).pathname;
    } catch {}
    if (path.startsWith("/admin") || path.startsWith("/api")) return false;

    const day = madridDay();
    const dayRef = db().collection("visits").doc(day);
    const who = hash(`${day}|${SALT}|${ip}|${ua}`);
    const pageKey = safe(path === "/" ? "inicio" : path.slice(1));

    let isNew = true;
    try {
      await dayRef.collection("v").doc(who).create({ at: FieldValue.serverTimestamp() });
    } catch {
      isNew = false; // ya vino hoy
    }

    const inc = FieldValue.increment(1);
    const upd: Record<string, unknown> = { day, pageviews: inc, pages: { [pageKey]: inc } };
    if (isNew) {
      const dec = (v: string | null) => {
        try {
          return v ? decodeURIComponent(v) : "";
        } catch {
          return v ?? "";
        }
      };
      const country = h.get("x-vercel-ip-country") ?? "";
      const city = dec(h.get("x-vercel-ip-city"));
      upd.visitors = inc;
      upd.sources = { [safe(sourceOf(url, ref))]: inc };
      upd.countries = { [safe(country || "Desconocido")]: inc };
      upd.cities = { [safe(city || "Desconocida")]: inc };
      upd.devices = { [/ipad|tablet/i.test(ua) ? "Tablet" : /mobi|iphone|android/i.test(ua) ? "Móvil" : "Ordenador"]: inc };
    }
    await dayRef.set(upd, { merge: true });
    return true;
  } catch (e) {
    console.error("visits", e);
    return true;
  }
}

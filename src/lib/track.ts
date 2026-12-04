/**
 * Medición de anuncios de Meta. Solo si el visitante acepta:
 * - píxel de Meta en el navegador (visitas, producto visto, carrito, pago y compra);
 * - y, cuando la web tenga la clave del servidor, el mismo aviso desde nuestro servidor (API de conversiones).
 * Los dos llevan el mismo identificador de evento, así Meta no cuenta nada dos veces.
 */
export const ADS_KEY = "omr-cookies-v1";
/** Número del píxel de Meta de O Millo Rebelde (es público: va en el código de cualquier web). */
export const PIXEL_ID = process.env.NEXT_PUBLIC_META_DATASET_ID || "1508034727838069";
const ON = !!PIXEL_ID;

type Fbq = ((...a: unknown[]) => void) & { callMethod?: (...a: unknown[]) => void; queue?: unknown[]; loaded?: boolean; version?: string; push?: unknown };
declare global {
  interface Window {
    fbq?: Fbq;
    _fbq?: Fbq;
  }
}

/** Carga el píxel de Meta (el código oficial), una sola vez y solo con permiso. */
export function loadPixel() {
  if (typeof window === "undefined" || window.fbq || !adsConsent()) return;
  const n: Fbq = Object.assign(
    (...a: unknown[]) => {
      if (n.callMethod) n.callMethod(...a);
      else n.queue!.push(a);
    },
    { queue: [] as unknown[], loaded: true, version: "2.0" },
  );
  n.push = n;
  window.fbq = n;
  window._fbq = n;
  const t = document.createElement("script");
  t.async = true;
  t.src = "https://connect.facebook.net/en_US/fbevents.js";
  document.head.appendChild(t);
  n("init", PIXEL_ID);
}

function pixel(event: string, params: Record<string, unknown> | undefined, eventID: string) {
  try {
    loadPixel();
    window.fbq?.("track", event, params ?? {}, { eventID });
  } catch {}
}

export function adsConsent(): boolean {
  try {
    return ON && localStorage.getItem(ADS_KEY) === "si";
  } catch {
    return false;
  }
}

/** Identificadores propios para que Meta sepa de qué anuncio vino la visita. Solo existen si se aceptó. */
export function adsIds(): { fbc?: string; fbp?: string } {
  if (!adsConsent()) return {};
  try {
    let fbp = localStorage.getItem("omr-fbp");
    if (!fbp) {
      fbp = `fb.1.${Date.now()}.${Math.floor(Math.random() * 1e10)}`;
      localStorage.setItem("omr-fbp", fbp);
    }
    return { fbc: localStorage.getItem("omr-fbc") ?? undefined, fbp };
  } catch {
    return {};
  }
}

/** Guarda de qué anuncio viene la visita (el código que Meta añade al enlace). Solo se usa si luego acepta. */
export function rememberAdClick() {
  try {
    const id = new URLSearchParams(location.search).get("fbclid");
    if (id) sessionStorage.setItem("omr-fbclid", id);
    const pending = sessionStorage.getItem("omr-fbclid");
    if (pending && adsConsent()) localStorage.setItem("omr-fbc", `fb.1.${Date.now()}.${pending}`);
  } catch {}
}

export function track(event: "PageView" | "AddToCart" | "InitiateCheckout" | "ViewContent", params?: Record<string, unknown>) {
  if (!adsConsent()) return;
  const id = `${event}-${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
  const data = params && "value" in params ? { currency: "EUR", ...params } : params;
  pixel(event, data, id);
  try {
    fetch("/api/track", {
      method: "POST",
      keepalive: true,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: event, id, url: location.href, data: params ?? {}, ...adsIds() }),
    }).catch(() => {});
  } catch {}
}

/** Compra pagada. Mismo identificador que usa el servidor (compra-<número>) para que Meta no la cuente dos veces. */
export function trackPurchase(number: string, value: number, contentIds: string[] = []) {
  if (!adsConsent()) return;
  try {
    const key = `omr-purchase-${number}`;
    if (sessionStorage.getItem(key)) return; // recargar la página no cuenta otra venta
    sessionStorage.setItem(key, "1");
  } catch {}
  pixel("Purchase", { value, currency: "EUR", content_ids: contentIds, content_type: "product", num_items: contentIds.length || 1 }, `compra-${number}`);
}

/** De qué anuncio viene la visita, sin datos personales: solo las etiquetas del enlace (utm). Dura lo que dura la pestaña. */
export function rememberOrigin() {
  try {
    const q = new URLSearchParams(location.search);
    const source = q.get("utm_source");
    if (source)
      sessionStorage.setItem(
        "omr-origin",
        JSON.stringify({ source: source.slice(0, 40), campaign: (q.get("utm_campaign") ?? "").slice(0, 80), content: (q.get("utm_content") ?? "").slice(0, 80) }),
      );
  } catch {}
}
export function origin(): { source: string; campaign: string; content: string } | undefined {
  try {
    const v = sessionStorage.getItem("omr-origin");
    return v ? JSON.parse(v) : undefined;
  } catch {
    return undefined;
  }
}

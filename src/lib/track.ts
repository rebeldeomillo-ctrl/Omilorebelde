/**
 * Medición de anuncios de Meta SIN cookies, SIN píxel y SIN aviso:
 * el navegador no guarda nada de Meta. Solo avisa a nuestro servidor y este se lo pasa a Meta (API de conversiones).
 * El código del anuncio por el que llegó la visita (fbclid) se recuerda en memoria mientras la pestaña está abierta,
 * nunca en el dispositivo.
 */
let adClick: string | undefined;

/** Recoge el código que Meta añade al enlace del anuncio. Solo en memoria. */
export function rememberAdClick() {
  try {
    const id = new URLSearchParams(location.search).get("fbclid");
    if (id) adClick = `fb.1.${Date.now()}.${id}`;
  } catch {}
}

/** De qué anuncio viene la visita, para que Meta sepa qué anuncio funcionó. */
export function adsIds(): { fbc?: string } {
  return adClick ? { fbc: adClick } : {};
}

/** El equipo (quien ha entrado al panel en este navegador) no cuenta como visita ni se manda a Meta. */
export const TEAM_KEY = "omr-equipo";
const isTeam = () => {
  try {
    return localStorage.getItem(TEAM_KEY) === "1";
  } catch {
    return false;
  }
};
let firstRef: string | undefined = typeof document !== "undefined" ? document.referrer : undefined;

export function track(event: "PageView" | "AddToCart" | "InitiateCheckout" | "AddPaymentInfo" | "ViewContent" | "Contact", params?: Record<string, unknown>) {
  if (isTeam()) return;
  const ref = event === "PageView" ? firstRef : undefined;
  if (event === "PageView") firstRef = ""; // la procedencia solo cuenta en la primera página
  try {
    fetch("/api/track", {
      method: "POST",
      keepalive: true,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: event, id: `${event}-${Date.now()}-${Math.floor(Math.random() * 1e6)}`, url: location.href, ref, data: params ?? {}, ...adsIds() }),
    }).catch(() => {});
  } catch {}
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

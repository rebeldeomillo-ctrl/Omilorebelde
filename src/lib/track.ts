/** Medición de anuncios de Meta SIN píxel: el navegador avisa a nuestro servidor y este se lo pasa a Meta (API de conversiones). */
export const ADS_KEY = "omr-cookies-v1";
const ON = !!process.env.NEXT_PUBLIC_META_DATASET_ID;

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
  try {
    fetch("/api/track", {
      method: "POST",
      keepalive: true,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: event, id: `${event}-${Date.now()}-${Math.floor(Math.random() * 1e6)}`, url: location.href, data: params ?? {}, ...adsIds() }),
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

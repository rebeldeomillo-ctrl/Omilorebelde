/** Envía un evento al píxel de Meta si está cargado (solo tras aceptar cookies). */
export function track(event: "AddToCart" | "InitiateCheckout" | "Purchase" | "ViewContent", params?: Record<string, unknown>) {
  try {
    const w = window as unknown as { fbq?: (...a: unknown[]) => void };
    w.fbq?.("track", event, params ?? {});
  } catch {}
}

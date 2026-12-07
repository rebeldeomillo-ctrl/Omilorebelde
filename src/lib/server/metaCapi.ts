import "server-only";
import { createHash } from "crypto";

const DATASET = process.env.META_DATASET_ID || process.env.NEXT_PUBLIC_META_DATASET_ID || "1508034727838069";
const TOKEN = process.env.META_CAPI_TOKEN;
const SITE = "https://omillorebelde.com";

export const metaReady = () => !!DATASET && !!TOKEN;
const sha = (v?: string | null) => (v ? createHash("sha256").update(v.trim().toLowerCase()).digest("hex") : undefined);
/** Teléfono en formato internacional sin signos (España por defecto), como pide Meta. */
const phone = (v?: string | null) => {
  if (!v) return undefined;
  const d = v.replace(/\D/g, "");
  return d.length === 9 ? "34" + d : d;
};

export interface MetaEvent {
  name: "PageView" | "ViewContent" | "AddToCart" | "InitiateCheckout" | "AddPaymentInfo" | "Contact" | "Purchase";
  id?: string; // para que Meta no cuente dos veces el mismo evento
  url?: string;
  ip?: string | null;
  ua?: string | null;
  fbc?: string | null;
  fbp?: string | null;
  email?: string | null;
  phone?: string | null;
  city?: string | null;
  data?: Record<string, unknown>;
}

/** Envía un evento a Meta de servidor a servidor (API de conversiones). Nunca rompe nada si falla. */
export async function sendMetaEvent(e: MetaEvent): Promise<void> {
  if (!metaReady()) return;
  try {
    const user_data: Record<string, unknown> = {
      client_ip_address: e.ip || undefined,
      client_user_agent: e.ua || undefined,
      fbc: e.fbc || undefined,
      fbp: e.fbp || undefined,
      em: e.email ? [sha(e.email)] : undefined,
      ph: e.phone ? [sha(phone(e.phone))] : undefined,
      ct: e.city ? [sha(e.city.replace(/\s/g, ""))] : undefined,
      country: [sha("es")],
    };
    const body = {
      data: [
        {
          event_name: e.name,
          event_time: Math.floor(Date.now() / 1000),
          event_id: e.id,
          action_source: "website",
          event_source_url: e.url ?? SITE,
          user_data,
          custom_data: e.data,
        },
      ],
    };
    const r = await fetch(`https://graph.facebook.com/v21.0/${DATASET}/events?access_token=${encodeURIComponent(TOKEN!)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(4000),
    });
    if (!r.ok) console.error("meta", r.status, (await r.text()).slice(0, 200));
  } catch (err) {
    console.error("meta", err instanceof Error ? err.message : err);
  }
}

export function clientInfo(req: Request) {
  const h = req.headers;
  return { ip: (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || null, ua: h.get("user-agent") };
}

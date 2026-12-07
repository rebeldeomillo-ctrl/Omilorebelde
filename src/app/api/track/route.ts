import { clientInfo, metaReady, sendMetaEvent } from "@/lib/server/metaCapi";
import { recordVisit } from "@/lib/server/visits";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED = ["PageView", "ViewContent", "AddToCart", "InitiateCheckout", "AddPaymentInfo", "Contact"] as const;

/** El navegador avisa aquí y el servidor se lo pasa a Meta. Sin píxel ni cookies. */
export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  const name = ALLOWED.find((x) => x === b?.name);
  if (!name) return new Response(null, { status: 204 });
  const str = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : null);
  // estadísticas propias de visitas; las del equipo (conexión excluida) no cuentan ni se mandan a Meta
  if (name === "PageView" && !(await recordVisit(req, str(b.url, 500), str(b.ref, 300)))) return new Response(null, { status: 204 });
  if (!metaReady()) return new Response(null, { status: 204 });
  const d = b.data && typeof b.data === "object" ? b.data : {};
  await sendMetaEvent({
    name,
    id: str(b.id, 80) ?? undefined,
    url: str(b.url, 300) ?? undefined,
    fbc: str(b.fbc, 300),
    fbp: str(b.fbp, 80),
    ...clientInfo(req),
    data: {
      value: typeof d.value === "number" ? d.value : undefined,
      currency: d.value != null ? "EUR" : undefined,
      content_ids: Array.isArray(d.content_ids) ? d.content_ids.slice(0, 20).map(String) : undefined,
      content_name: str(d.content_name, 120) ?? undefined,
      content_type: d.content_ids ? "product" : undefined,
      num_items: typeof d.num_items === "number" ? d.num_items : undefined,
    },
  });
  return new Response(null, { status: 204 });
}

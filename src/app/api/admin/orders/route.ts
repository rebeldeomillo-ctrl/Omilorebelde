import { db } from "@/lib/server/firebaseAdmin";
import { errorResponse, HttpError, requireAdmin } from "@/lib/server/adminGuard";
import { stripe, stripeReady } from "@/lib/server/stripe";
import { markOrderPaid } from "@/lib/server/orders";

/** Red de seguridad: si alguien pagó y cerró la pestaña antes de volver a la web, aquí se detecta y se marca como pagado. */
async function reconcilePending() {
  if (!stripeReady()) return;
  try {
    const snap = await db().collection("orders").where("paymentStatus", "==", "pendiente").limit(15).get();
    await Promise.all(
      snap.docs.map(async (d) => {
        const id = d.data().stripeSessionId as string | undefined;
        if (!id) return;
        const s = await stripe().checkout.sessions.retrieve(id);
        if (s.payment_status === "paid")
          await markOrderPaid(d.id, {
            sessionId: s.id,
            paymentIntent: typeof s.payment_intent === "string" ? s.payment_intent : s.payment_intent?.id,
            amountTotal: s.amount_total,
            email: s.customer_details?.email,
          });
        else if (s.status === "expired") await d.ref.update({ status: "cancelado", paymentStatus: "caducado" });
      }),
    );
  } catch (e) {
    console.error("reconcile", e);
  }
}

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const STATUSES = ["pendiente_pago", "nuevo", "confirmado", "obrador", "listo", "entregado", "cancelado"] as const;

function ts(v: unknown): string | null {
  const t = v as { toDate?: () => Date } | null;
  return t?.toDate ? t.toDate().toISOString() : null;
}

/** Lista de pedidos online (los 300 más recientes) + estadísticas. Solo administradores. */
export async function GET(req: Request) {
  try {
    await requireAdmin(req);
    await reconcilePending();
    const [ordersSnap, statsSnap, metaSnap] = await Promise.all([
      db().collection("orders").orderBy("createdAt", "desc").limit(300).get(),
      db().collection("productStats").get(),
      db().collection("meta").doc("stats").get(),
    ]);
    const orders = ordersSnap.docs.map((d) => {
      const o = d.data();
      return { id: d.id, ...o, createdAt: ts(o.createdAt), paidAt: ts(o.paidAt) };
    });
    const products = statsSnap.docs
      .map((d) => ({ productId: d.id, name: d.data().name, unitsSold: d.data().unitsSold ?? 0, revenue: d.data().revenue ?? 0 }))
      .sort((a, b) => b.unitsSold - a.unitsSold);
    const meta = metaSnap.data() ?? {};
    return Response.json({ orders, products, totals: { paidOrders: meta.paidOrders ?? 0, revenue: meta.revenue ?? 0 } });
  } catch (e) {
    return errorResponse(e);
  }
}

/** Cambia el estado de un pedido: { id, status }. */
export async function PATCH(req: Request) {
  try {
    await requireAdmin(req);
    const { id, status } = (await req.json()) as { id?: string; status?: string };
    if (!id || !STATUSES.includes(status as (typeof STATUSES)[number])) throw new HttpError(400, "Datos no válidos.");
    const ref = db().collection("orders").doc(id);
    if (!(await ref.get()).exists) throw new HttpError(404, "Pedido no encontrado.");
    await ref.update({ status });
    return Response.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}

import { stripe, stripeReady } from "@/lib/server/stripe";
import { markOrderPaid } from "@/lib/server/orders";
import { db, firebaseReady } from "@/lib/server/firebaseAdmin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

/** La página de "pago correcto" pregunta aquí. Verifica con Stripe (no se fía del navegador). */
export async function GET(req: Request) {
  if (!stripeReady() || !firebaseReady()) return Response.json({ error: "Pagos no configurados." }, { status: 503 });
  const id = new URL(req.url).searchParams.get("session_id") ?? "";
  if (!id.startsWith("cs_")) return Response.json({ error: "Referencia no válida." }, { status: 400 });
  try {
    const s = await stripe().checkout.sessions.retrieve(id);
    const orderId = s.metadata?.orderId ?? s.client_reference_id;
    if (!orderId) return Response.json({ error: "Pedido no encontrado." }, { status: 404 });
    if (s.payment_status === "paid")
      await markOrderPaid(orderId, {
        sessionId: s.id,
        paymentIntent: typeof s.payment_intent === "string" ? s.payment_intent : s.payment_intent?.id,
        amountTotal: s.amount_total,
        email: s.customer_details?.email,
      });
    const o = (await db().collection("orders").doc(orderId).get()).data();
    return Response.json({
      paid: s.payment_status === "paid",
      number: o?.number,
      name: o?.customer?.name,
      pickupDate: o?.pickupDate,
      pickupTime: o?.pickupTime,
      method: o?.method ?? "tienda",
      address: o?.address ?? null,
      total: o?.total,
      lines: (o?.lines ?? []).map((l: { name: string; qty: number; sizeLabel: string }) => ({ name: l.name, qty: l.qty, sizeLabel: l.sizeLabel })),
    });
  } catch (e) {
    console.error("confirm", e);
    return Response.json({ error: "No se pudo comprobar el pago." }, { status: 500 });
  }
}

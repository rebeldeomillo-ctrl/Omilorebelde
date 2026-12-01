import type Stripe from "stripe";
import { stripe } from "@/lib/server/stripe";
import { markOrderPaid } from "@/lib/server/orders";
import { db } from "@/lib/server/firebaseAdmin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

/** Stripe avisa aquí cuando un pago se completa o caduca. */
export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) return new Response("webhook sin configurar", { status: 503 });
  const sig = req.headers.get("stripe-signature") ?? "";
  const raw = await req.text();

  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(raw, sig, secret);
  } catch {
    return new Response("firma no válida", { status: 400 });
  }

  try {
    if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
      const s = event.data.object as Stripe.Checkout.Session;
      const orderId = s.metadata?.orderId ?? s.client_reference_id;
      if (orderId && s.payment_status === "paid")
        await markOrderPaid(orderId, {
          sessionId: s.id,
          paymentIntent: typeof s.payment_intent === "string" ? s.payment_intent : s.payment_intent?.id,
          amountTotal: s.amount_total,
          email: s.customer_details?.email,
        });
    } else if (event.type === "checkout.session.expired") {
      const s = event.data.object as Stripe.Checkout.Session;
      const orderId = s.metadata?.orderId ?? s.client_reference_id;
      if (orderId) {
        const ref = db().collection("orders").doc(orderId);
        const snap = await ref.get();
        if (snap.exists && !snap.data()!.paid) await ref.update({ status: "cancelado", paymentStatus: "caducado" });
      }
    }
  } catch (e) {
    console.error("webhook", e);
    return new Response("error", { status: 500 });
  }
  return Response.json({ received: true });
}

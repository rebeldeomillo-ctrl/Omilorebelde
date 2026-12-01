import { db, firebaseReady } from "@/lib/server/firebaseAdmin";
import { stripe, stripeReady } from "@/lib/server/stripe";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

/** Comprobación rápida de qué está conectado (sin exponer secretos). */
export async function GET(req: Request) {
  // ?deep=1 prueba de verdad la conexión con Firebase y Stripe (sin mostrar claves)
  const deep: Record<string, string> = {};
  if (new URL(req.url).searchParams.get("deep")) {
    const t0 = Date.now();
    try {
      await db().collection("meta").doc("stats").get();
      deep.firestore = `ok ${Date.now() - t0} ms`;
    } catch (e) {
      deep.firestore = "ERROR " + (e instanceof Error ? e.message.slice(0, 160) : "");
    }
    const t1 = Date.now();
    try {
      const b = await stripe().balance.retrieve();
      deep.stripe = `ok ${Date.now() - t1} ms · ${b.livemode ? "real" : "pruebas"}`;
    } catch (e) {
      deep.stripe = "ERROR " + (e instanceof Error ? e.message.slice(0, 160) : "");
    }
  }
  return Response.json({
    deep,
    stripe: stripeReady(),
    stripeMode: process.env.STRIPE_SECRET_KEY?.startsWith("sk_live") ? "live" : process.env.STRIPE_SECRET_KEY ? "test" : null,
    stripeWebhook: !!process.env.STRIPE_WEBHOOK_SECRET,
    firebaseAdmin: firebaseReady(),
    firebaseClient: true,
    admins: (process.env.ADMIN_EMAILS ?? "").split(",").filter(Boolean).length,
  });
}

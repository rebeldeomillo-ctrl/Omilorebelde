import { firebaseReady } from "@/lib/server/firebaseAdmin";
import { stripeReady } from "@/lib/server/stripe";

export const dynamic = "force-dynamic";

/** Comprobación rápida de qué está conectado (sin exponer secretos). */
export async function GET() {
  return Response.json({
    stripe: stripeReady(),
    stripeMode: process.env.STRIPE_SECRET_KEY?.startsWith("sk_live") ? "live" : process.env.STRIPE_SECRET_KEY ? "test" : null,
    stripeWebhook: !!process.env.STRIPE_WEBHOOK_SECRET,
    firebaseAdmin: firebaseReady(),
    firebaseClient: !!process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    admins: (process.env.ADMIN_EMAILS ?? "").split(",").filter(Boolean).length,
  });
}

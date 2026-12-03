import { FieldValue } from "firebase-admin/firestore";
import { db, firebaseReady } from "@/lib/server/firebaseAdmin";
import { siteUrl, stripe, stripeReady } from "@/lib/server/stripe";
import { ensureStripeProduct } from "@/lib/server/stripeCatalog";
import { readCatalog, SEED } from "@/lib/server/catalogStore";
import { DELIVERY_FEE } from "@/lib/shop";
import { clientInfo } from "@/lib/server/metaCapi";
import { minPickupDate, nextOrderNumber, OrderError, priceLines, validateCustomer, type ClientLine } from "@/lib/server/orders";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

interface Body {
  lines: ClientLine[];
  customer: { name: string; phone: string; email?: string };
  pickupDate: string;
  pickupTime?: string;
  method?: string;
  address?: string;
  message?: string;
  notes?: string;
  ads?: { ok?: boolean; fbc?: string; fbp?: string };
  origin?: { source?: string; campaign?: string; content?: string };
}

/** Crea el pedido en Firebase (pendiente de pago) y abre el pago en Stripe. */
export async function POST(req: Request) {
  if (!stripeReady() || !firebaseReady())
    return Response.json({ error: "Los pagos online se están activando. Inténtalo en unos minutos o llámanos." }, { status: 503 });

  let body: Body;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Petición no válida." }, { status: 400 });
  }

  try {
    const lines = await priceLines(body.lines);
    const catalog = (await readCatalog()) ?? SEED;
    const customer = validateCustomer(body.customer ?? {});
    const pickupDate = String(body.pickupDate ?? "");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(pickupDate) || pickupDate < minPickupDate())
      throw new OrderError("La fecha de recogida necesita 48 h de antelación.");
    const method = body.method === "domicilio" ? "domicilio" : "tienda";
    const address = method === "domicilio" ? String(body.address ?? "").trim().slice(0, 160) : null;
    if (method === "domicilio" && (!address || address.length < 8)) throw new OrderError("Falta la dirección de entrega.");
    const shipping = method === "domicilio" ? DELIVERY_FEE : 0;
    const total = Math.round((lines.reduce((a, l) => a + l.unitPrice * l.qty, 0) + shipping) * 100) / 100;

    const number = await nextOrderNumber();
    const ref = db().collection("orders").doc();
    await ref.set({
      number,
      createdAt: FieldValue.serverTimestamp(),
      customer,
      pickupDate,
      pickupTime: body.pickupTime === "tarde" ? "tarde" : "mañana",
      method,
      address,
      message: body.message ? String(body.message).slice(0, 120) : null,
      notes: body.notes ? String(body.notes).slice(0, 500) : null,
      lines,
      shipping,
      total,
      currency: "eur",
      paid: false,
      paymentStatus: "pendiente",
      status: "pendiente_pago",
      source: "web",
      // de qué anuncio vino (solo las etiquetas del enlace, sin datos personales): para ver las ventas por anuncio en el panel
      origin: body.origin?.source
        ? { source: String(body.origin.source).slice(0, 40), campaign: String(body.origin.campaign ?? "").slice(0, 80), content: String(body.origin.content ?? "").slice(0, 80) }
        : null,
      // solo si el cliente aceptó la medición de anuncios: lo justo para avisar a Meta de la compra
      ads: body.ads?.ok ? { fbc: String(body.ads.fbc ?? "").slice(0, 300) || null, fbp: String(body.ads.fbp ?? "").slice(0, 80) || null, ...clientInfo(req) } : null,
    });

    const base = siteUrl(req);
    const session = await stripe().checkout.sessions.create({
      mode: "payment",
      locale: "es",
      currency: "eur",
      customer_email: customer.email,
      client_reference_id: ref.id,
      metadata: { orderId: ref.id, orderNumber: number },
      payment_intent_data: { metadata: { orderId: ref.id, orderNumber: number }, description: `Pedido ${number} · O Millo Rebelde` },
      line_items: [
        ...(await Promise.all(
        lines.map(async (l) => {
          // el cobro queda asociado al producto del catálogo de Stripe; si no se puede, se cobra igual
          const prod = catalog.find((x) => x.id === l.productId);
          const stripeProduct = prod ? await ensureStripeProduct(prod, l.sizeId).catch(() => null) : null;
          return {
            quantity: l.qty,
            price_data: {
              currency: "eur",
              unit_amount: Math.round(l.unitPrice * 100),
              ...(stripeProduct ? { product: stripeProduct } : { product_data: { name: l.name, description: l.sizeLabel } }),
            },
          };
        }),
        )),
        ...(shipping
          ? [{ quantity: 1, price_data: { currency: "eur", unit_amount: Math.round(shipping * 100), product: "omr_envio_domicilio" } }]
          : []),
      ],
      success_url: `${base}/pedido/ok?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${base}/encargar?desde=pedido&cancelado=1`,
      expires_at: Math.floor(Date.now() / 1000) + 60 * 60,
    });

    await ref.update({ stripeSessionId: session.id });
    return Response.json({ url: session.url, number });
  } catch (e) {
    if (e instanceof OrderError) return Response.json({ error: e.message }, { status: 400 });
    console.error("checkout", e instanceof Error ? e.message : e);
    return Response.json({ error: "No se pudo iniciar el pago. Inténtalo de nuevo." }, { status: 500 });
  }
}

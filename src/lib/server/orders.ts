import "server-only";
import { FieldValue } from "firebase-admin/firestore";
import { BUSINESS } from "@/data/business";
import { db } from "./firebaseAdmin";
import { sendOrderEmails } from "./email";
import { sendMetaEvent } from "./metaCapi";
import { readCatalog, SEED } from "./catalogStore";

/** Línea que manda el navegador: solo identificadores y cantidad. El precio lo pone el servidor. */
export interface ClientLine {
  productId: string;
  sizeId?: string;
  qty: number;
  note?: string;
}

export interface PricedLine {
  productId: string;
  name: string;
  sizeId: string;
  sizeLabel: string;
  qty: number;
  unitPrice: number; // euros
  vat: number;
  note?: string;
}

export class OrderError extends Error {}

/** Valida y pone precio a cada línea con el catálogo del servidor (nunca con lo que llega del navegador). */
export async function priceLines(lines: ClientLine[]): Promise<PricedLine[]> {
  const PRODUCTS = (await readCatalog()) ?? SEED;
  if (!Array.isArray(lines) || lines.length === 0) throw new OrderError("El pedido está vacío.");
  if (lines.length > 40) throw new OrderError("Demasiadas líneas en el pedido.");
  return lines.map((l) => {
    const p = PRODUCTS.find((x) => x.id === l.productId && x.visible && x.orderable && !x.isExample);
    if (!p) throw new OrderError("Hay un producto que ya no está disponible.");
    const s = p.sizes.find((x) => x.id === l.sizeId) ?? (p.sizes.length === 1 ? p.sizes[0] : undefined);
    if (!s) throw new OrderError(`Elige un tamaño para ${p.name}.`);
    if (s.price == null) throw new OrderError(`${p.name} tiene precio a consultar: escríbenos para encargarla.`);
    const qty = Math.floor(Number(l.qty));
    if (!(qty >= 1 && qty <= 20)) throw new OrderError("Cantidad no válida.");
    return {
      productId: p.id,
      name: p.name,
      sizeId: s.id,
      sizeLabel: s.label,
      qty,
      unitPrice: s.price,
      vat: p.vat,
      note: l.note ? String(l.note).slice(0, 120) : undefined,
    };
  });
}

export function minPickupDate(now = new Date()): string {
  const d = new Date(now.getTime() + BUSINESS.leadTimeHours * 3600 * 1000);
  return d.toISOString().slice(0, 10);
}

export interface Customer {
  name: string;
  phone: string;
  email?: string;
}

export function validateCustomer(c: Partial<Customer>): Customer {
  const name = String(c.name ?? "").trim().slice(0, 80);
  const phone = String(c.phone ?? "").trim().slice(0, 30);
  const email = c.email ? String(c.email).trim().slice(0, 120) : undefined;
  if (name.length < 2) throw new OrderError("Falta tu nombre.");
  if (!/^[+\d][\d\s]{8,}$/.test(phone)) throw new OrderError("El teléfono no es válido.");
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new OrderError("El email no es válido.");
  return { name, phone, email };
}

/** Número correlativo y legible: P-1001, P-1002… */
export async function nextOrderNumber(): Promise<string> {
  const ref = db().collection("meta").doc("counters");
  const n = await db().runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const cur = (snap.exists ? (snap.data()?.orders as number) : 1000) ?? 1000;
    tx.set(ref, { orders: cur + 1 }, { merge: true });
    return cur + 1;
  });
  return `P-${n}`;
}

/**
 * Marca un pedido como pagado (idempotente) y suma las ventas al conteo de cada producto.
 * Lo llaman el webhook de Stripe y la página de "pago correcto" (lo que llegue antes).
 */
export async function markOrderPaid(orderId: string, info: { sessionId: string; paymentIntent?: string | null; amountTotal?: number | null; email?: string | null }) {
  const orderRef = db().collection("orders").doc(orderId);
  const justPaid = await db().runTransaction(async (tx) => {
    const snap = await tx.get(orderRef);
    if (!snap.exists) return false;
    const o = snap.data()!;
    if (o.paid) return false;
    tx.update(orderRef, {
      paid: true,
      paymentStatus: "pagado",
      status: "nuevo",
      paidAt: FieldValue.serverTimestamp(),
      stripeSessionId: info.sessionId,
      stripePaymentIntent: info.paymentIntent ?? null,
      amountPaid: info.amountTotal != null ? info.amountTotal / 100 : o.total,
      customerEmail: o.customer?.email ?? info.email ?? null,
    });
    for (const l of (o.lines as PricedLine[]) ?? []) {
      tx.set(
        db().collection("productStats").doc(l.productId),
        {
          productId: l.productId,
          name: l.name,
          unitsSold: FieldValue.increment(l.qty),
          revenue: FieldValue.increment(l.unitPrice * l.qty),
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true },
      );
    }
    tx.set(
      db().collection("meta").doc("stats"),
      { paidOrders: FieldValue.increment(1), revenue: FieldValue.increment(o.total ?? 0) },
      { merge: true },
    );
    return true;
  });
  if (justPaid) {
    const o = (await orderRef.get()).data();
    if (o) await sendOrderEmails(o as never).catch((e) => console.error("email", e));
    if (o?.ads)
      await sendMetaEvent({
        name: "Purchase",
        id: `compra-${o.number}`,
        url: "https://omillorebelde.com/pedido/ok",
        ip: o.ads.ip,
        ua: o.ads.ua,
        fbc: o.ads.fbc,
        fbp: o.ads.fbp,
        email: o.customer?.email ?? o.customerEmail,
        phone: o.customer?.phone,
        city: "vigo",
        data: {
          value: o.total,
          currency: "EUR",
          order_id: o.number,
          content_type: "product",
          content_ids: (o.lines ?? []).map((l: PricedLine) => l.productId),
          num_items: (o.lines ?? []).reduce((a: number, l: PricedLine) => a + l.qty, 0),
        },
      });
  }
}

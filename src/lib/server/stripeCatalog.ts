import "server-only";
import type { Product } from "@/types";
import { stripe, stripeReady } from "./stripe";

const SITE = "https://omillorebelde.com";

/** Identificador del producto en Stripe: uno por producto y tamaño. */
export function stripeProductId(productId: string, sizeId: string) {
  return `omr_${productId}_${sizeId}`.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 120);
}

/** Crea o actualiza en Stripe un producto (y su precio) para un tamaño concreto. Devuelve su id. */
export async function ensureStripeProduct(p: Product, sizeId: string): Promise<string> {
  const s = p.sizes.find((x) => x.id === sizeId) ?? p.sizes[0];
  const id = stripeProductId(p.id, s.id);
  const name = p.sizes.length > 1 ? `${p.name} · ${s.label}` : p.name;
  const images = p.image?.startsWith("/") ? [SITE + p.image] : undefined;
  const base = { name, description: p.description || undefined, images, active: p.visible !== false, metadata: { categoria: p.category, tamano: s.label } };
  const cents = s.price != null ? Math.round(s.price * 100) : null;
  try {
    const cur = await stripe().products.retrieve(id, { expand: ["default_price"] });
    const dp = cur.default_price as { id: string; unit_amount: number | null } | null;
    let default_price: string | undefined;
    if (cents != null && (!dp || dp.unit_amount !== cents)) {
      default_price = (await stripe().prices.create({ product: id, currency: "eur", unit_amount: cents })).id;
    }
    await stripe().products.update(id, { ...base, ...(default_price ? { default_price } : {}) });
  } catch (e) {
    if ((e as { code?: string }).code !== "resource_missing") throw e;
    await stripe().products.create({ id, ...base, ...(cents != null ? { default_price_data: { currency: "eur", unit_amount: cents } } : {}) });
  }
  return id;
}

/** Sincroniza todo el catálogo con Stripe. No detiene nada si un producto falla. */
export async function syncCatalogToStripe(products: Product[]): Promise<{ ok: number; failed: string[] }> {
  if (!stripeReady()) return { ok: 0, failed: ["Stripe no está configurado"] };
  let ok = 0;
  const failed: string[] = [];
  for (const p of products) {
    if (p.isExample) continue;
    for (const s of p.sizes) {
      try {
        await ensureStripeProduct(p, s.id);
        ok++;
      } catch (e) {
        failed.push(`${p.name}: ${e instanceof Error ? e.message.slice(0, 80) : "error"}`);
      }
    }
  }
  return { ok, failed };
}

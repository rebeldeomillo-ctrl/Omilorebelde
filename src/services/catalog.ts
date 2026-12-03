import { adsConsent, adsIds, origin } from "@/lib/track";
/**
 * CAPA DE DATOS DE LA WEB PÚBLICA.
 * Hoy lee los archivos locales de /src/data. Cuando haya backend, basta con
 * cambiar el cuerpo de estas funciones por llamadas a la API
 * (p. ej. `fetch(process.env.NEXT_PUBLIC_API_URL + "/products")`).
 */
import { CATEGORIES, PRODUCTS } from "@/data/products";
import { BUSINESS } from "@/data/business";
import type { CategoryId, Order, Product } from "@/types";

export async function getProducts(): Promise<Product[]> {
  return PRODUCTS.filter((p) => p.visible).sort((a, b) => a.sort - b.sort);
}

/** Versión síncrona para componentes de cliente (3D, carrito). */
export function getProductsSync(): Product[] {
  return PRODUCTS.filter((p) => p.visible).sort((a, b) => a.sort - b.sort);
}

export function getProductsByCategory(cat: CategoryId): Product[] {
  return getProductsSync().filter((p) => p.category === cat);
}

export function getProduct(id: string): Product | undefined {
  return PRODUCTS.find((p) => p.id === id);
}

export const getCategories = () => CATEGORIES;
export const getBusiness = () => BUSINESS;

export interface OrderRequest {
  name: string;
  phone: string;
  email?: string;
  pickupDate: string;
  pickupTime?: string;
  method?: "tienda" | "domicilio";
  address?: string;
  lines: Order["lines"];
  message?: string;
  notes?: string;
}

/** Crea el pedido y devuelve la URL de pago de Stripe. */
export async function startCheckout(req: OrderRequest): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  try {
    const r = await fetch("/api/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        lines: req.lines.map((l) => ({ productId: l.productId, sizeId: l.sizeId, qty: l.qty, note: l.note })),
        customer: { name: req.name, phone: req.phone, email: req.email },
        pickupDate: req.pickupDate,
        pickupTime: req.pickupTime,
        method: req.method,
        address: req.address,
        message: req.message,
        notes: req.notes,
        ads: adsConsent() ? { ok: true, ...adsIds() } : undefined,
        origin: origin(),
      }),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok || !d.url) return { ok: false, error: d.error ?? `No se pudo iniciar el pago (código ${r.status}).` };
    return { ok: true, url: d.url };
  } catch {
    return { ok: false, error: "Sin conexión. Inténtalo de nuevo." };
  }
}

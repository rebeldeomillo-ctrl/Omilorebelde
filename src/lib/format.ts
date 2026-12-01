import type { Product, ProductSize } from "@/types";

const eur = new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" });
const eur0 = new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });

export const formatEUR = (n: number) => eur.format(n);
export const formatEURShort = (n: number) => (Number.isInteger(n) ? eur0.format(n) : eur.format(n));

/** Precio "desde" de un producto, o su nota (Próximamente / Precio a consultar). */
export function priceLabel(p: Product): string {
  const prices = p.sizes.map((s) => s.price).filter((x): x is number => x != null);
  if (!prices.length) return p.priceNote ?? (p.isExample ? "Próximamente" : "Precio a consultar");
  const min = Math.min(...prices);
  return (prices.length > 1 ? "desde " : "") + formatEURShort(min);
}

export function sizePrice(s: ProductSize | undefined, p: Product): string {
  if (!s || s.price == null) return p.priceNote ?? "A consultar";
  return formatEURShort(s.price);
}

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

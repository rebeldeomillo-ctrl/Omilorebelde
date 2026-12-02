import type { Product } from "@/types";

/** Enlace propio de cada producto, sacado de su nombre: "Red Velvet" → /producto/red-velvet */
export function slugify(s: string) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
export const MALCRIADA_ID = "novedad-diciembre";
export function productPath(p: Pick<Product, "id" | "name">) {
  return p.id === MALCRIADA_ID ? "/la-malcriada" : `/producto/${slugify(p.name)}`;
}
export function findBySlug<T extends Pick<Product, "id" | "name">>(list: T[], slug: string) {
  return list.find((p) => slugify(p.name) === slug) ?? list.find((p) => p.id === slug);
}

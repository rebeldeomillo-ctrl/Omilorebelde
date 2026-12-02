import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getProducts } from "@/services/catalogServer";
import { MALCRIADA_ID } from "@/lib/slug";
import { ProductView, productMeta } from "@/components/product/ProductView";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const p = (await getProducts()).find((x) => x.id === MALCRIADA_ID);
  return p ? productMeta(p) : {};
}

/** Página propia de La Malcriada: es el enlace que se usa en los anuncios. */
export default async function Malcriada() {
  const all = (await getProducts()).filter((x) => !x.isExample);
  const p = all.find((x) => x.id === MALCRIADA_ID);
  if (!p) notFound();
  return <ProductView p={p} others={all.filter((x) => x.id !== p.id && x.category === "tartas").slice(0, 4)} kicker="Novedad de diciembre · Hecha en Vigo" />;
}

import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { getProducts } from "@/services/catalogServer";
import { findBySlug, MALCRIADA_ID } from "@/lib/slug";
import { ProductView, productMeta } from "@/components/product/ProductView";

export const revalidate = 60;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = findBySlug(await getProducts(), (await params).slug);
  return p ? productMeta(p) : {};
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const all = (await getProducts()).filter((x) => !x.isExample);
  const p = findBySlug(all, (await params).slug);
  if (!p) notFound();
  if (p.id === MALCRIADA_ID) redirect("/la-malcriada");
  const others = [...all.filter((x) => x.id !== p.id && x.category === p.category), ...all.filter((x) => x.category !== p.category)].slice(0, 4);
  return <ProductView p={p} others={others} />;
}

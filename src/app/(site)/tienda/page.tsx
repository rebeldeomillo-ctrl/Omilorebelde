import type { Metadata } from "next";
import { getProducts } from "@/services/catalogServer";
export const revalidate = 60;
import { Store } from "@/components/store/Store";

export const metadata: Metadata = {
  title: "Ver tienda",
  description: "Recorre la tienda de O Millo Rebelde en 3D: tartas, pan, cookies y salado.",
  alternates: { canonical: "/tienda" },
};

export default async function TiendaPage() {
  const products = await getProducts();
  return (
    <main className="page-store">
      <h1 className="sr-only">Tienda 3D de O Millo Rebelde</h1>
      <Store products={products} />
    </main>
  );
}

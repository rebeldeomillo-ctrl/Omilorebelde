import type { Metadata } from "next";
import { getCategories } from "@/services/catalog";
import { getProducts } from "@/services/catalogServer";
export const revalidate = 60;
import { CatalogView } from "@/components/carta/CatalogView";
import { Footer } from "@/components/site/Footer";

export const metadata: Metadata = {
  title: "Carta: tartas, pan artesano y empanada",
  description: "Carta de O Millo Rebelde, pastelería y panadería en Vigo: tartas por encargo desde 24 €, pan artesano y empanada gallega. Con precios.",
  alternates: { canonical: "/carta" },
};

export default async function CartaPage() {
  const products = await getProducts();
  const categories = getCategories().filter((c) => products.some((p) => p.category === c.id));
  return (
    <main className="page">
      <section className="page-hero wrap">
        <p className="eyebrow rv">La carta</p>
        <h1 className="page-title rv">
          Todo lo que sale <span className="hl">del obrador</span>
        </h1>
        <p className="page-lead rv">
          Las tartas se encargan con <b>48 h</b> de antelación y se recogen en tienda.
        </p>
      </section>
      <CatalogView products={products} categories={categories} />
      <Footer />
    </main>
  );
}

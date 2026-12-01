import type { Metadata } from "next";
import { getCategories, getProducts } from "@/services/catalog";
import { CatalogView } from "@/components/carta/CatalogView";
import { Footer } from "@/components/site/Footer";

export const metadata: Metadata = {
  title: "Carta: tartas, pan artesano y empanada",
  description: "Carta de O Millo Rebelde, pastelería y panadería en Vigo: tartas por encargo desde 24 €, pan artesano y empanada gallega. Con precios.",
  alternates: { canonical: "/carta" },
};

export default async function CartaPage() {
  const [products, categories] = [await getProducts(), getCategories()];
  return (
    <main className="page">
      <section className="page-hero wrap">
        <p className="eyebrow rv">La carta</p>
        <h1 className="page-title rv">
          Todo lo que sale <span className="hl">del obrador</span>
        </h1>
        <p className="page-lead rv">
          Las tartas se encargan con <b>48 h</b>. Lo marcado como <span className="chip chip-ejemplo">Ejemplo</span> es
          ilustrativo: llegará pronto a la carta real.
        </p>
      </section>
      <CatalogView products={products} categories={categories} />
      <Footer />
    </main>
  );
}

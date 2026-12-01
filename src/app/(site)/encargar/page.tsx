import type { Metadata } from "next";
import { Suspense } from "react";
import { getBusiness } from "@/services/catalog";
import { getProducts } from "@/services/catalogServer";
export const revalidate = 60;
import { OrderWizard } from "@/components/order/OrderWizard";
import { Footer } from "@/components/site/Footer";

export const metadata: Metadata = {
  title: "Encargar tarta online en Vigo",
  description: "Encarga tu tarta online en Vigo: elige tarta, fecha de recogida con 48 h y paga con tarjeta. Recogida en O Calvario.",
  alternates: { canonical: "/encargar" },
};

export default async function EncargarPage() {
  const products = (await getProducts()).filter((p) => p.category === "tartas");
  const business = getBusiness();
  return (
    <main className="page page-order">
      <Suspense>
        <OrderWizard tartas={products} leadHours={business.leadTimeHours} />
      </Suspense>
      <Footer />
    </main>
  );
}

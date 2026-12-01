import type { Metadata } from "next";
import { Suspense } from "react";
import { getProducts, getBusiness } from "@/services/catalog";
import { OrderWizard } from "@/components/order/OrderWizard";
import { Footer } from "@/components/site/Footer";

export const metadata: Metadata = {
  title: "Encargar una tarta",
  description: "Encarga tu tarta en O Millo Rebelde: elige, tamaño, fecha de recogida con 48 h y listo.",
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

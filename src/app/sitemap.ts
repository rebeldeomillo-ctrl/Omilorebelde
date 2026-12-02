import type { MetadataRoute } from "next";
import { getProducts } from "@/services/catalogServer";
import { productPath } from "@/lib/slug";

const SITE = "https://omillorebelde.com";

export const revalidate = 3600;
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const products = (await getProducts()).filter((p) => !p.isExample);
  return [
    ...products.map((p) => ({ url: SITE + productPath(p), lastModified: now, changeFrequency: "weekly" as const, priority: p.id === "novedad-diciembre" ? 1 : 0.8 })),
    { url: SITE + "/", lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: SITE + "/carta", lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: SITE + "/encargar", lastModified: now, changeFrequency: "monthly", priority: 0.9 },
    { url: SITE + "/tienda", lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    ...["aviso-legal", "privacidad", "cookies", "condiciones"].map((d) => ({ url: `${SITE}/legal/${d}`, lastModified: now, changeFrequency: "yearly" as const, priority: 0.2 })),
  ];
}

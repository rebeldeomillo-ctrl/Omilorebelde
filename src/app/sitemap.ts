import type { MetadataRoute } from "next";

const SITE = "https://omillorebelde.com";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: SITE + "/", lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: SITE + "/carta", lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: SITE + "/encargar", lastModified: now, changeFrequency: "monthly", priority: 0.9 },
    { url: SITE + "/tienda", lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    ...["aviso-legal", "privacidad", "cookies", "condiciones"].map((d) => ({ url: `${SITE}/legal/${d}`, lastModified: now, changeFrequency: "yearly" as const, priority: 0.2 })),
  ];
}

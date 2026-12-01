import "server-only";
import { unstable_cache, revalidatePath, revalidateTag } from "next/cache";
import { PRODUCTS } from "@/data/products";
import type { Product } from "@/types";
import { db, firebaseReady } from "./firebaseAdmin";

/** Catálogo de partida: los productos reales cargados al montar la web. */
export const SEED: Product[] = PRODUCTS.filter((p) => !p.isExample);

/** Lee el catálogo guardado en Firebase (null si aún no se ha guardado ninguno). */
export async function readCatalog(): Promise<Product[] | null> {
  if (!firebaseReady()) return null;
  const snap = await db().collection("catalog").doc("main").get();
  if (!snap.exists) return null;
  const list = snap.data()?.products;
  return Array.isArray(list) ? (list as Product[]) : null;
}

/** Catálogo para la web pública, con caché de 60 s que se vacía al guardar desde el panel. */
export const getCatalog = unstable_cache(
  async (): Promise<Product[]> => {
    try {
      return (await readCatalog()) ?? SEED;
    } catch (e) {
      console.error("catalog", e instanceof Error ? e.message : e);
      return SEED;
    }
  },
  ["catalog-v1"],
  { revalidate: 60, tags: ["catalog"] },
);

const MAX_IMG = 900_000; // tamaño máximo de foto (texto base64) por documento

/** Guarda el catálogo. Las fotos nuevas (subidas desde el panel) se guardan aparte y se sirven por /api/img. */
export async function saveCatalog(input: Product[]): Promise<Product[]> {
  if (!Array.isArray(input) || input.length > 300) throw new Error("Catálogo no válido.");
  const out: Product[] = [];
  for (const raw of input) {
    const p = { ...raw } as Product;
    if (!p.id || typeof p.name !== "string") throw new Error("Producto no válido.");
    if (typeof p.image === "string" && p.image.startsWith("data:")) {
      if (p.image.length > MAX_IMG) throw new Error(`La foto de «${p.name}» pesa demasiado. Súbela más pequeña.`);
      const m = /^data:(image\/[a-z+.-]+);base64,(.+)$/i.exec(p.image);
      if (!m) throw new Error(`La foto de «${p.name}» no es válida.`);
      const imgId = `${p.id.replace(/[^a-zA-Z0-9_-]/g, "")}-${Date.now().toString(36)}`;
      await db().collection("productImages").doc(imgId).set({ mime: m[1], data: m[2], productId: p.id, createdAt: new Date().toISOString() });
      p.image = `/api/img/${imgId}`;
      p.image3d = p.image;
    }
    p.isExample = false;
    out.push(p);
  }
  await db().collection("catalog").doc("main").set({ products: out, updatedAt: new Date().toISOString() });
  revalidateTag("catalog");
  revalidatePath("/", "layout");
  return out;
}

import "server-only";
import type { Product } from "@/types";
import { getCatalog } from "@/lib/server/catalogStore";

/** Productos visibles para la web pública, tal y como están guardados en el panel. */
export async function getProducts(): Promise<Product[]> {
  return (await getCatalog()).filter((p) => p.visible).sort((a, b) => a.sort - b.sort);
}

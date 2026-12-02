import "server-only";
import { unstable_cache } from "next/cache";
import { BUSINESS } from "@/data/business";
import type { BusinessSettings } from "@/types";
import { db, firebaseReady } from "./firebaseAdmin";

/** Datos del negocio tal como están en el panel (Ajustes). Si no hay conexión, los de partida. */
export const getBusiness = unstable_cache(
  async (): Promise<BusinessSettings> => {
    try {
      if (!firebaseReady()) return BUSINESS;
      const s = (await db().collection("adminState").doc("main").get()).data()?.state?.settings;
      return s ? { ...BUSINESS, ...s } : BUSINESS;
    } catch {
      return BUSINESS;
    }
  },
  ["business-v1"],
  { revalidate: 60, tags: ["business"] },
);

/** Devuelve el dato o null si aún está sin rellenar. */
export const known = (v?: string | null) => (v && v !== "Pendiente" ? v : null);

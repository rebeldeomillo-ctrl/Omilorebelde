import { errorResponse, HttpError, requireAdmin } from "@/lib/server/adminGuard";
import { readCatalog, saveCatalog, SEED } from "@/lib/server/catalogStore";
import { syncCatalogToStripe } from "@/lib/server/stripeCatalog";
import { db } from "@/lib/server/firebaseAdmin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Catálogo para el panel. Si aún no se ha guardado nada, devuelve el de partida. */
export async function GET(req: Request) {
  try {
    await requireAdmin(req);
    const products = (await readCatalog()) ?? SEED;
    // primera vez (o tras un cambio hecho fuera del panel): se crean los productos en Stripe
    const sig = JSON.stringify(products.map((p) => [p.id, p.name, p.visible, p.sizes.map((s) => [s.id, s.price])]));
    const meta = db().collection("meta").doc("stripeSync");
    const prev = (await meta.get()).data();
    let stripeSync: unknown = prev?.result ?? null;
    if (prev?.sig !== sig) {
      const result = await syncCatalogToStripe(products).catch((e) => ({ ok: 0, failed: [String(e).slice(0, 120)] }));
      if (result.failed.length === 0) await meta.set({ sig, result, at: new Date().toISOString() });
      stripeSync = result;
    }
    return Response.json({ products, stripeSync });
  } catch (e) {
    return errorResponse(e);
  }
}

/** Guarda el catálogo completo: { products: [...] }. La web se actualiza sola. */
export async function PUT(req: Request) {
  try {
    await requireAdmin(req);
    const body = (await req.json()) as { products?: unknown };
    if (!Array.isArray(body.products)) throw new HttpError(400, "Datos no válidos.");
    try {
      const saved = await saveCatalog(body.products as never);
      const stripeSync = await syncCatalogToStripe(saved).catch(() => null);
      return Response.json({ products: saved, stripeSync });
    } catch (e) {
      throw new HttpError(400, e instanceof Error ? e.message : "No se pudo guardar.");
    }
  } catch (e) {
    return errorResponse(e);
  }
}

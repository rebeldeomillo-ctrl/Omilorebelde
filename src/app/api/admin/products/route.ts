import { errorResponse, HttpError, requireAdmin } from "@/lib/server/adminGuard";
import { readCatalog, saveCatalog, SEED } from "@/lib/server/catalogStore";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

/** Catálogo para el panel. Si aún no se ha guardado nada, devuelve el de partida. */
export async function GET(req: Request) {
  try {
    await requireAdmin(req);
    return Response.json({ products: (await readCatalog()) ?? SEED });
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
      return Response.json({ products: await saveCatalog(body.products as never) });
    } catch (e) {
      throw new HttpError(400, e instanceof Error ? e.message : "No se pudo guardar.");
    }
  } catch (e) {
    return errorResponse(e);
  }
}

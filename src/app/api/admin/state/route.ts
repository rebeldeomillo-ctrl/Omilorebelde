import { db } from "@/lib/server/firebaseAdmin";
import { errorResponse, HttpError, requireAdmin } from "@/lib/server/adminGuard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const KEYS = ["orders", "customers", "stock", "moves", "suppliers", "invoices", "settings", "counterSales"] as const;

/** Datos de gestión del panel (encargos manuales, clientes, inventario, facturas, ajustes), guardados en Firebase. */
export async function GET(req: Request) {
  try {
    await requireAdmin(req);
    const snap = await db().collection("adminState").doc("main").get();
    return Response.json({ state: snap.exists ? (snap.data()?.state ?? null) : null });
  } catch (e) {
    return errorResponse(e);
  }
}

export async function PUT(req: Request) {
  try {
    await requireAdmin(req);
    const raw = await req.text();
    if (raw.length > 900_000) throw new HttpError(413, "Hay demasiados datos para guardar de una vez.");
    const body = JSON.parse(raw) as { state?: Record<string, unknown> };
    if (!body.state || typeof body.state !== "object") throw new HttpError(400, "Datos no válidos.");
    const state: Record<string, unknown> = {};
    for (const k of KEYS) if (k in body.state) state[k] = body.state[k];
    await db().collection("adminState").doc("main").set({ state, updatedAt: new Date().toISOString() });
    return Response.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}

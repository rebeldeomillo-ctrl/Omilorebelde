import { db, firebaseReady } from "@/lib/server/firebaseAdmin";

export const runtime = "nodejs";
export const maxDuration = 30;

/** Sirve las fotos de producto subidas desde el panel. */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!firebaseReady() || !/^[a-zA-Z0-9_-]{1,120}$/.test(id)) return new Response("no encontrado", { status: 404 });
  const snap = await db().collection("productImages").doc(id).get();
  if (!snap.exists) return new Response("no encontrado", { status: 404 });
  const d = snap.data()!;
  return new Response(Buffer.from(d.data as string, "base64"), {
    headers: { "Content-Type": d.mime as string, "Cache-Control": "public, max-age=31536000, immutable" },
  });
}

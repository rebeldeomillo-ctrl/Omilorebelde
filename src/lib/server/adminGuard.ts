import "server-only";
import { adminAuth, firebaseReady } from "./firebaseAdmin";

/**
 * Comprueba que quien llama es administrador.
 * - Token de Firebase Auth en "Authorization: Bearer <idToken>".
 * - Es admin si tiene el permiso (custom claim) admin=true, o si su email
 *   verificado está en ADMIN_EMAILS (y entonces se le asigna el permiso).
 */
export async function requireAdmin(req: Request): Promise<{ uid: string; email?: string }> {
  if (!firebaseReady()) throw new HttpError(503, "Firebase no está configurado.");
  const h = req.headers.get("authorization") ?? "";
  const token = h.startsWith("Bearer ") ? h.slice(7) : "";
  if (!token) throw new HttpError(401, "Inicia sesión.");
  let decoded;
  try {
    decoded = await adminAuth().verifyIdToken(token);
  } catch {
    throw new HttpError(401, "Sesión caducada. Vuelve a entrar.");
  }
  if (decoded.admin === true) return { uid: decoded.uid, email: decoded.email };
  const allow = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  const email = decoded.email?.toLowerCase();
  if (email && allow.includes(email)) {
    await adminAuth().setCustomUserClaims(decoded.uid, { admin: true });
    return { uid: decoded.uid, email };
  }
  throw new HttpError(403, "Esta cuenta no tiene permiso de administración.");
}

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export function errorResponse(e: unknown) {
  if (e instanceof HttpError) return Response.json({ error: e.message }, { status: e.status });
  console.error(e);
  return Response.json({ error: "Error inesperado." }, { status: 500 });
}

// Diagnóstico en el entorno de Vercel: no imprime ningún secreto, solo si cada conexión funciona.
const out = (k, v) => console.log(`[diag] ${k}: ${v}`);
out("node", process.version);
const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
out("FIREBASE_SERVICE_ACCOUNT", raw ? `presente (${raw.length} caracteres, empieza por ${JSON.stringify(raw.slice(0, 1))})` : "AUSENTE");
out("STRIPE_SECRET_KEY", process.env.STRIPE_SECRET_KEY ? `presente (${process.env.STRIPE_SECRET_KEY.slice(0, 8)}…)` : "AUSENTE");
out("RESEND_API_KEY", process.env.RESEND_API_KEY ? "presente" : "AUSENTE");
try {
  const sa = JSON.parse(raw.trim().startsWith("{") ? raw : Buffer.from(raw, "base64").toString("utf8"));
  out("json", `ok · campos: ${Object.keys(sa).join(",")} · clave ${String(sa.private_key).length} caracteres · saltos reales: ${String(sa.private_key).includes("\n")}`);
  const { initializeApp, cert } = await import("firebase-admin/app");
  const { getFirestore } = await import("firebase-admin/firestore");
  sa.private_key = String(sa.private_key).replace(/\\n/g, "\n");
  const app = initializeApp({ credential: cert(sa) });
  const db = getFirestore(app);
  db.settings({ preferRest: true });
  const s = await db.collection("catalog").doc("main").get();
  out("firestore", `ok · catálogo ${s.exists ? s.data().products.length + " productos" : "sin guardar"}`);
} catch (e) {
  out("firebase ERROR", (e && e.stack ? e.stack : String(e)).slice(0, 900));
}
try {
  const Stripe = (await import("stripe")).default;
  const b = await new Stripe(process.env.STRIPE_SECRET_KEY).balance.retrieve();
  out("stripe", `ok · ${b.livemode ? "real" : "pruebas"}`);
} catch (e) {
  out("stripe ERROR", (e && e.message ? e.message : String(e)).slice(0, 300));
}
process.exit(0);

// Al publicar la web: crea o actualiza en Stripe un producto por cada producto (y tamaño) del catálogo.
// Nunca detiene la publicación: si algo falla, lo deja escrito en el registro y sigue.
import Stripe from "stripe";
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

const SITE = "https://omillorebelde.com";
const DELIVERY_FEE = 8;

async function upsert(stripe, id, base, cents) {
  try {
    const cur = await stripe.products.retrieve(id, { expand: ["default_price"] });
    const dp = cur.default_price;
    let extra = {};
    if (cents != null && (!dp || dp.unit_amount !== cents))
      extra = { default_price: (await stripe.prices.create({ product: id, currency: "eur", unit_amount: cents })).id };
    await stripe.products.update(id, { ...base, ...extra });
    return "actualizado";
  } catch (e) {
    if (e?.code !== "resource_missing") throw e;
    await stripe.products.create({ id, ...base, ...(cents != null ? { default_price_data: { currency: "eur", unit_amount: cents } } : {}) });
    return "creado";
  }
}

try {
  const key = process.env.STRIPE_SECRET_KEY;
  const sa = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!key || !sa) {
    console.log("[stripe-sync] sin claves, se omite");
  } else {
    const stripe = new Stripe(key);
    const acct = await stripe.accounts.retrieve().catch(() => null);
    console.log(`[stripe-sync] cuenta ${acct?.id ?? "?"} · modo ${key.startsWith("sk_live") ? "REAL" : "PRUEBA"} · cobros activos: ${acct?.charges_enabled ?? "?"}`);
    initializeApp({ credential: cert(JSON.parse(sa)) });
    const fs = getFirestore();
    fs.settings({ preferRest: true });
    // Datos del negocio: lo que Marta ya rellenó en Stripe se copia al panel (solo donde ponía "Pendiente").
    try {
      const bp = acct?.business_profile ?? {};
      const addr = bp.support_address ?? acct?.company?.address ?? acct?.individual?.address ?? {};
      const found = {
        phone: bp.support_phone ?? acct?.company?.phone ?? acct?.individual?.phone ?? null,
        email: bp.support_email ?? acct?.email ?? null,
        postalCode: addr.postal_code ?? null,
      };
      const ref = fs.collection("adminState").doc("main");
      const st = (await ref.get()).data()?.state;
      if (st?.settings) {
        const filled = [];
        for (const [k, v] of Object.entries(found)) {
          if (v && (!st.settings[k] || st.settings[k] === "Pendiente")) { st.settings[k] = String(v); filled.push(k); }
        }
        if (st.settings.pickupMethods) st.settings.pickupMethods.domicilio = true;
        const legal = acct?.company?.name ?? acct?.business_profile?.name ?? null;
        console.log(`[stripe-sync] razón social en Stripe: ${acct?.company?.name ?? "(no consta)"} · nombre comercial: ${acct?.business_profile?.name ?? "(no consta)"} · tipo: ${acct?.business_type ?? "?"}`);
        if (acct?.company?.name && st.settings.legalName !== acct.company.name) { st.settings.legalName = acct.company.name; filled.push("legalName"); }
        await ref.set({ state: st, updatedAt: new Date().toISOString() }, { merge: true });
        console.log(`[stripe-sync] negocio en Stripe: nombre=${bp.name ? "sí" : "no"} teléfono=${found.phone ? "sí" : "no"} email=${found.email ? "sí" : "no"} cp=${found.postalCode ? "sí" : "no"} nif=${acct?.company?.tax_id_provided || acct?.individual?.id_number_provided ? "entregado a Stripe (no se puede leer)" : "no"} · copiados al panel: ${filled.join(", ") || "ninguno nuevo"}`);
      }
    } catch (e) {
      console.log("[stripe-sync] datos de negocio:", String(e?.message).slice(0, 120));
    }
    const products = (await fs.collection("catalog").doc("main").get()).data()?.products ?? [];
    let n = 0;
    for (const p of products) {
      if (p.isExample) continue;
      for (const s of p.sizes ?? []) {
        const id = `omr_${p.id}_${s.id}`.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 120);
        const base = {
          name: p.sizes.length > 1 ? `${p.name} · ${s.label}` : p.name,
          description: p.description || undefined,
          images: typeof p.image === "string" && p.image.startsWith("/") ? [SITE + p.image] : undefined,
          active: p.visible !== false,
          metadata: { categoria: String(p.category ?? ""), tamano: String(s.label ?? "") },
        };
        try {
          const r = await upsert(stripe, id, base, s.price != null ? Math.round(s.price * 100) : null);
          n++;
          console.log(`[stripe-sync] ${r}: ${base.name} · ${s.price != null ? s.price + " EUR" : "sin precio"}`);
        } catch (e) {
          console.log(`[stripe-sync] FALLO ${base.name}: ${String(e?.message).slice(0, 120)}`);
        }
      }
    }
    const r = await upsert(stripe, "omr_envio_domicilio", { name: "Envío a domicilio (Vigo)", active: true, metadata: { categoria: "envio" } }, DELIVERY_FEE * 100);
    console.log(`[stripe-sync] ${r}: Envío a domicilio · ${DELIVERY_FEE} EUR`);
    console.log(`[stripe-sync] TOTAL ${n + 1} productos en Stripe`);
  }
} catch (e) {
  console.log("[stripe-sync] error general:", String(e?.message).slice(0, 200));
}
process.exit(0);

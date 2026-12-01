import "server-only";

interface OrderMail {
  number: string;
  customer: { name: string; phone: string; email?: string };
  customerEmail?: string | null;
  pickupDate: string;
  pickupTime: string;
  message?: string | null;
  notes?: string | null;
  lines: { name: string; sizeLabel: string; qty: number; unitPrice: number; note?: string }[];
  total: number;
}

const eur = (n: number) => n.toLocaleString("es-ES", { style: "currency", currency: "EUR" });
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const longDate = (iso: string) =>
  new Date(iso + "T12:00:00").toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" });

function html(o: OrderMail, forShop: boolean) {
  const rows = o.lines
    .map(
      (l) =>
        `<tr><td style="padding:8px 0;border-bottom:1px solid #f0e4e6">${l.qty}× <b>${esc(l.name)}</b><br><span style="color:#8a747a;font-size:13px">${esc(l.sizeLabel)}${l.note ? " · «" + esc(l.note) + "»" : ""}</span></td><td style="padding:8px 0;border-bottom:1px solid #f0e4e6;text-align:right;white-space:nowrap">${eur(l.unitPrice * l.qty)}</td></tr>`,
    )
    .join("");
  return `<div style="font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;background:#faf6f3;padding:24px;color:#2a1a1f">
  <div style="max-width:520px;margin:auto;background:#fff;border-radius:24px;padding:28px 26px">
    <div style="font-weight:800;font-size:20px">O Millo <span style="color:#d24d7a">Rebelde</span></div>
    <h1 style="font-size:24px;margin:18px 0 6px">${forShop ? "Nuevo pedido pagado" : "¡Gracias, " + esc(o.customer.name.split(" ")[0]) + "!"}</h1>
    <p style="margin:0 0 16px;color:#5b464c">Pedido <b>${esc(o.number)}</b> · ${forShop ? "cobrado online" : "pago recibido"}</p>
    <div style="background:#fbeef2;border-radius:16px;padding:14px 16px;margin-bottom:16px">Recogida: <b>${longDate(o.pickupDate)}</b> (${esc(o.pickupTime)})<br>José Antela Conde 7, bajo · Vigo</div>
    ${forShop ? `<p style="margin:0 0 12px">Cliente: <b>${esc(o.customer.name)}</b> · <a href="tel:${esc(o.customer.phone)}">${esc(o.customer.phone)}</a>${o.customer.email ? " · " + esc(o.customer.email) : ""}</p>` : ""}
    <table style="width:100%;border-collapse:collapse;font-size:15px">${rows}
      <tr><td style="padding:12px 0 0;font-weight:700">Total pagado</td><td style="padding:12px 0 0;text-align:right;font-weight:800;font-size:18px">${eur(o.total)}</td></tr></table>
    ${o.message ? `<p style="margin:14px 0 0">Texto en la tarta: «${esc(o.message)}»</p>` : ""}
    ${o.notes ? `<p style="margin:8px 0 0;color:#5b464c">Notas: ${esc(o.notes)}</p>` : ""}
  </div></div>`;
}

async function send(from: string, to: string, subject: string, body: string) {
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: [to], subject, html: body }),
  });
  if (!r.ok) throw new Error(`resend ${r.status} ${await r.text()}`);
}

/** Avisa a la tienda y, si dejó email, confirma al cliente. Nunca bloquea el pedido si falla. */
export async function sendOrderEmails(o: OrderMail) {
  if (!process.env.RESEND_API_KEY) return;
  const shop = (process.env.SHOP_EMAIL ?? process.env.ADMIN_EMAILS ?? "").split(",")[0]?.trim();
  const from = process.env.RESEND_FROM ?? "O Millo Rebelde <pedidos@omillorebelde.com>";
  const fallback = "O Millo Rebelde <onboarding@resend.dev>"; // funciona antes de verificar el dominio, solo hacia la cuenta propia
  if (shop) {
    const subject = `Nuevo pedido ${o.number} · ${eur(o.total)}`;
    await send(from, shop, subject, html(o, true)).catch(() => send(fallback, shop, subject, html(o, true)));
  }
  const client = o.customer.email ?? o.customerEmail ?? undefined;
  if (client) await send(from, client, `Tu pedido ${o.number} en O Millo Rebelde`, html(o, false));
}

/**
 * Genera la factura en PDF (formato español con IVA desglosado).
 * Se carga jsPDF solo cuando se pulsa "Descargar PDF".
 */
import type { BusinessSettings, Invoice } from "@/types";
import { invoiceTotals } from "@/services/adminStore";
import { formatFull } from "@/lib/dates";

const eur = (n: number) =>
  new Intl.NumberFormat("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n) + " €";

export async function buildInvoicePdf(inv: Invoice, s: BusinessSettings) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const W = 210;
  const M = 18;
  const espresso: [number, number, number] = [22, 16, 12];
  const maiz: [number, number, number] = [245, 184, 0];
  const naranja: [number, number, number] = [255, 106, 26];
  const grey: [number, number, number] = [120, 112, 104];

  // banda superior
  doc.setFillColor(...espresso);
  doc.rect(0, 0, W, 34, "F");
  doc.setFillColor(...maiz);
  doc.rect(0, 34, W, 2.2, "F");
  doc.setTextColor(246, 239, 227);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text("O Millo", M, 17);
  doc.setTextColor(...maiz);
  doc.text("Rebelde", M + doc.getTextWidth("O Millo "), 17);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(200, 190, 175);
  doc.text("Panadería artesanal · Tartas por encargo", M, 24);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(255, 255, 255);
  const title = inv.type === "completa" ? "FACTURA" : "FACTURA SIMPLIFICADA";
  doc.text(title, W - M, 15, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(220, 210, 195);
  doc.text(`Nº ${inv.number}`, W - M, 22, { align: "right" });
  doc.text(`Fecha: ${formatFull(inv.date)}`, W - M, 27.5, { align: "right" });

  // emisor y cliente
  let y = 48;
  const label = (t: string, x: number, yy: number) => {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(...grey);
    doc.text(t.toUpperCase(), x, yy);
  };
  const body = (lines: string[], x: number, yy: number) => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(...espresso);
    lines.forEach((l, i) => doc.text(l, x, yy + i * 5));
  };
  label("Emisor", M, y);
  body(
    [
      s.legalName,
      `NIF: ${s.nif}`,
      s.address,
      `${s.postalCode !== "Pendiente" ? s.postalCode + " " : ""}${s.city}`,
    ],
    M,
    y + 6,
  );
  if (inv.type === "completa") {
    label("Cliente", 112, y);
    body(
      [inv.customerName ?? "—", `NIF: ${inv.customerNif ?? "—"}`, ...(doc.splitTextToSize(inv.customerAddress ?? "—", 80) as string[])],
      112,
      y + 6,
    );
  }

  // tabla
  y = 84;
  doc.setFillColor(246, 239, 227);
  doc.roundedRect(M, y, W - 2 * M, 9, 2, 2, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(...grey);
  const cx = { desc: M + 3, qty: 120, unit: 140, vat: 158, tot: W - M - 3 };
  doc.text("CONCEPTO", cx.desc, y + 6);
  doc.text("CANT.", cx.qty, y + 6, { align: "right" });
  doc.text("PRECIO", cx.unit, y + 6, { align: "right" });
  doc.text("IVA", cx.vat, y + 6, { align: "right" });
  doc.text("IMPORTE", cx.tot, y + 6, { align: "right" });
  y += 15;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(...espresso);
  for (const l of inv.lines) {
    const desc = doc.splitTextToSize(l.description, 90) as string[];
    doc.text(desc, cx.desc, y);
    doc.text(String(l.qty), cx.qty, y, { align: "right" });
    doc.text(eur(l.unitPrice), cx.unit, y, { align: "right" });
    doc.text(`${l.vat}%`, cx.vat, y, { align: "right" });
    doc.text(eur(l.unitPrice * l.qty), cx.tot, y, { align: "right" });
    y += 5 * desc.length + 3;
    doc.setDrawColor(235, 228, 216);
    doc.line(M, y - 3, W - M, y - 3);
    y += 2;
  }
  doc.setFontSize(8);
  doc.setTextColor(...grey);
  doc.text("Precios con IVA incluido.", M, y + 2);

  // totales
  const t = invoiceTotals(inv);
  y += 10;
  const tx = 118;
  doc.setFontSize(10);
  for (const r of t.rows) {
    doc.setTextColor(...grey);
    doc.text(`Base imponible ${r.rate}%`, tx, y);
    doc.setTextColor(...espresso);
    doc.text(eur(r.base), W - M, y, { align: "right" });
    y += 5.5;
    doc.setTextColor(...grey);
    doc.text(`Cuota IVA ${r.rate}%`, tx, y);
    doc.setTextColor(...espresso);
    doc.text(eur(r.vat), W - M, y, { align: "right" });
    y += 7;
  }
  doc.setFillColor(...espresso);
  doc.roundedRect(tx - 4, y - 5, W - M - tx + 4, 13, 3, 3, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(255, 255, 255);
  doc.text("TOTAL", tx, y + 3.5);
  doc.setTextColor(...maiz);
  doc.text(eur(t.total), W - M - 3, y + 3.5, { align: "right" });

  y += 20;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(...espresso);
  const pm = { efectivo: "Efectivo", tarjeta: "Tarjeta", bizum: "Bizum", transferencia: "Transferencia" } as const;
  doc.text(`Estado: ${inv.status === "pagada" ? "Pagada" : "Pendiente de pago"}${inv.paymentMethod ? " · " + pm[inv.paymentMethod] : ""}`, M, y);
  if (inv.orderId) doc.text(`Encargo: ${inv.orderId}`, M, y + 5);

  // pie
  doc.setDrawColor(...naranja);
  doc.setLineWidth(0.6);
  doc.line(M, 276, W - M, 276);
  doc.setFontSize(8);
  doc.setTextColor(...grey);
  doc.text(`${s.name} · ${s.address}, ${s.city} · @${s.instagram}`, M, 282);
  doc.text("Gracias por elegir pan de barrio.", W - M, 282, { align: "right" });

  return doc;
}

export async function downloadInvoicePdf(inv: Invoice, s: BusinessSettings) {
  const doc = await buildInvoicePdf(inv, s);
  doc.save(`${inv.number}.pdf`);
}

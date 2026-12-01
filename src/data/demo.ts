import type { Customer, Invoice, Order, StockItem, StockMove, Supplier } from "@/types";
import { isoOffset } from "@/lib/dates";

/**
 * DATOS DE PRUEBA para el panel /admin.
 * Clientes, encargos, inventario y facturas son ficticios: sirven para ver
 * el panel funcionando. Las fechas se calculan desde "hoy" para que el
 * resumen siempre tenga encargos de hoy y de mañana.
 */

export function demoCustomers(): Customer[] {
  return [
    { id: "c1", name: "Lucía Pereira", phone: "600 000 001", instagram: "@lucia.demo", allergies: "Frutos secos", notes: "Prefiere recoger a primera hora.", createdAt: isoOffset(-120) },
    { id: "c2", name: "Diego Costas", phone: "600 000 002", email: "diego@ejemplo.com", notes: "Cliente habitual de cookies.", createdAt: isoOffset(-90) },
    { id: "c3", name: "Carmen Soto", phone: "600 000 003", allergies: "Lactosa (avisar)", createdAt: isoOffset(-60) },
    { id: "c4", name: "Andrés Iglesias", phone: "600 000 004", createdAt: isoOffset(-45) },
    { id: "c5", name: "Noa Fernández", phone: "600 000 005", instagram: "@noa.demo", notes: "Cumpleaños de su hija en diciembre.", createdAt: isoOffset(-30) },
    { id: "c6", name: "Bar O Recuncho (demo)", phone: "600 000 006", email: "pedidos@ejemplo.com", notes: "Pide factura completa.", createdAt: isoOffset(-200) },
  ];
}

export function demoOrders(): Order[] {
  const o = (
    id: string,
    customerId: string,
    day: number,
    status: Order["status"],
    lines: Order["lines"],
    extra: Partial<Order> = {},
  ): Order => ({
    id,
    customerId,
    createdAt: isoOffset(day - 3) + "T10:00:00",
    pickupDate: isoOffset(day),
    pickupTime: extra.pickupTime ?? "11:00",
    method: "tienda",
    status,
    lines,
    paid: status === "entregado",
    ...extra,
  });
  const ferrero = { productId: "tarta-ferrero", name: "Tarta Ferrero", sizeLabel: "22 cm", unitPrice: 30 };
  const cookie = { productId: "cookie-rebelde", name: "Cookie Rebelde", sizeLabel: "22 cm", unitPrice: 24 };
  const fresa = { productId: "nata-fresa", name: "Nata y fresa", sizeLabel: "22 cm", unitPrice: 38 };
  const blanca = { productId: "tarta-blanca", name: "Tarta blanca (nombre pendiente)", sizeLabel: "A consultar", unitPrice: null };
  return [
    o("E-1048", "c1", 0, "listo", [{ ...ferrero, qty: 1 }], { message: "Feliz cumple, Antía", pickupTime: "10:30" }),
    o("E-1049", "c3", 0, "obrador", [{ ...fresa, qty: 1 }], { notes: "Sin lactosa si es posible — confirmar", pickupTime: "13:00" }),
    o("E-1050", "c2", 0, "confirmado", [{ ...cookie, qty: 2 }], { pickupTime: "18:00" }),
    o("E-1051", "c5", 1, "confirmado", [{ ...blanca, qty: 1 }], { message: "Noa 6 años", pickupTime: "12:00" }),
    o("E-1052", "c4", 1, "nuevo", [{ ...ferrero, qty: 1 }, { ...cookie, qty: 1 }], { pickupTime: "17:30" }),
    o("E-1053", "c6", 2, "nuevo", [{ ...cookie, qty: 3 }], { pickupTime: "09:30" }),
    o("E-1054", "c1", 4, "confirmado", [{ ...fresa, qty: 1 }]),
    o("E-1055", "c2", 6, "nuevo", [{ ...ferrero, qty: 2 }]),
    o("E-1044", "c4", -1, "entregado", [{ ...cookie, qty: 1 }]),
    o("E-1045", "c6", -2, "entregado", [{ ...ferrero, qty: 2 }]),
    o("E-1046", "c3", -3, "entregado", [{ ...fresa, qty: 1 }]),
    o("E-1043", "c5", -4, "cancelado", [{ ...ferrero, qty: 1 }]),
    o("E-1042", "c2", -5, "entregado", [{ ...cookie, qty: 2 }]),
    o("E-1041", "c1", -6, "entregado", [{ ...fresa, qty: 1 }, { ...cookie, qty: 1 }]),
  ];
}

export function demoSuppliers(): Supplier[] {
  return [
    { id: "s1", name: "Harinas del Norte (demo)", contact: "Comercial", phone: "986 000 001", supplies: "Harinas de trigo, centeno y maíz" },
    { id: "s2", name: "Lácteos da Ría (demo)", phone: "986 000 002", supplies: "Nata, mantequilla, leche" },
    { id: "s3", name: "Huevos Camposa (demo)", phone: "986 000 003", supplies: "Huevos camperos" },
    { id: "s4", name: "Distribuciones Cacao (demo)", email: "pedidos@ejemplo.com", supplies: "Chocolate, cacao, avellana" },
  ];
}

export function demoStock(): StockItem[] {
  return [
    { id: "i1", kind: "ingrediente", name: "Harina de trigo", unit: "kg", qty: 42, min: 25, supplierId: "s1" },
    { id: "i2", kind: "ingrediente", name: "Harina de maíz (millo)", unit: "kg", qty: 8, min: 10, supplierId: "s1" },
    { id: "i3", kind: "ingrediente", name: "Mantequilla", unit: "kg", qty: 6, min: 5, supplierId: "s2" },
    { id: "i4", kind: "ingrediente", name: "Nata para montar", unit: "l", qty: 3, min: 6, supplierId: "s2" },
    { id: "i5", kind: "ingrediente", name: "Huevos", unit: "ud", qty: 180, min: 120, supplierId: "s3" },
    { id: "i6", kind: "ingrediente", name: "Chocolate de cobertura", unit: "kg", qty: 4, min: 3, supplierId: "s4" },
    { id: "i7", kind: "ingrediente", name: "Crema de avellana", unit: "kg", qty: 1.5, min: 2, supplierId: "s4" },
    { id: "i8", kind: "ingrediente", name: "Fresas", unit: "kg", qty: 2, min: 2, supplierId: undefined },
    { id: "t1", kind: "terminado", name: "Cookie Rebelde (tarta)", unit: "ud", qty: 2, min: 1, productId: "cookie-rebelde" },
    { id: "t2", kind: "terminado", name: "Cookies sueltas (ejemplo)", unit: "ud", qty: 6, min: 12 },
    { id: "t3", kind: "terminado", name: "Bases de bizcocho 22 cm", unit: "ud", qty: 5, min: 4 },
  ];
}

export function demoMoves(): StockMove[] {
  return [
    { id: "m1", itemId: "i1", type: "entrada", qty: 25, date: isoOffset(-2) + "T08:10:00", note: "Pedido semanal" },
    { id: "m2", itemId: "i4", type: "salida", qty: 4, date: isoOffset(-1) + "T09:30:00", note: "Tartas de nata" },
    { id: "m3", itemId: "i6", type: "salida", qty: 1.5, date: isoOffset(-1) + "T11:00:00", note: "Ferrero x2" },
    { id: "m4", itemId: "i5", type: "entrada", qty: 120, date: isoOffset(0) + "T07:45:00" },
  ];
}

export function demoInvoices(): Invoice[] {
  return [
    { id: "f1", number: "T2026-0031", type: "simplificada", date: isoOffset(-1), customerId: "c4", orderId: "E-1044", lines: [{ description: "Cookie Rebelde 22 cm", qty: 1, unitPrice: 24, vat: 10 }], status: "pagada", paymentMethod: "tarjeta" },
    { id: "f2", number: "F2026-0012", type: "completa", date: isoOffset(-2), customerId: "c6", customerName: "Bar O Recuncho (demo)", customerNif: "B00000000", customerAddress: "Rúa de Ejemplo 1, Vigo", orderId: "E-1045", lines: [{ description: "Tarta Ferrero 22 cm", qty: 2, unitPrice: 30, vat: 10 }], status: "pendiente", paymentMethod: "transferencia" },
    { id: "f3", number: "T2026-0030", type: "simplificada", date: isoOffset(-3), customerId: "c3", orderId: "E-1046", lines: [{ description: "Nata y fresa 22 cm", qty: 1, unitPrice: 38, vat: 10 }], status: "pagada", paymentMethod: "bizum" },
    { id: "f4", number: "T2026-0029", type: "simplificada", date: isoOffset(-5), customerId: "c2", orderId: "E-1042", lines: [{ description: "Cookie Rebelde 22 cm", qty: 2, unitPrice: 24, vat: 10 }], status: "pagada", paymentMethod: "efectivo" },
    { id: "f5", number: "T2026-0028", type: "simplificada", date: isoOffset(-6), customerId: "c1", orderId: "E-1041", lines: [{ description: "Nata y fresa 22 cm", qty: 1, unitPrice: 38, vat: 10 }, { description: "Cookie Rebelde 22 cm", qty: 1, unitPrice: 24, vat: 10 }], status: "pagada", paymentMethod: "tarjeta" },
  ];
}

/** Ventas de mostrador de prueba (€ por día, últimos 7 días, hoy al final). */
export function demoCounterSales(): number[] {
  return [186, 142, 210, 168, 254, 312, 128];
}

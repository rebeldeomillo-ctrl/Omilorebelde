/**
 * Tipos del negocio. Son el "contrato" entre la web y el futuro backend:
 * cuando exista la API, debe devolver objetos con esta misma forma.
 */

export type CategoryId = "tartas" | "pan" | "cookies" | "salado";

export interface Category {
  id: CategoryId;
  name: string;
  tagline: string;
}

export const ALLERGENS = [
  "Gluten",
  "Huevo",
  "Leche",
  "Frutos de cáscara",
  "Cacahuete",
  "Soja",
  "Sésamo",
  "Pescado",
  "Crustáceos",
  "Moluscos",
  "Apio",
  "Mostaza",
  "Sulfitos",
  "Altramuces",
] as const;
export type Allergen = (typeof ALLERGENS)[number];

export interface ProductSize {
  id: string;
  label: string; // "22 cm"
  /** null = precio a consultar / próximamente */
  price: number | null;
  servings?: string; // "Consultar"
}

export interface Product {
  id: string;
  name: string;
  category: CategoryId;
  /** true = producto de EJEMPLO (no real todavía) */
  isExample: boolean;
  description: string;
  image: string; // ruta en /public o dataURL (subida local)
  /** Imagen ligera para la tienda 3D */
  image3d?: string;
  sizes: ProductSize[];
  /** Texto cuando no hay precio: "Precio a consultar", "Próximamente" */
  priceNote?: string;
  servings?: string;
  allergens: Allergen[];
  /** Tipo de IVA en % (4 pan común, 10 resto de alimentación). Revisar con gestoría. */
  vat: number;
  visible: boolean;
  featured?: boolean;
  orderable: boolean; // se puede encargar desde la web
  sort: number;
}

export type OrderStatus =
  | "nuevo"
  | "confirmado"
  | "obrador"
  | "listo"
  | "entregado"
  | "cancelado";

export interface OrderLine {
  productId: string;
  name: string;
  sizeId?: string;
  sizeLabel?: string;
  qty: number;
  unitPrice: number | null;
  note?: string;
}

export interface Order {
  id: string; // "E-1042"
  customerId: string;
  createdAt: string; // ISO
  pickupDate: string; // YYYY-MM-DD
  pickupTime?: string; // "11:30"
  method: "tienda" | "domicilio";
  status: OrderStatus;
  lines: OrderLine[];
  message?: string; // texto en la tarta
  notes?: string;
  paid: boolean;
}

export interface Customer {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  instagram?: string;
  allergies?: string;
  notes?: string;
  createdAt: string;
}

export type StockKind = "ingrediente" | "terminado";

export interface StockItem {
  id: string;
  kind: StockKind;
  name: string;
  unit: string; // kg, l, ud
  qty: number;
  min: number;
  supplierId?: string;
  productId?: string;
}

export interface StockMove {
  id: string;
  itemId: string;
  type: "entrada" | "salida";
  qty: number;
  date: string; // ISO
  note?: string;
}

export interface Supplier {
  id: string;
  name: string;
  contact?: string;
  phone?: string;
  email?: string;
  supplies: string;
}

export type InvoiceType = "simplificada" | "completa";
export type InvoiceStatus = "pagada" | "pendiente";

export interface InvoiceLine {
  description: string;
  qty: number;
  unitPrice: number; // precio con IVA incluido
  vat: number; // %
}

export interface Invoice {
  id: string;
  number: string; // "F2026-0001" / "T2026-0001"
  type: InvoiceType;
  date: string; // YYYY-MM-DD
  customerId?: string;
  /** Datos fiscales del cliente (solo factura completa) */
  customerName?: string;
  customerNif?: string;
  customerAddress?: string;
  orderId?: string;
  lines: InvoiceLine[];
  status: InvoiceStatus;
  paymentMethod?: "efectivo" | "tarjeta" | "bizum" | "transferencia";
}

export interface OpeningDay {
  day: string; // "Lunes"
  open: boolean;
  hours: string; // "Pendiente" o "8:00–14:00"
}

export interface BusinessSettings {
  name: string;
  owner: string;
  legalName: string;
  nif: string;
  address: string;
  neighbourhood: string;
  city: string;
  postalCode: string;
  phone: string;
  email: string;
  instagram: string;
  hours: OpeningDay[];
  hoursConfirmed: boolean;
  leadTimeHours: number;
  pickupMethods: { tienda: boolean; domicilio: boolean };
  invoiceSeries: { completa: string; simplificada: string };
}

export interface CartLine {
  key: string; // productId + size
  productId: string;
  name: string;
  image: string;
  sizeId?: string;
  sizeLabel?: string;
  unitPrice: number | null;
  qty: number;
}

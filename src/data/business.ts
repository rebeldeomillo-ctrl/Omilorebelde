import type { BusinessSettings } from "@/types";

/** Datos del negocio. Lo marcado "Pendiente" lo confirma Marta. */
export const BUSINESS: BusinessSettings = {
  name: "O Millo Rebelde",
  owner: "Marta Alonso Fernández",
  legalName: "Marta Alonso Fernández",
  nif: "Pendiente",
  address: "Calle José Antela Conde 7, bajo",
  neighbourhood: "O Calvario",
  city: "Vigo",
  postalCode: "Pendiente",
  phone: "Pendiente",
  email: "Pendiente",
  instagram: "o_millo_rebelde",
  hours: ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"].map((day) => ({
    day,
    open: true,
    hours: "Pendiente",
  })),
  hoursConfirmed: false,
  leadTimeHours: 48,
  pickupMethods: { tienda: true, domicilio: false },
  invoiceSeries: { completa: "F", simplificada: "T" },
};

export const INSTAGRAM_URL = `https://www.instagram.com/${BUSINESS.instagram}/`;
export const MAPS_URL =
  "https://www.google.com/maps/search/?api=1&query=" +
  encodeURIComponent("Calle José Antela Conde 7, Vigo");

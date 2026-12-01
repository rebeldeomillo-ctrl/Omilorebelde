import type { Category, Product } from "@/types";

/**
 * ÚNICA LISTA DE PRODUCTOS.
 * - isExample: false → producto REAL de O Millo Rebelde.
 * - isExample: true  → producto de EJEMPLO (se muestra con la etiqueta "Ejemplo"
 *   y precio "Próximamente"). Sustituir por los reales cuando Marta los confirme.
 * - price: null → no hay precio publicado.
 * - allergens: vacío = "pendiente de confirmar" (lo rellena Marta desde /admin).
 */

export const CATEGORIES: Category[] = [
  { id: "tartas", name: "Tartas", tagline: "Por encargo, con 48 h" },
  { id: "pan", name: "Pan", tagline: "Artesano, de mostrador" },
  { id: "cookies", name: "Cookies", tagline: "Grandes y sin complejos" },
  { id: "salado", name: "Salado", tagline: "Empanadas y bocados" },
];

const EX = "Próximamente";

export const PRODUCTS: Product[] = [
  // ───────── TARTAS REALES ─────────
  {
    id: "tarta-ferrero",
    name: "Tarta Ferrero",
    category: "tartas",
    isExample: false,
    description:
      "Crema de chocolate con avellana, rosetas de crema y bombones. La que más se pide.",
    image: "/img/p/tarta_ferrero.webp",
    image3d: "/img/3d/tarta_ferrero.webp",
    sizes: [{ id: "22", label: "22 cm", price: 30, servings: "Consultar" }],
    servings: "Consultar",
    allergens: [],
    vat: 10,
    visible: true,
    featured: true,
    orderable: true,
    sort: 1,
  },
  {
    id: "cookie-rebelde",
    name: "Cookie Rebelde",
    category: "tartas",
    isExample: false,
    description:
      "Nuestra tarta-cookie: base de galleta gigante coronada con chocolate y galletas.",
    image: "/img/p/cookie_rebelde.webp",
    image3d: "/img/3d/cookie_rebelde.webp",
    sizes: [{ id: "22", label: "22 cm", price: 24, servings: "Consultar" }],
    servings: "Consultar",
    allergens: [],
    vat: 10,
    visible: true,
    featured: true,
    orderable: true,
    sort: 2,
  },
  {
    id: "nata-fresa",
    name: "Fresa y nata con bizcocho de chocolate",
    category: "tartas",
    isExample: false,
    description: "Bizcocho de chocolate, nata montada y fresas. Clásica, pero a nuestra manera.",
    image: "/img/p/nata_fresa.webp",
    image3d: "/img/3d/nata_fresa.webp",
    sizes: [{ id: "22", label: "22 cm", price: 38, servings: "Consultar" }],
    servings: "Consultar",
    allergens: [],
    vat: 10,
    visible: true,
    featured: true,
    orderable: true,
    sort: 3,
  },
  {
    id: "tarta-blanca",
    name: "Red Velvet",
    category: "tartas",
    isExample: false,
    description: "Bizcocho red velvet con crema de queso y corona de migas rojas.",
    image: "/img/p/tarta_blanca.webp",
    image3d: "/img/3d/tarta_blanca.webp",
    sizes: [{ id: "22", label: "22 cm", price: 30, servings: "Consultar" }],
    servings: "Consultar",
    allergens: [],
    vat: 10,
    visible: true,
    featured: true,
    orderable: true,
    sort: 4,
  },
  {
    id: "novedad-diciembre",
    name: "Novedad de diciembre",
    category: "tartas",
    isExample: false,
    description: "La tarta del mes: crema roja intensa sobre base de galleta. Solo en diciembre.",
    image: "/img/p/tarta_novedad_dic.webp",
    image3d: "/img/3d/tarta_novedad_dic.webp",
    sizes: [{ id: "consultar", label: "Tamaño a consultar", price: null, servings: "Consultar" }],
    priceNote: "Precio a consultar",
    servings: "Consultar",
    allergens: [],
    vat: 10,
    visible: true,
    featured: true,
    orderable: true,
    sort: 5,
  },

  // ───────── PAN (REAL) ─────────
  pan("pan-trigo", "Pan de trigo", "pan_trigo", 3.6, 10, "Hogaza de trigo de corteza crujiente.", 4),
  pan("pan-integral", "Barra integral", "pan_integral", 1.25, 11, "Barra de harina integral.", 4),
  pan("pan-integral-sin-sal", "Barra integral sin sal", "pan_integral", 1.25, 12, "La barra integral, sin sal añadida.", 4),
  pan("pan-artesano", "Barra artesana", "pan_artesano", 1.25, 13, "Nuestra barra de siempre, hecha a mano.", 4),
  pan("pan-remolacha", "Pan de remolacha y amapola", "pan_remolacha", 5.5, 14, "Miga rosada de remolacha con semillas de amapola.", 10),
  pan("pan-aleman", "Pan alemán", "pan_aleman", 6, 15, "Pan denso de estilo alemán, de miga oscura.", 10),

  // ───────── COOKIES (EJEMPLO) ─────────
  ex("ck-choco", "Cookie de chocolate", "cookies", "ck_choco", 20, "Trozos de chocolate y centro tierno."),
  ex("ck-doble", "Cookie doble chocolate", "cookies", "ck_doble", 21, "Masa de cacao con chocolate negro."),
  ex("ck-frutos", "Cookie de frutos rojos", "cookies", "ck_frutos", 22, "Chocolate blanco y frutos rojos."),
  ex("ck-pistacho", "Cookie de pistacho", "cookies", "ck_pistacho", 23, "Crema y pistacho picado por encima."),

  // ───────── SALADO (REAL) ─────────
  {
    id: "empanada",
    name: "Empanada gallega",
    category: "salado",
    isExample: false,
    description: "Empanada de unos 750 g. Elige relleno: atún, carne o bacalao con pasas.",
    image: "/img/p/sal_atun.webp",
    image3d: "/img/3d/sal_atun.webp",
    sizes: [
      { id: "atun", label: "Atún · ~750 g", price: 12 },
      { id: "carne", label: "Carne · ~750 g", price: 12 },
      { id: "bacalao", label: "Bacalao con pasas · ~750 g", price: 12 },
    ],
    allergens: [],
    vat: 10,
    visible: true,
    featured: false,
    orderable: true,
    sort: 30,
  },
];

function pan(id: string, name: string, img: string, price: number, sort: number, description: string, vat: number): Product {
  return {
    id,
    name,
    category: "pan",
    isExample: false,
    description,
    image: `/img/p/${img}.webp`,
    image3d: `/img/3d/${img}.webp`,
    sizes: [{ id: "u", label: "Unidad", price }],
    allergens: [],
    vat,
    visible: true,
    orderable: true,
    sort,
  };
}

function ex(
  id: string,
  name: string,
  category: Product["category"],
  img: string,
  sort: number,
  description: string,
): Product {
  return {
    id,
    name,
    category,
    isExample: true,
    description,
    image: `/img/p/${img}.webp`,
    image3d: `/img/3d/${img}.webp`,
    sizes: [{ id: "u", label: category === "tartas" ? "Tamaño a definir" : "Unidad", price: null }],
    priceNote: EX,
    allergens: [],
    vat: category === "pan" ? 4 : 10,
    visible: true,
    orderable: false,
    sort,
  };
}

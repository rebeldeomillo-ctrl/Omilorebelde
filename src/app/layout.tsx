import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import "./globals.css";

const SITE = "https://omillorebelde.com";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: {
    default: "O Millo Rebelde · Panadería y pastelería artesanal en Vigo · Tartas por encargo",
    template: "%s · O Millo Rebelde · Vigo",
  },
  description:
    "Panadería y pastelería artesanal en Vigo (O Calvario). Tartas por encargo, pan artesano y empanada gallega. Encarga online con 48 h y recoge en José Antela Conde 7.",
  keywords: ["panadería Vigo", "pastelería Vigo", "tartas por encargo Vigo", "pan artesano Vigo", "empanada gallega Vigo", "tartas de cumpleaños Vigo", "panadería Calvario Vigo"],
  alternates: { canonical: "/" },
  robots: { index: true, follow: true },
  openGraph: {
    title: "O Millo Rebelde · Panadería y pastelería artesanal en Vigo",
    description: "Tartas por encargo, pan artesano y empanada gallega en O Calvario, Vigo. Encarga online y recoge en tienda.",
    url: SITE,
    siteName: "O Millo Rebelde",
    locale: "es_ES",
    type: "website",
    images: ["/img/p/tarta_ferrero.webp"],
  },
  icons: { icon: "/icon.svg" },
};

/** Ficha de negocio local para Google (datos estructurados). Solo datos confirmados. */
const LOCAL_BUSINESS = {
  "@context": "https://schema.org",
  "@type": "Bakery",
  name: "O Millo Rebelde",
  url: SITE,
  image: SITE + "/img/p/tarta_ferrero.webp",
  description: "Panadería y pastelería artesanal en Vigo. Tartas por encargo, pan artesano y empanada gallega.",
  servesCuisine: ["Panadería", "Pastelería", "Repostería"],
  priceRange: "€",
  address: {
    "@type": "PostalAddress",
    streetAddress: "Calle José Antela Conde 7, bajo",
    addressLocality: "Vigo",
    addressRegion: "Pontevedra",
    postalCode: "36205",
    addressCountry: "ES",
  },
  areaServed: "Vigo",
  sameAs: ["https://www.instagram.com/o_millo_rebelde/"],
  potentialAction: { "@type": "OrderAction", target: SITE + "/encargar" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#161314",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(LOCAL_BUSINESS) }} />
        {children}
      </body>
    </html>
  );
}

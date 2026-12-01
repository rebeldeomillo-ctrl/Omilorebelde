import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://omillo-rebelde-web.vercel.app"),
  title: {
    default: "O Millo Rebelde · Panadería artesanal y tartas por encargo · Vigo",
    template: "%s · O Millo Rebelde",
  },
  description:
    "Panadería artesanal y tartas por encargo en O Calvario, Vigo. Encarga tu tarta con 48 h de antelación y recógela en Calle José Antela Conde 7.",
  openGraph: {
    title: "O Millo Rebelde",
    description: "Panadería artesanal · Tartas por encargo · O Calvario, Vigo",
    locale: "es_ES",
    type: "website",
    images: ["/img/p/tarta_ferrero.webp"],
  },
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#2a1a1f",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}

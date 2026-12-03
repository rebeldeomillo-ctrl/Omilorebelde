import type { NextConfig } from "next";

/** Enlaces cortos para Instagram: llevan la etiqueta de origen para que el panel sepa de dónde viene cada pedido. */
const ig = (content: string) => `utm_source=instagram&utm_campaign=perfil&utm_content=${content}`;

const nextConfig: NextConfig = {
  images: { formats: ["image/avif", "image/webp"] },
  poweredByHeader: false,
  async redirects() {
    return [
      { source: "/ig", destination: `/la-malcriada?${ig("bio")}`, permanent: false },
      { source: "/ig/historia", destination: `/la-malcriada?${ig("historia")}`, permanent: false },
      { source: "/ig/tienda", destination: `/tienda?${ig("bio_tienda")}`, permanent: false },
    ];
  },
};

export default nextConfig;

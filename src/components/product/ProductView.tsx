import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Clock, MapPin, Truck, ShieldCheck } from "lucide-react";
import type { Product } from "@/types";
import { formatEUR } from "@/lib/format";
import { DELIVERY_FEE } from "@/lib/shop";
import { productPath } from "@/lib/slug";
import { Footer } from "@/components/site/Footer";
import { ViewPing } from "./ViewPing";
import { ReadyBy } from "./ReadyBy";
import { BUSINESS } from "@/data/business";

const SITE = "https://omillorebelde.com";
const eur = (n: number) => formatEUR(n).replace(",00", "");
const CAT: Record<string, string> = { tartas: "Tarta por encargo", pan: "Pan artesano", cookies: "Cookies", salado: "Empanada gallega" };

export function productMeta(p: Product) {
  const price = p.sizes.find((s) => s.price != null)?.price;
  const title = `${p.name}${price != null ? ` · ${eur(price)}` : ""} · ${CAT[p.category]} en Vigo`;
  const description = `${p.description} Encárgala online con 48 h: recogida en José Antela Conde 7 (O Calvario) o a domicilio en Vigo por ${DELIVERY_FEE} €.`;
  const img = p.image.startsWith("/") ? SITE + p.image : undefined;
  return { title, description, alternates: { canonical: productPath(p) }, openGraph: { title, description, url: SITE + productPath(p), images: img ? [img] : undefined } };
}

export function ProductView({ p, others, kicker }: { p: Product; others: Product[]; kicker?: string }) {
  const priced = p.sizes.filter((s) => s.price != null);
  const price = priced[0]?.price ?? null;
  const canBuy = p.orderable && price != null;
  const ld = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    description: p.description,
    image: p.image.startsWith("/") ? SITE + p.image : undefined,
    brand: { "@type": "Brand", name: "O Millo Rebelde" },
    category: CAT[p.category],
    ...(price != null
      ? { offers: { "@type": "Offer", price: price.toFixed(2), priceCurrency: "EUR", availability: "https://schema.org/PreOrder", url: SITE + productPath(p), areaServed: "Vigo" } }
      : {}),
  };
  return (
    <main>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <ViewPing id={p.id} name={p.name} value={price ?? 0} />
      <section className="pp wrap">
        <div className="pp-media">
          <span className="pp-glow" aria-hidden />
          <Image src={p.image} alt={`${p.name}, ${CAT[p.category].toLowerCase()} de O Millo Rebelde en Vigo`} width={900} height={900} priority sizes="(max-width: 860px) 92vw, 46vw" />
        </div>
        <div className="pp-info">
          <p className="hero-kicker">
            <span className="dot" /> {kicker ?? `${CAT[p.category]} · Hecha en Vigo`}
          </p>
          <h1 className="pp-title">{p.name}</h1>
          <p className="pp-desc">{p.description}</p>

          {priced.length > 0 ? (
            <ul className="pp-sizes">
              {priced.map((s) => (
                <li key={s.id}>
                  <span>
                    <b>{s.label}</b>
                    {s.servings && s.servings !== "Consultar" ? <small>{s.servings}</small> : null}
                  </span>
                  <em>{eur(s.price!)}</em>
                </li>
              ))}
            </ul>
          ) : (
            <p className="pp-note">{p.priceNote ?? "Precio a consultar"}</p>
          )}

          <div className="pp-ctas">
            {canBuy ? (
              <Link href={`/encargar?p=${p.id}`} className="btn">
                Encargar · {eur(price!)} <ArrowRight />
              </Link>
            ) : (
              <a href="https://www.instagram.com/o_millo_rebelde/" target="_blank" rel="noreferrer" className="btn">
                Preguntar a Marta <ArrowRight />
              </a>
            )}
            <Link href="/carta" className="btn btn-ghost-dark">
              Ver toda la carta
            </Link>
          </div>
          {canBuy && <ReadyBy leadHours={BUSINESS.leadTimeHours} />}
          <p className="pp-fine">Precio final, IVA incluido. Pago seguro con tarjeta.</p>

          <ul className="pp-facts">
            <li>
              <Clock />
              <span>
                <b>Lista en 48 h</b>La hacemos para ti cuando la pides.
              </span>
            </li>
            <li>
              <MapPin />
              <span>
                <b>Recogida gratis</b>José Antela Conde 7, O Calvario.
              </span>
            </li>
            <li>
              <Truck />
              <span>
                <b>A domicilio por {DELIVERY_FEE} €</b>En cualquier punto de Vigo.
              </span>
            </li>
            <li>
              <ShieldCheck />
              <span>
                <b>Alérgenos</b>
                {p.allergens.length ? p.allergens.join(", ") : "Pregúntanos antes de pedir."}
              </span>
            </li>
          </ul>
        </div>
      </section>

      {others.length > 0 && (
        <section className="pp-more wrap">
          <h2 className="sec-title">
            También <span className="hl">te va a apetecer</span>
          </h2>
          <div className="pp-more-grid">
            {others.map((o) => {
              const op = o.sizes.find((s) => s.price != null)?.price;
              return (
                <Link key={o.id} href={productPath(o)} className="pp-mini">
                  <Image src={o.image} alt="" width={300} height={300} sizes="(max-width: 760px) 44vw, 20vw" />
                  <b>{o.name}</b>
                  <span>{op != null ? eur(op) : "A consultar"}</span>
                </Link>
              );
            })}
          </div>
        </section>
      )}
      <Footer />
    </main>
  );
}

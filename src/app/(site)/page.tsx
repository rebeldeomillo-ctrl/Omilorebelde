import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ArrowUpRight, MapPin, Clock, Instagram, Box } from "lucide-react";
import { getProducts } from "@/services/catalogServer";
export const revalidate = 60;
import { BUSINESS, INSTAGRAM_URL, MAPS_URL } from "@/data/business";
import { Ring } from "@/components/site/Wordmark";
import { formatEUR } from "@/lib/format";
import { DELIVERY_FEE } from "@/lib/shop";
import { Footer } from "@/components/site/Footer";
import { HeroArt } from "@/components/home/HeroArt";
import { FeaturedTartas } from "@/components/home/FeaturedTartas";

export default async function Home() {
  const products = await getProducts();
  const tartas = products.filter((p) => p.category === "tartas" && !p.isExample);
  const byCat = (c: string) => products.find((p) => p.category === c);
  const eur = (n: number) => formatEUR(n).replace(",00", "");
  /** Precio más bajo de una categoría, para hablar con cifras reales y no con adjetivos. */
  const from = (c: string) => {
    const v = products.filter((p) => p.category === c && !p.isExample).flatMap((p) => p.sizes.map((x) => x.price)).filter((x): x is number => x != null);
    return v.length ? eur(Math.min(...v)) : null;
  };
  const names = (c: string, n: number) => products.filter((p) => p.category === c && !p.isExample).slice(0, n).map((p) => p.name);
  const envio = eur(DELIVERY_FEE);
  const malcriada = products.find((p) => p.id === "novedad-diciembre")?.sizes[0]?.price ?? null;

  return (
    <main>
      {/* ───────── HERO ───────── */}
      <section className="hero">
        <div className="hero-bg" aria-hidden>
          <span className="blob b1" />
          <span className="blob b2" />
          <span className="blob b3" />
        </div>
        <div className="hero-inner wrap">
          <p className="hero-kicker rv">
            <span className="dot" /> Novedad de diciembre · Hecha en Vigo
          </p>
          <h1 className="hero-logo hero-cta-title">
            <span className="hl1">
              <span className="word">Llega</span>
            </span>
            <span className="hl2">
              <span className="word">La Malcriada</span>
            </span>
          </h1>
          <HeroArt />
          <div className="hero-foot">
            <p className="hero-lead rv">
              Borde de galleta, corona de crema y <b className="hl-maiz">corazón red velvet</b>. La tarta de la que va a
              hablar todo Vigo estas fiestas. Encárgala hoy y recógela en el Calvario, o <b className="hl-maiz">te la llevamos a casa</b>.
            </p>
            <div className="hero-ctas rv">
              <Link href="/encargar?p=novedad-diciembre" className="btn">
                Encargar La Malcriada{malcriada != null ? ` · ${eur(malcriada)}` : ""} <ArrowRight />
              </Link>
              <Link href="/tienda" className="btn btn-glass">
                <Box /> Ver la tienda
              </Link>
            </div>
          </div>
          <ul className="hero-facts rv" aria-label="Cómo funciona">
            <li>
              <b>Lista en 48 h</b>
              <span>la hacemos a mano para ti, no hay stock</span>
            </li>
            <li>
              <b>Recogida o a domicilio</b>
              <span>en José Antela Conde 7 o en tu casa por {envio}</span>
            </li>
            <li>
              <b>Pago seguro</b>
              <span>con tarjeta, en un minuto</span>
            </li>
          </ul>
        </div>

      </section>

      {/* ───────── CINTA ───────── */}
      <div className="marquee-clip" aria-hidden><div className="marquee">
        <div className="marquee-track">
          {Array.from({ length: 2 }).map((_, k) => (
            <span key={k}>
              Tartas desde {from("tartas")} <i /> Lista en 48 h <i /> Pan desde {from("pan")} <i /> A domicilio en Vigo por {envio} <i /> José Antela Conde 7 <i />
              Tartas desde {from("tartas")} <i /> Lista en 48 h <i /> Pan desde {from("pan")} <i /> A domicilio en Vigo por {envio} <i /> José Antela Conde 7 <i />
            </span>
          ))}
        </div>
      </div></div>

      {/* ───────── MANIFIESTO ───────── */}
      <section className="manifesto wrap">
        <p className="eyebrow rv">01 — Quiénes somos</p>
        <h2 className="manifesto-title rv">
          Aquí no hay tartas esperando en una vitrina. <span className="hl">La tuya se hace cuando la pides</span>: Marta, en
          el Calvario, <span className="mark">a mano y en 48 h</span>.
        </h2>
        <div className="pillars">
          {[
            { n: "Tartas", t: `desde ${from("tartas")}`, d: `${names("tartas", 3).join(", ")}… Con el nombre que quieras escrito encima.` },
            { n: "Pan", t: `desde ${from("pan")}`, d: "De trigo, integral, de remolacha y amapola, alemán… Resérvalo y te lo guardamos." },
            { n: "Empanada", t: from("salado") ?? "gallega", d: "De atún, de carne o de bacalao. Entera, para llevar a la mesa." },
          ].map((x, i) => (
            <article key={x.n} className="pillar rv" style={{ transitionDelay: `${i * 90}ms` }}>
              <span className="pillar-n">0{i + 1}</span>
              <h3>
                {x.n} <span>{x.t}</span>
              </h3>
              <p>{x.d}</p>
            </article>
          ))}
        </div>
      </section>

      {/* ───────── TARTAS DESTACADAS ───────── */}
      <section className="featured">
        <div className="wrap">
          <div className="sec-head">
            <div>
              <p className="eyebrow rv">02 — La carta</p>
              <h2 className="sec-title rv">
                Elige la tuya, <span className="hl">desde {from("tartas")}</span>
              </h2>
            </div>
            <Link href="/carta" className="link-arrow rv">
              Ver toda la carta <ArrowRight size={18} />
            </Link>
          </div>
          <FeaturedTartas products={tartas} />
        </div>
      </section>

      {/* ───────── TIENDA 3D ───────── */}
      <section className="teaser">
        <div className="teaser-bg" aria-hidden />
        <div className="wrap teaser-inner">
          <div className="teaser-copy">
            <p className="eyebrow eyebrow-light rv">03 — La tienda</p>
            <h2 className="sec-title rv">
              Pasea por la tienda <span className="hl-maiz">desde el sofá</span>
            </h2>
            <p className="teaser-lead rv">
              Las mismas baldas que verás en José Antela Conde 7: tartas, pan y empanadas. Toca lo que te apetezca y va
              directo a tu pedido.
            </p>
            <Link href="/tienda" className="btn btn-maiz rv">
              <Box /> Abrir la tienda
            </Link>
          </div>
          <div className="teaser-shelf rv" aria-hidden>
            <div className="teaser-items">
              {tartas.slice(0, 4).map((p, i) => (
                <div key={p.id} className="teaser-item" style={{ animationDelay: `${i * 0.6}s` }}>
                  <Image src={p.image} alt="" width={260} height={300} sizes="(max-width: 760px) 26vw, 14vw" />
                </div>
              ))}
            </div>
            <div className="teaser-board" />
          </div>
        </div>
      </section>

      {/* ───────── CÓMO ENCARGAR ───────── */}
      <section className="how wrap">
        <p className="eyebrow rv">04 — Encargos</p>
        <h2 className="sec-title rv">
          Pídela hoy, <span className="hl">cómela pasado mañana</span>
        </h2>
        <ol className="how-steps">
          {[
            ["Elige", "la tarta. El precio que ves es el final, con IVA."],
            ["Escribe", "el nombre o la frase que va encima."],
            ["Paga", "con tarjeta en un minuto y te llega el recibo."],
            ["Recoge", `en José Antela Conde 7, o te la llevamos por ${envio}.`],
          ].map(([t, d], i) => (
            <li key={t} className="rv" style={{ transitionDelay: `${i * 80}ms` }}>
              <span className="how-n">{i + 1}</span>
              <b>{t}</b> {d}
            </li>
          ))}
        </ol>
        <Link href="/encargar" className="btn btn-dark rv">
          Empezar encargo <ArrowRight />
        </Link>
      </section>

      {/* ───────── CATEGORÍAS ───────── */}
      <section className="cats wrap">
        {(["pan", "cookies", "salado"] as const).filter((c) => byCat(c)).map((c, i) => {
          const p = byCat(c);
          const label = { pan: "Pan", cookies: "Cookies", salado: "Salado" }[c];
          return (
            <Link key={c} href={`/carta#${c}`} className={`cat-tile cat-${c} rv`} style={{ transitionDelay: `${i * 80}ms` }}>
              <div>
                <h3>{label}</h3>
                <span className="cat-sub">{{ pan: `Desde ${from("pan")}`, cookies: "Muy pronto", salado: `Empanada · ${from("salado")}` }[c]}</span>
              </div>
              {p && <Image src={p.image} alt="" width={420} height={360} sizes="(max-width: 760px) 60vw, 26vw" />}
              <span className="cat-arrow">
                <ArrowUpRight />
              </span>
            </Link>
          );
        })}
      </section>

      {/* ───────── EL LOCAL ───────── */}
      <section className="local" id="local">
        <div className="wrap local-grid">
          <div className="local-card rv" aria-hidden>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/img/logo-full.webp" alt="" width={1230} height={687} loading="lazy" />
            <span>Calle José Antela Conde 7 · O Calvario</span>
          </div>
          <div className="local-copy">
            <p className="eyebrow rv">05 — El local</p>
            <h2 className="sec-title rv">
              Ven a por el pan, <span className="hl">vuelve por la tarta</span>
            </h2>
            <ul className="local-facts">
              <li className="rv">
                <MapPin />
                <div>
                  <b>{BUSINESS.address}</b>
                  <span>
                    {BUSINESS.neighbourhood}, {BUSINESS.city}
                  </span>
                </div>
              </li>
              <li className="rv">
                <Clock />
                <div>
                  <b>Horario por confirmar</b>
                  <span>Lo publicaremos aquí muy pronto</span>
                </div>
              </li>
            </ul>
            <a href={MAPS_URL} target="_blank" rel="noreferrer" className="btn btn-dark rv">
              Cómo llegar <ArrowUpRight />
            </a>
          </div>
        </div>
      </section>

      {/* ───────── CONTACTO ───────── */}
      <section className="contact wrap" id="contacto">
        <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer" className="ig-banner rv">
          <div>
            <p className="eyebrow">06 — Contacto</p>
            <h2>
              ¿Una tarta que <b>no está en la carta</b>?
            </h2>
            <p>Cuéntale a Marta por Instagram el sabor, para cuántos sois y la fecha. Te responde con el precio.</p>
          </div>
          <span className="ig-handle">
            <Instagram /> @{BUSINESS.instagram} <ArrowUpRight />
          </span>
        </a>
      </section>

      <Footer />
    </main>
  );
}

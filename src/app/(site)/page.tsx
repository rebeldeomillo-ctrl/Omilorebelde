import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ArrowUpRight, MapPin, Clock, Instagram, Box } from "lucide-react";
import { getProducts } from "@/services/catalogServer";
export const revalidate = 60;
import { BUSINESS, INSTAGRAM_URL, MAPS_URL } from "@/data/business";
import { Ring } from "@/components/site/Wordmark";
import { Footer } from "@/components/site/Footer";
import { HeroArt } from "@/components/home/HeroArt";
import { FeaturedTartas } from "@/components/home/FeaturedTartas";

export default async function Home() {
  const products = await getProducts();
  const tartas = products.filter((p) => p.category === "tartas" && !p.isExample);
  const byCat = (c: string) => products.find((p) => p.category === c);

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
                Encargar La Malcriada <ArrowRight />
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
              <span>en el Calvario (José Antela Conde 7) o en tu casa</span>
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
              Hecho a mano <i /> Tartas por encargo <i /> Pan artesanal <i /> O Calvario, Vigo <i /> Millo rebelde <i />
              Hecho a mano <i /> Tartas por encargo <i /> Pan artesanal <i /> O Calvario, Vigo <i /> Millo rebelde <i />
            </span>
          ))}
        </div>
      </div></div>

      {/* ───────── MANIFIESTO ───────── */}
      <section className="manifesto wrap">
        <p className="eyebrow rv">01 — Quiénes somos</p>
        <h2 className="manifesto-title rv">
          Un obrador de barrio con <span className="hl">alma rebelde</span>: <span className="mark">hecho a mano</span>, sin
          atajos y con nombre propio.
        </h2>
        <div className="pillars">
          {[
            { n: "Pan", t: "Artesanal", d: "Pan de obrador, hecho a mano en el barrio." },
            { n: "Tartas", t: "Por encargo", d: "Elige, reserva con 48 h y pásate a recogerla." },
            { n: "Millo", t: "De aquí", d: "«Millo» es maíz en gallego. Somos de O Calvario." },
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
                Las tartas que <span className="hl">más se piden</span>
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
              Entra en la tienda <span className="hl-maiz">sin salir de casa</span>
            </h2>
            <p className="teaser-lead rv">
              Recorre la balda de tartas y las paredes de pan, cookies y salado. Toca un producto, mira la ficha y añádelo a tu
              pedido.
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
          Tu tarta en <span className="hl">4 pasos</span>
        </h2>
        <ol className="how-steps">
          {[
            ["Elige", "tu tarta en la carta o en la tienda."],
            ["Ajusta", "tamaño, cantidad y el texto si lo quieres."],
            ["Reserva", "el día de recogida, con 48 h de antelación."],
            ["Recoge", "en el local cuando Marta te lo confirme."],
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
                <span className="cat-sub">{{ pan: "Artesano, de cada día", cookies: "Muy pronto en la web", salado: "Empanada gallega" }[c]}</span>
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
              Te esperamos en <span className="hl">O Calvario</span>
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
              Escríbenos por <b>Instagram</b>
            </h2>
            <p>Dudas, tartas personalizadas o encargos grandes: hablamos por mensaje directo.</p>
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

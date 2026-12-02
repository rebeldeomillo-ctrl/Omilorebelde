import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { BUSINESS, INSTAGRAM_URL, MAPS_URL } from "@/data/business";

export function Footer() {
  return (
    <footer className="s-footer">
      <div className="s-footer-grid wrap">
        <div>
          <p className="eyebrow">Dónde</p>
          <a href={MAPS_URL} target="_blank" rel="noreferrer" className="s-footer-link">
            {BUSINESS.address}
            <br />
            {BUSINESS.neighbourhood}, {BUSINESS.city} <ArrowUpRight size={15} />
          </a>
        </div>
        <div>
          <p className="eyebrow">Cuándo</p>
          <p>Horario por confirmar</p>
          <p className="muted">Encargos con 48 h de antelación</p>
        </div>
        <div>
          <p className="eyebrow">Síguenos</p>
          <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer" className="s-footer-link">
            @{BUSINESS.instagram} <ArrowUpRight size={15} />
          </a>
        </div>
        <nav className="s-footer-nav" aria-label="Pie">
          <Link href="/carta">Carta</Link>
          <Link href="/tienda">Ver tienda</Link>
          <Link href="/encargar">Encargar</Link>
          <Link href="/admin" className="muted">
            Acceso equipo
          </Link>
        </nav>
      </div>
      <div className="s-footer-mega" aria-hidden>
        <span>O Millo Rebelde</span>
      </div>
      <div className="s-footer-legal wrap">
        <span>© {new Date().getFullYear()} O Millo Rebelde · Vigo</span>
        <span className="s-footer-legal-links">
          <Link href="/legal/aviso-legal">Aviso legal</Link>
          <Link href="/legal/privacidad">Privacidad</Link>
          <Link href="/legal/cookies">Cookies</Link>
          <Link href="/legal/condiciones">Condiciones de compra</Link>
        </span>
      </div>
    </footer>
  );
}

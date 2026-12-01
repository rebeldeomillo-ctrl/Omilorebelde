"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { CreditCard, Cake, CalendarClock, FileText, Boxes, Users, Settings, X, ArrowRight, ArrowLeft } from "lucide-react";

const KEY = "omr-guia-vista-v1";
const STEPS = [
  { icon: CreditCard, href: "/admin/pedidos", title: "Encargos web", text: "Aquí llegan solos los pedidos que la gente hace y paga en la web. Cambia su estado: nuevo, en obrador, listo y entregado." },
  { icon: Cake, href: "/admin/productos", title: "Productos", text: "Tu carta. Añade un producto con su foto y precio y aparece en la web en un minuto. También puedes ocultarlo o cambiarle el precio." },
  { icon: CalendarClock, href: "/admin/encargos", title: "Encargos manuales", text: "Para apuntar los encargos que te hacen por teléfono, WhatsApp o en el mostrador, con su calendario." },
  { icon: FileText, href: "/admin/facturas", title: "Facturas", text: "Crea facturas y tickets con el IVA calculado y descárgalos en PDF." },
  { icon: Boxes, href: "/admin/inventario", title: "Inventario", text: "Lleva la cuenta de ingredientes y proveedores, con aviso cuando algo baja del mínimo." },
  { icon: Users, href: "/admin/clientes", title: "Clientes", text: "Tu agenda de clientes, con sus alergias y notas." },
  { icon: Settings, href: "/admin/ajustes", title: "Ajustes", text: "Horario, teléfono, datos fiscales y antelación de los encargos. Todo se guarda en la nube." },
];

/** Guía de bienvenida: sale sola la primera vez y se puede reabrir desde «Guía». */
export function Guide({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (open) setI(0);
  }, [open]);
  if (!open) return null;
  const s = STEPS[i];
  const last = i === STEPS.length - 1;
  return (
    <div className="a-guide-scrim" role="dialog" aria-modal="true" aria-label="Guía del panel">
      <div className="a-guide">
        <button className="a-guide-x" onClick={onClose} aria-label="Cerrar guía">
          <X />
        </button>
        <p className="a-eyebrow">
          Guía rápida · {i + 1} de {STEPS.length}
        </p>
        <span className="a-guide-ico">
          <s.icon />
        </span>
        <h2>{s.title}</h2>
        <p className="a-guide-text">{s.text}</p>
        <Link href={s.href} className="a-link" onClick={onClose}>
          Ir a {s.title}
        </Link>
        <div className="a-guide-dots">
          {STEPS.map((_, k) => (
            <i key={k} className={k === i ? "on" : ""} />
          ))}
        </div>
        <div className="a-guide-nav">
          <button className="a-guide-back" onClick={() => setI((v) => Math.max(0, v - 1))} disabled={i === 0}>
            <ArrowLeft /> Atrás
          </button>
          <button className="a-guide-next" onClick={() => (last ? onClose() : setI((v) => v + 1))}>
            {last ? "Entendido" : "Siguiente"} {!last && <ArrowRight />}
          </button>
        </div>
      </div>
    </div>
  );
}

export function useGuide() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    try {
      if (!localStorage.getItem(KEY)) setOpen(true);
    } catch {}
  }, []);
  const close = () => {
    try {
      localStorage.setItem(KEY, "1");
    } catch {}
    setOpen(false);
  };
  return { open, show: () => setOpen(true), close };
}

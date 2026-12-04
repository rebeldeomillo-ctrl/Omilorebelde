"use client";
import { useEffect, useState } from "react";
import { CalendarCheck } from "lucide-react";
import { earliestPickup } from "@/lib/dates";

/** "Pídela hoy y recógela desde el …": la misma fecha mínima que deja elegir el calendario del pedido. */
export function ReadyBy({ leadHours = 48 }: { leadHours?: number }) {
  const [day, setDay] = useState<string | null>(null);
  useEffect(() => {
    setDay(new Intl.DateTimeFormat("es-ES", { weekday: "long", day: "numeric", month: "long" }).format(earliestPickup(leadHours)));
  }, [leadHours]);
  if (!day) return null;
  return (
    <p className="pp-ready">
      <CalendarCheck size={16} />
      <span>
        Pídela hoy y recógela desde el <b>{day}</b>
      </span>
    </p>
  );
}

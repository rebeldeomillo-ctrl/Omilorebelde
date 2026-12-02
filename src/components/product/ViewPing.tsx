"use client";
import { useEffect } from "react";
import { track } from "@/lib/track";

/** Avisa (si el visitante lo aceptó) de que se ha visto este producto, para medir los anuncios. */
export function ViewPing({ id, name, value }: { id: string; name: string; value: number }) {
  useEffect(() => {
    track("ViewContent", { content_ids: [id], content_name: name, value });
  }, [id, name, value]);
  return null;
}

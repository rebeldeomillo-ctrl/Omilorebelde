"use client";
import { MessageCircle } from "lucide-react";
import { track } from "@/lib/track";

/** "¿Dudas?" en la ficha: abre el chat de Instagram de Marta y lo cuenta como contacto para medir los anuncios. */
export function AskLink({ id }: { id: string }) {
  return (
    <a
      href="https://ig.me/m/o_millo_rebelde"
      target="_blank"
      rel="noreferrer"
      className="pp-ask"
      onClick={() => track("Contact", { content_ids: [id] })}
    >
      <MessageCircle />
      <span>
        ¿Dudas antes de encargarla? <b>Escríbenos por Instagram</b>
      </span>
    </a>
  );
}

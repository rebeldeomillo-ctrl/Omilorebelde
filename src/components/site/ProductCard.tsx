"use client";
import Image from "next/image";
import { Plus } from "lucide-react";
import type { Product } from "@/types";
import { cx, priceLabel } from "@/lib/format";

export function ProductCard({ p, onOpen, big, index = 0 }: { p: Product; onOpen: (p: Product) => void; big?: boolean; index?: number }) {
  return (
    <button
      className={cx("pcard rv", big && "pcard-big", p.isExample && "is-example")}
      style={{ transitionDelay: `${(index % 4) * 70}ms` }}
      onClick={() => onOpen(p)}
      aria-label={`${p.name}, ${priceLabel(p)}`}
    >
      <div className="pcard-media">
        <Image
          src={p.image}
          alt=""
          fill
          sizes={big ? "(max-width: 760px) 90vw, 40vw" : "(max-width: 760px) 46vw, 22vw"}
          style={{ objectFit: "contain" }}
        />
        {p.isExample && <span className="chip chip-ejemplo pcard-chip">Ejemplo</span>}
      </div>
      <div className="pcard-info">
        <div>
          <h3>{p.name}</h3>
          <p className={cx(p.sizes.every((s) => s.price == null) && "is-note")}>
            {p.sizes[0]?.price != null ? `${p.sizes[0].label} · ` : ""}
            {priceLabel(p)}
          </p>
        </div>
        <span className="pcard-plus" aria-hidden>
          <Plus />
        </span>
      </div>
    </button>
  );
}

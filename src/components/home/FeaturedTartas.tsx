"use client";
import { useState } from "react";
import type { Product } from "@/types";
import { ProductCard } from "@/components/site/ProductCard";
import { ProductSheet } from "@/components/site/ProductSheet";

export function FeaturedTartas({ products }: { products: Product[] }) {
  const [open, setOpen] = useState<Product | null>(null);
  return (
    <>
      <div className="featured-grid">
        {products.map((p, i) => (
          <ProductCard key={p.id} p={p} onOpen={setOpen} big={i === 0} index={i} />
        ))}
      </div>
      <ProductSheet product={open} onClose={() => setOpen(null)} />
    </>
  );
}

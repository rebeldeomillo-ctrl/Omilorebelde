"use client";
import { useEffect, useRef, useState } from "react";
import type { Category, CategoryId, Product } from "@/types";
import { ProductCard } from "@/components/site/ProductCard";
import { ProductSheet } from "@/components/site/ProductSheet";
import { cx } from "@/lib/format";

export function CatalogView({ products, categories }: { products: Product[]; categories: Category[] }) {
  const [open, setOpen] = useState<Product | null>(null);
  const [active, setActive] = useState<CategoryId>("tartas");
  const lock = useRef(false);

  useEffect(() => {
    const secs = categories.map((c) => document.getElementById(c.id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (es) => {
        if (lock.current) return;
        const vis = es.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (vis) setActive(vis.target.id as CategoryId);
      },
      { rootMargin: "-30% 0px -60% 0px" },
    );
    secs.forEach((s) => io.observe(s));
    const onTop = () => {
      if (!lock.current && secs[0] && secs[0].getBoundingClientRect().top > innerHeight * 0.3) setActive(categories[0].id);
    };
    window.addEventListener("scroll", onTop, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", onTop);
    };
  }, [categories]);

  const jump = (id: CategoryId) => {
    setActive(id);
    lock.current = true;
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    setTimeout(() => (lock.current = false), 900);
  };

  return (
    <>
      <div className="cat-pills-wrap">
        <div className="cat-pills" role="tablist" aria-label="Categorías">
          {categories.map((c) => (
            <button key={c.id} role="tab" aria-selected={active === c.id} className={cx(active === c.id && "is-on")} onClick={() => jump(c.id)}>
              {c.name}
              <span>{products.filter((p) => p.category === c.id).length}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="wrap">
        {categories.map((c) => {
          const list = products.filter((p) => p.category === c.id);
          if (!list.length) return null;
          return (
            <section key={c.id} id={c.id} className="cat-section">
              <header className="cat-head rv">
                <h2>{c.name}</h2>
                <p>{c.tagline}</p>
              </header>
              <div className="grid-products">
                {list.map((p, i) => (
                  <ProductCard key={p.id} p={p} onOpen={setOpen} index={i} />
                ))}
              </div>
            </section>
          );
        })}
      </div>
      <ProductSheet product={open} onClose={() => setOpen(null)} />
    </>
  );
}

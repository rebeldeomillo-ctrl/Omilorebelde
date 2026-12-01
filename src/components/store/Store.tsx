"use client";
import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Layers, Box, Hand } from "lucide-react";
import type { CategoryId, Product } from "@/types";
import { CATEGORIES } from "@/data/products";
import { cx, priceLabel } from "@/lib/format";
import { ProductSheet } from "@/components/site/ProductSheet";
import type { SceneApi } from "./scene";

type Mode = "checking" | "3d" | "2d";

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

export function Store({ products }: { products: Product[] }) {
  const [mode, setMode] = useState<Mode>("checking");
  const [cat, setCat] = useState<CategoryId>("tartas");
  const [focus, setFocus] = useState<{ i: number | null; total: number }>({ i: null, total: 0 });
  const [progress, setProgress] = useState(0);
  const [ready, setReady] = useState(false);
  const [hint, setHint] = useState(true);
  const [selected, setSelected] = useState<Product | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelsRef = useRef<HTMLDivElement>(null);
  const api = useRef<SceneApi | null>(null);
  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);

  useEffect(() => {
    const forced = new URLSearchParams(location.search).get("vista");
    setMode(forced === "2d" || !hasWebGL() ? "2d" : "3d");
  }, []);

  useEffect(() => {
    if (mode !== "3d" || !canvasRef.current || !labelsRef.current) return;
    let disposed = false;
    let local: SceneApi | null = null;
    setReady(false);
    import("./scene")
      .then(({ createStoreScene }) =>
        createStoreScene({
          canvas: canvasRef.current!,
          labels: labelsRef.current!,
          products: products.map((p) => ({
            id: p.id,
            name: p.name,
            category: p.category,
            image: p.image3d ?? p.image,
            price: priceLabel(p),
            isExample: p.isExample,
          })),
          onSelect: (id) => {
            setHint(false);
            setSelected(byId.get(id) ?? null);
          },
          onWall: (c, i, total) => {
            setCat(c);
            setFocus({ i, total });
          },
          onProgress: setProgress,
          onReady: () => setReady(true),
          onFail: () => setMode("2d"),
        }),
      )
      .then((a) => {
        if (disposed) a.dispose();
        else api.current = local = a;
      })
      .catch(() => setMode("2d"));
    return () => {
      disposed = true;
      local?.dispose();
      api.current = null;
    };
  }, [mode, products, byId]);

  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => setHint(false), 5200);
    return () => clearTimeout(t);
  }, [ready]);

  const goto = (c: CategoryId) => {
    setHint(false);
    setSelected(null);
    if (mode === "3d") api.current?.goto(c);
    else setCat(c);
  };
  const step = (d: 1 | -1) => {
    setHint(false);
    api.current?.step(d);
  };

  const tartas = products.filter((p) => p.category === "tartas");
  const stepProduct = useCallback(
    (d: 1 | -1) => {
      if (!selected) return;
      const list = products.filter((p) => p.category === selected.category);
      const i = list.findIndex((p) => p.id === selected.id);
      const next = list[(i + d + list.length) % list.length];
      setSelected(next);
      if (next.category === "tartas") api.current?.focusProduct(next.id);
    },
    [selected, products],
  );

  const tabIndex = CATEGORIES.findIndex((c) => c.id === cat);

  return (
    <div className={cx("store", mode === "2d" && "is-2d", selected && "has-sheet")}>
      {mode === "3d" && (
        <div className="store-stage">
          <canvas ref={canvasRef} className="store-canvas" aria-label="Tienda 3D de O Millo Rebelde" />
          <div ref={labelsRef} className="store-labels" aria-hidden />
          <div className="store-vignette" aria-hidden />
          <div className={cx("store-loader", ready && "is-done")} aria-live="polite">
            <div className="loader-ring" style={{ ["--p" as string]: progress }}>
              <span>{Math.round(progress * 100)}%</span>
            </div>
            <p>Abriendo la tienda…</p>
          </div>
          {ready && hint && (
            <div className="store-hint">
              <Hand size={18} /> Desliza para girar · Toca un producto
            </div>
          )}
          <button className="store-arrow is-left" onClick={() => step(-1)} aria-label="Anterior">
            <ChevronLeft />
          </button>
          <button className="store-arrow is-right" onClick={() => step(1)} aria-label="Siguiente">
            <ChevronRight />
          </button>
        </div>
      )}

      {mode === "2d" && <Store2D products={products} cat={cat} onOpen={setSelected} />}

      <div className="store-ui">
        <div className="store-topline">
          <span className="store-where">
            <b>{CATEGORIES[tabIndex]?.name}</b>
            {mode === "3d" && cat === "tartas" && focus.i != null && (
              <span className="store-count">
                {focus.i + 1} / {tartas.length}
              </span>
            )}
          </span>
          <button className="store-mode" onClick={() => setMode(mode === "3d" ? "2d" : "3d")}>
            {mode === "3d" ? (
              <>
                <Layers size={16} /> Vista 2D
              </>
            ) : (
              <>
                <Box size={16} /> Vista 3D
              </>
            )}
          </button>
        </div>
        <nav className="store-tabs" role="tablist" aria-label="Paredes de la tienda">
          <span className="store-tabs-pill" style={{ transform: `translateX(${tabIndex * 100}%)` }} />
          {CATEGORIES.map((c) => (
            <button key={c.id} role="tab" aria-selected={cat === c.id} className={cx(cat === c.id && "is-on")} onClick={() => goto(c.id)}>
              {c.name}
            </button>
          ))}
        </nav>
      </div>

      <ProductSheet product={selected} onClose={() => setSelected(null)} onStep={stepProduct} variant="store" />
    </div>
  );
}

/* ───────── Versión 2D: balda elegante con desplazamiento lateral ───────── */
function Store2D({ products, cat, onOpen }: { products: Product[]; cat: CategoryId; onOpen: (p: Product) => void }) {
  const list = products.filter((p) => p.category === cat);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.scrollTo({ left: 0, behavior: "smooth" });
  }, [cat]);
  return (
    <div className="store2d">
      <div className="store2d-word" aria-hidden>
        {CATEGORIES.find((c) => c.id === cat)?.name}
      </div>
      <div className="store2d-rail" ref={ref} key={cat}>
        {list.map((p, i) => (
          <button key={p.id} className="store2d-item" onClick={() => onOpen(p)} style={{ animationDelay: `${i * 60}ms` }}>
            <div className="store2d-img">
              <Image src={p.image} alt={p.name} fill sizes="(max-width: 760px) 64vw, 26vw" style={{ objectFit: "contain" }} />
            </div>
            <div className="store2d-shelf" />
            <div className="store2d-label">
              <b>{p.name}</b>
              <span>{p.isExample ? "Ejemplo · " + priceLabel(p) : priceLabel(p)}</span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

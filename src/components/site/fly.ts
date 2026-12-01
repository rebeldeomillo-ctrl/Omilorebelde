/** Animación "vuela a la cesta": clona la imagen y la lleva hasta el botón "Tu pedido". */
export function flyToCart(img: HTMLElement | null) {
  if (!img || typeof window === "undefined") return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const target = document.querySelector<HTMLElement>("[data-cart-target]");
  if (!target) return;
  const a = img.getBoundingClientRect();
  const b = target.getBoundingClientRect();
  const clone = img.cloneNode(true) as HTMLElement;
  Object.assign(clone.style, {
    position: "fixed",
    left: a.left + "px",
    top: a.top + "px",
    width: a.width + "px",
    height: a.height + "px",
    margin: "0",
    zIndex: "9999",
    pointerEvents: "none",
    objectFit: "contain",
    transition: "none",
    filter: "drop-shadow(0 18px 30px rgba(22,16,12,.35))",
  });
  document.body.appendChild(clone);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2);
  const dy = b.top + b.height / 2 - (a.top + a.height / 2);
  const s = Math.max(0.08, 36 / Math.max(a.width, a.height));
  const anim = clone.animate(
    [
      { transform: "translate(0,0) scale(1)", opacity: 1 },
      { transform: `translate(${dx * 0.55}px, ${dy * 0.35 - 80}px) scale(${(1 + s) / 2}) rotate(-8deg)`, opacity: 1, offset: 0.55 },
      { transform: `translate(${dx}px, ${dy}px) scale(${s}) rotate(-14deg)`, opacity: 0.2 },
    ],
    { duration: 820, easing: "cubic-bezier(.5,0,.2,1)" },
  );
  anim.onfinish = () => clone.remove();
}

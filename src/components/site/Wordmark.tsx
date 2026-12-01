import { cx } from "@/lib/format";

/**
 * Logotipo tipográfico provisional: la "O" es un grano de millo (anillo maíz)
 * con la chispa rebelde en naranja. Sustituir por el logo oficial cuando llegue.
 */
export function Ring({ className }: { className?: string }) {
  return (
    <svg className={cx("wm-ring", className)} viewBox="0 0 100 100" aria-hidden>
      <circle cx="50" cy="50" r="36" fill="none" stroke="var(--maiz)" strokeWidth="20" />
      <circle cx="86" cy="16" r="11" fill="var(--naranja)" />
    </svg>
  );
}

export function Wordmark({ className, tone = "light" }: { className?: string; tone?: "light" | "dark" }) {
  return (
    <span className={cx("wm", tone === "dark" && "wm-dark", className)} aria-label="O Millo Rebelde">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="wm-logo" src={tone === "dark" ? "/img/wordmark-dark.webp" : "/img/wordmark-light.webp"} alt="O Millo Rebelde · Gourmet Delicatessen" width={160} height={90} />
    </span>
  );
}

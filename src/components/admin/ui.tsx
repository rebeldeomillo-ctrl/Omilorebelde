"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { CheckCircle2, X } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { OrderStatus } from "@/types";
import { STATUS_META } from "@/services/adminStore";
import { cx } from "@/lib/format";

/* ───────── Toast ───────── */
const ToastCtx = createContext<(msg: string) => void>(() => {});
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [msg, setMsg] = useState<string | null>(null);
  const [k, setK] = useState(0);
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 2800);
    return () => clearTimeout(t);
  }, [msg, k]);
  const show = useCallback((m: string) => {
    setMsg(m);
    setK((x) => x + 1);
  }, []);
  return (
    <ToastCtx.Provider value={show}>
      {children}
      {msg && (
        <div className="a-toast" role="status" key={k}>
          <CheckCircle2 /> {msg}
        </div>
      )}
    </ToastCtx.Provider>
  );
}
export const useToast = () => useContext(ToastCtx);

/* ───────── Overlay (drawer / modal) ───────── */
function useLock(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);
}

interface OverlayProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  footer?: React.ReactNode;
  children: React.ReactNode;
  width?: number;
}

export function Drawer({ open, onClose, title, subtitle, footer, children }: OverlayProps) {
  useLock(open, onClose);
  if (!open) return null;
  return (
    <>
      <div className="a-scrim" onClick={onClose} />
      <aside className="a-drawer" role="dialog" aria-modal="true" aria-label={title}>
        <OverlayHead title={title} subtitle={subtitle} onClose={onClose} />
        <div className="a-ov-b">{children}</div>
        {footer && <div className="a-ov-f">{footer}</div>}
      </aside>
    </>
  );
}

export function Modal({ open, onClose, title, subtitle, footer, children, width }: OverlayProps) {
  useLock(open, onClose);
  if (!open) return null;
  return (
    <>
      <div className="a-scrim" onClick={onClose} />
      <div
        className="a-modal"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        style={width ? ({ "--mw": width + "px" } as React.CSSProperties) : undefined}
      >
        <OverlayHead title={title} subtitle={subtitle} onClose={onClose} />
        <div className="a-ov-b">{children}</div>
        {footer && <div className="a-ov-f">{footer}</div>}
      </div>
    </>
  );
}

function OverlayHead({ title, subtitle, onClose }: { title: string; subtitle?: string; onClose: () => void }) {
  return (
    <div className="a-ov-h">
      <div>
        <h3>{title}</h3>
        {subtitle && <p>{subtitle}</p>}
      </div>
      <button className="a-ibtn" onClick={onClose} aria-label="Cerrar">
        <X />
      </button>
    </div>
  );
}

/* ───────── Piezas ───────── */
export function PageHead({
  eyebrow,
  title,
  sub,
  actions,
}: {
  eyebrow?: string;
  title: string;
  sub?: string;
  actions?: React.ReactNode;
}) {
  return (
    <header className="a-head">
      <div>
        {eyebrow && <div className="a-eyebrow">{eyebrow}</div>}
        <h1 className="a-title">{title}</h1>
        {sub && <p className="a-sub">{sub}</p>}
      </div>
      {actions && <div className="a-head-actions">{actions}</div>}
    </header>
  );
}

export function StatCard({
  icon: Icon,
  label,
  value,
  foot,
  dark,
}: {
  icon: LucideIcon;
  label: string;
  value: React.ReactNode;
  foot?: React.ReactNode;
  dark?: boolean;
}) {
  return (
    <div className={cx("a-card a-stat", dark && "dark")}>
      <div className="a-stat-label">
        <span className="a-stat-ico">
          <Icon />
        </span>
        {label}
      </div>
      <div className="a-stat-value">{value}</div>
      {foot && <div className="a-stat-foot">{foot}</div>}
    </div>
  );
}

export function StatusChip({ status }: { status: OrderStatus }) {
  const m = STATUS_META[status];
  return <span className={cx("a-status", "t-" + m.tone)}>{m.label}</span>;
}

export function Tone({ tone, children }: { tone: string; children: React.ReactNode }) {
  return <span className={cx("a-status", "t-" + tone)}>{children}</span>;
}

export function EmptyState({ icon: Icon, title, sub }: { icon: LucideIcon; title: string; sub?: string }) {
  return (
    <div className="a-empty">
      <div className="a-empty-ico">
        <Icon />
      </div>
      <div className="a-empty-t">{title}</div>
      {sub && <div className="a-empty-s">{sub}</div>}
    </div>
  );
}

export function Field({
  label,
  hint,
  children,
  full,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
  full?: boolean;
}) {
  return (
    <label className="a-field" style={full ? { gridColumn: "1 / -1" } : undefined}>
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label?: React.ReactNode;
}) {
  return (
    <label className="a-toggle">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="tr" />
      {label}
    </label>
  );
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string; icon?: LucideIcon }[];
}) {
  return (
    <div className="a-seg" role="tablist">
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          aria-selected={value === o.value}
          className={cx(value === o.value && "on")}
          onClick={() => onChange(o.value)}
          type="button"
        >
          {o.icon && <o.icon />}
          {o.label}
        </button>
      ))}
    </div>
  );
}

export const uid = (p = "id") => p + "-" + Math.random().toString(36).slice(2, 9);

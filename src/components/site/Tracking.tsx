"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { rememberAdClick, rememberOrigin, track } from "@/lib/track";

/** Medición de anuncios sin cookies ni aviso: cada visita se la cuenta nuestro servidor a Meta. */
export function Tracking() {
  const path = usePathname();
  useEffect(() => {
    if (path?.startsWith("/admin")) return;
    rememberOrigin();
    rememberAdClick();
    track("PageView");
  }, [path]);
  return null;
}

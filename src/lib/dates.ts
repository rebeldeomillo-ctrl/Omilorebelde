const pad = (n: number) => String(n).padStart(2, "0");

export const toISODate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const fromISODate = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
export const addDays = (d: Date, n: number) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};
export const todayISO = () => toISODate(new Date());
export const isoOffset = (n: number) => toISODate(addDays(new Date(), n));

const long = new Intl.DateTimeFormat("es-ES", { weekday: "long", day: "numeric", month: "long" });
const short = new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short" });
const full = new Intl.DateTimeFormat("es-ES", { day: "2-digit", month: "2-digit", year: "numeric" });

export const formatLong = (iso: string) => long.format(fromISODate(iso.slice(0, 10)));
export const formatShort = (iso: string) => short.format(fromISODate(iso.slice(0, 10)));
export const formatFull = (iso: string) => full.format(fromISODate(iso.slice(0, 10)));

/** Primer día de recogida posible respetando la antelación (en horas). */
export function earliestPickup(leadHours: number, now = new Date()) {
  const t = new Date(now.getTime() + leadHours * 3600 * 1000);
  // si queda después de las 14:00, pasa al día siguiente
  const d = new Date(t.getFullYear(), t.getMonth(), t.getDate());
  return t.getHours() >= 14 ? addDays(d, 1) : d;
}

export const WEEKDAYS_SHORT = ["L", "M", "X", "J", "V", "S", "D"];

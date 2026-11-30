const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export const dateParts = (d: string) => {
  const x = new Date(`${d}T00:00:00Z`);
  return { dow: DAYS[x.getUTCDay()], day: x.getUTCDate(), month: MONTHS[x.getUTCMonth()] };
};
export const prettyDate = (d: string) => { const p = dateParts(d); return `${p.dow} ${p.day} ${p.month}`; };
export const addDays = (d: string, n: number) => { const x = new Date(`${d}T00:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
export const t12 = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
};
/** Accepts "9:30", "14.00" or "1430" and returns "HH:MM", or null. */
export function readTime(text: string) {
  const m = text.trim().match(/^(\d{1,2})[:.]?(\d{2})$/);
  if (!m || Number(m[1]) > 23 || Number(m[2]) > 59) return null;
  return `${m[1].padStart(2, "0")}:${m[2]}`;
}
export const money = (cents: number) => {
  const [whole, part] = (Math.abs(cents) / 100).toFixed(2).split(".");
  return `${cents < 0 ? "-" : ""}$${whole.replace(/\B(?=(\d{3})+$)/g, ",")}${part === "00" ? "" : `.${part}`}`;
};
export const ago = (iso: string) => {
  const mins = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000));
  if (mins < 60) return mins < 2 ? "just now" : `${mins} min ago`;
  const hours = Math.round(mins / 60);
  return hours < 24 ? `${hours} hr ago` : `${Math.round(hours / 24)} d ago`;
};
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** What is still to be paid on a confirmed booking, in cents. Null when there is no price yet. */
export const owingCents = (b: { price: number | null; paidCents?: number }) => (b.price === null ? null : Math.max(0, b.price * 100 - (b.paidCents ?? 0)));

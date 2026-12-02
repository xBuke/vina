import type { Vino, Posuda } from "./types";

export const num = (n: number | null | undefined, d = 2) =>
  n == null || Number.isNaN(n) ? "?" : Number(n).toLocaleString("hr-HR", { maximumFractionDigits: d });
export const eur = (n: number) => Number(n).toLocaleString("hr-HR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €";
export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
export const fd = (d: string | null | undefined) => {
  if (!d) return "bez datuma";
  const [y, m, x] = d.slice(0, 10).split("-");
  return `${+x}. ${+m}. ${y}.`;
};
export const fdt = (ts: string) => {
  const d = new Date(ts);
  return `${d.getDate()}. ${d.getMonth() + 1}. ${d.getFullYear()}. u ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};
export const vinoIme = (v: Vino | undefined | null) => (v ? (v.godiste ? `${v.naziv} ${v.godiste}` : v.naziv) : "Bez vina");
export const posudaIme = (p: Posuda | undefined | null) => (p ? (p.vrsta === "bacva" ? `Bačva ${p.oznaka}` : p.oznaka) : "?");
export const parseNum = (s: string) => {
  if (s == null) return null;
  const t = String(s).trim().replace(/\s/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", ".");
  if (t === "") return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
};
export const STATUS: Record<string, string> = { ok: "U upotrebi", reparirana: "Reparirana", brett: "Sumnja na Brett", otpis: "Za otpis" };
export const MATERIJALI = ["inox", "beton", "beton epoxy", "jaje", "jaje smola", "drvo", "barrique", "plastika"];
export const BOJE = ["#8e1b3a", "#6e2b60", "#b04ec0", "#2d5dab", "#8ccbe8", "#4f8a83", "#2f8c40", "#69b874", "#a6a565", "#d6ae3c", "#ead27e", "#f2d230", "#efe4bd", "#e2853f", "#c45d26", "#f4a98d", "#e895a8", "#86562a", "#9a9a9a"];

import type { Vino, Posuda } from "./types";
import { oblikT } from "./i18n";

export const num = (n: number | null | undefined, d = 2) =>
  n == null || Number.isNaN(n) ? "?" : Number(n).toLocaleString("hr-HR", { maximumFractionDigits: d });
// Valuta operativnih zapisa (prodaja vina, otkup grožđa) aktivne vinarije. Postavlja je Store pri otvaranju vinarije.
// Nema preračunavanja: iznos se prikazuje u valuti u kojoj je upisan. Cijena pretplate na Podrum uvijek je u eurima i ne ide kroz ovo.
let ZNAK_VALUTE = "€";
export const postaviValutu = (znak: string) => { ZNAK_VALUTE = znak || "€"; };
export const valuta = () => ZNAK_VALUTE;
/** Iznos u valuti vinarije (ime je ostalo iz vremena kad je postojao samo euro). */
export const eur = (n: number) => Number(n).toLocaleString("hr-HR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " " + ZNAK_VALUTE;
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

export const mn = (n: number, f: [string, string, string]) => {
  const t = oblikT(n, f); // na drugim jezicima oblik bira lib/i18n
  if (t != null) return `${num(n, 0)} ${t}`;
  const d = n % 10, h = n % 100;
  return `${num(n, 0)} ${d === 1 && h !== 11 ? f[0] : d >= 2 && d <= 4 && (h < 12 || h > 14) ? f[1] : f[2]}`;
};
export function ls(k: string, d: string) { try { return localStorage.getItem(k) ?? d; } catch { return d; } }
export function lsSet(k: string, v: string) { try { localStorage.setItem(k, v); } catch { /* */ } }

/** Koliko je dana prošlo od datuma (YYYY-MM-DD), ljudski. */
export const dana = (d: string | null | undefined) => {
  if (!d) return null;
  const [y, m, x] = d.slice(0, 10).split("-").map(Number);
  const t = new Date(); const a = Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()); const b = Date.UTC(y, m - 1, x);
  return Math.round((a - b) / 86400000);
};
export const prije = (d: string | null | undefined) => {
  const n = dana(d);
  if (n == null) return "";
  if (n <= 0) return "danas";
  if (n === 1) return "jučer";
  if (n < 60) return `prije ${n} dana`;
  const mj = Math.round(n / 30);
  return mj < 12 ? `prije ${mj} mj.` : `prije ${Math.round(n / 365)} god.`;
};
export const danNaslov = (d: string | null | undefined) => {
  const n = dana(d);
  if (n === 0) return "Danas";
  if (n === 1) return "Jučer";
  return fd(d);
};
export const OP_TIP: Record<string, string> = {
  pretakanje: "Pretakanje", kupaza: "Kupaža", punjenje: "Punjenje boca", unos_boca: "Unos boca", iz_odlezavanja: "Iz odležavanja", punjenje_bacava: "Punjenje bačava", praznjenje_bacava: "Pražnjenje bačava",
  sredstvo: "Sredstvo", analiza: "Analiza", prodaja_rinfuze: "Prodaja rinfuze", prodaja_boca: "Prodaja boca", ispravak: "Ispravak stanja",
  biljeska: "Bilješka", arhiva_ulaz: "U arhivu", arhiva_izlaz: "Iz arhive", arhiva_kusanje: "Kušanje", arhiva_ispravak: "Ispravak arhive", pocetno_stanje: "Početno stanje", uvoz: "Uvoz", ponistenje: "Poništenje",
};
export const OP_BOJA: Record<string, string> = {
  pretakanje: "bg-sky-100 text-sky-900", kupaza: "bg-violet-100 text-violet-900", punjenje: "bg-emerald-100 text-emerald-900", unos_boca: "bg-emerald-100 text-emerald-900", iz_odlezavanja: "bg-emerald-100 text-emerald-900",
  punjenje_bacava: "bg-amber-100 text-amber-900", praznjenje_bacava: "bg-amber-100 text-amber-900", sredstvo: "bg-orange-100 text-orange-900",
  analiza: "bg-teal-100 text-teal-900", prodaja_rinfuze: "bg-rose-100 text-rose-900", prodaja_boca: "bg-rose-100 text-rose-900",
  arhiva_ulaz: "bg-indigo-100 text-indigo-900", arhiva_izlaz: "bg-indigo-100 text-indigo-900", arhiva_kusanje: "bg-fuchsia-100 text-fuchsia-900", arhiva_ispravak: "bg-stone-200 text-stone-800",
  ispravak: "bg-stone-200 text-stone-800", ponistenje: "bg-stone-200 text-stone-800",
};
export const ANALIZA_POLJA: [string, string, string][] = [
  ["babo", "Babo", "°"], ["ostatak_secera", "Ost. šećer", " g/L"], ["uk_kiselina", "Uk. kis.", " g/L"], ["ph", "pH", ""], ["yan", "YAN", " mg/L"],
  ["alkohol", "Alk.", " %"], ["hlapive", "Hlapive", " g/L"], ["so2_slobodni", "SO₂ sl.", " mg/L"], ["so2_ukupni", "SO₂ uk.", " mg/L"],
];
export const kadaTekst = (ts: string) => {
  const d = new Date(ts);
  const loc = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const n = dana(loc);
  const h = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  return `${n === 0 ? "danas" : n === 1 ? "jučer" : fd(loc)} u ${h}`;
};

/** Formati boca: [litara, kratki naziv]. */
export const FORMATI: [number, string][] = [
  [0.187, "Piccolo"], [0.25, ""], [0.375, "Pola boce"], [0.5, ""], [0.75, "Standard"], [1, ""], [1.5, "Magnum"], [3, "Jeroboam"],
  [4.5, "Rehoboam"], [5, ""], [6, "Methuselah"], [9, "Salmanazar"], [12, "Balthazar"], [15, "Nebuchadnezzar"], [18, "Melchior"],
];
export const fmtL = (f: number | null | undefined) => `${num(Number(f ?? 0.75), 3)} L`;
export const fmtIme = (f: number | null | undefined) => {
  const x = FORMATI.find(([l]) => l === Number(f ?? 0.75));
  return x && x[1] ? `${fmtL(f)} ${x[1]}` : fmtL(f);
};
export const RAZLOZI_IZLAZA: [string, string][] = [["prodaja", "Prodaja"], ["degustacija", "Degustacija"], ["poklon", "Poklon"], ["natjecanje", "Natjecanje"], ["pokvareno", "Pokvareno"], ["ostalo", "Ostalo"]];
export const RAZLOG: Record<string, string> = {
  upis: "Upisano u arhivu", iz_zalihe: "Iz zalihe boca", prodaja: "Prodaja", degustacija: "Degustacija", poklon: "Poklon", natjecanje: "Natjecanje",
  pokvareno: "Pokvareno", ostalo: "Ostalo", kusanje: "Kušanje", ispravak: "Ispravak", ponistenje: "Poništenje",
};

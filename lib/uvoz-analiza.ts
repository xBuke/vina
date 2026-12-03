// Uvoz analiza iz datoteke laboratorija ili uređaja (CSV, Excel ili zalijepljeno). Ovdje je samo čitanje i plan; ništa se ne sprema.
import type { Data } from "./types";
import { broj, norm as normOsn } from "./uvoz";

/** Parametri koji se mogu uvesti: [ključ, naziv, ide li u "dodatno"] */
export const PARAMETRI: [string, string, boolean][] = [
  ["ph", "pH", false], ["alkohol", "Alkohol", false], ["hlapive", "Hlapive kiseline", false], ["so2_slobodni", "SO₂ slobodni", false], ["so2_ukupni", "SO₂ ukupni", false],
  ["ostatak_secera", "Ostatak šećera", false], ["uk_kiselina", "Ukupne kiseline", false], ["yan", "YAN", false], ["babo", "Babo", false],
  ["gustoca", "Gustoća", true], ["jabucna", "Jabučna kiselina", true], ["mlijecna", "Mliječna kiselina", true], ["glukoza", "Glukoza", true], ["fruktoza", "Fruktoza", true],
];
const SIN: Record<string, string[]> = {
  uzorak: ["uzorak", "sample", "sample id", "sample name", "posuda", "tank", "oznaka", "naziv", "naziv uzorka", "oznaka uzorka", "vzorec", "ime vzorca", "name", "id"],
  datum: ["datum", "date", "datum analize", "datum uzorkovanja", "time", "vrijeme"],
  ph: ["ph"],
  alkohol: ["alkohol", "alcohol", "alk", "etanol", "ethanol", "stvarni alkohol", "alc"],
  hlapive: ["hlapive kiseline", "hlapiva kiselost", "hlapive", "hlapljive kiseline", "volatile acidity", "volatile acid", "va", "hlapne kisline", "isparljive kiseline"],
  so2_slobodni: ["slobodni so2", "so2 slobodni", "free so2", "fso2", "so2 free", "prosti so2", "so2 prosti", "slobodni sumpor", "slobodan so2"],
  so2_ukupni: ["ukupni so2", "so2 ukupni", "total so2", "tso2", "so2 total", "skupni so2", "so2 skupni", "ukupni sumpor", "ukupan so2"],
  ostatak_secera: ["ostatak secera", "reducirajuci seceri", "reducirajuci secer", "neprevreli secer", "secer", "seceri", "rs", "residual sugar", "sugar", "glucose+fructose", "glukoza+fruktoza", "glu+fru", "g+f", "sladkor", "reducirajoci sladkorji", "ostanek sladkorja"],
  uk_kiselina: ["ukupna kiselost", "ukupne kiseline", "ukupna kiselina", "uk kiselina", "total acidity", "titratable acidity", "ta", "skupne kisline", "kiselost", "kiseline"],
  yan: ["yan", "asimilirajuci dusik", "fan"],
  babo: ["babo", "kmw", "klosterneuburg"],
  gustoca: ["gustoca", "relativna gustoca", "density", "gostota"],
  jabucna: ["jabucna kiselina", "jabucna", "malic acid", "malic", "jabolcna kislina"],
  mlijecna: ["mlijecna kiselina", "mlijecna", "lactic acid", "lactic", "mlecna kislina"],
  glukoza: ["glukoza", "glucose"],
  fruktoza: ["fruktoza", "fructose"],
};
export const POLJA_A: string[] = ["uzorak", "datum", ...PARAMETRI.map(([k]) => k)];
const norm = (s: unknown) => normOsn(String(s ?? "").replace(/₂/g, "2")).replace(/[%°]|\b(g\/l|mg\/l|vol|g\/hl|kmw)\b\.?/g, "").replace(/[_.:]+/g, " ").replace(/\s+/g, " ").trim();

export function prepoznajAnalizu(zaglavlje: unknown[]): Record<string, number> {
  const z = zaglavlje.map(norm), m: Record<string, number> = {}, zauzeto = new Set<number>();
  const trazi = (nacin: 0 | 1 | 2) => POLJA_A.forEach((p) => {
    if (m[p] != null) return;
    const i = z.findIndex((h, j) => !zauzeto.has(j) && h !== "" && SIN[p].some((s) => (nacin === 0 ? h === s : nacin === 1 ? h.startsWith(s + " ") || h.endsWith(" " + s) : s.length > 4 && h.includes(s))));
    if (i >= 0) { m[p] = i; zauzeto.add(i); }
  });
  trazi(0); trazi(1); trazi(2);
  return m;
}

/** Datum iz ćelije: Date (Excel), 2026-11-20, 20.11.2026., 20/11/2026. */
export function datumIz(x: unknown): string | null {
  if (x instanceof Date && !Number.isNaN(x.getTime())) return x.toISOString().slice(0, 10);
  const s = String(x ?? "").trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
  m = s.match(/^(\d{1,2})\s*[./-]\s*(\d{1,2})\s*[./-]\s*(\d{4})/);
  if (m) return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  return null;
}

/** Kojoj posudi ili vinu pripada uzorak. Vraća "p:<id>", "v:<id>" ili "". */
export function nadjiCilj(uzorak: string, data: Pick<Data, "posude" | "vina">): string {
  const n = normOsn(uzorak);
  if (!n) return "";
  const akt = data.posude.filter((p) => p.aktivna);
  const tocno = akt.filter((p) => normOsn(p.oznaka) === n);
  if (tocno.length === 1) return "p:" + tocno[0].id;
  const pref = n.match(/^(tank|t\.|posuda|posoda|sud|bacva|barrique|barik|sod|bure|br\.?|no\.?|#)\s*(.+)$/);
  if (pref) {
    const jeB = /bacva|barrique|barik|sod|bure/.test(pref[1]);
    const k = akt.filter((p) => normOsn(p.oznaka) === pref[2] && (!/tank|bacva|barrique|barik|sod|bure/.test(pref[1]) || (p.vrsta === "bacva") === jeB));
    if (k.length === 1) return "p:" + k[0].id;
  }
  if (tocno.length > 1) { // ista oznaka na tanku i bačvi: prednost ima posuda u kojoj ima vina
    const puna = tocno.filter((p) => (p.litara || 0) > 0);
    const t = puna.length === 1 ? puna[0] : (puna.length ? puna : tocno).find((p) => p.vrsta === "tank");
    if (t) return "p:" + t.id;
  }
  const uPodrumu = new Set(akt.filter((p) => (p.litara || 0) > 0).map((p) => p.vino_id));
  const vina = data.vina.filter((v) => v.aktivno && (normOsn(v.godiste ? `${v.naziv} ${v.godiste}` : v.naziv) === n || normOsn(v.naziv) === n));
  const v = vina.filter((x) => uPodrumu.has(x.id)).sort((a, b) => (b.godiste || 0) - (a.godiste || 0))[0] || (vina.length === 1 ? vina[0] : undefined);
  return v ? "v:" + v.id : "";
}

export type RedAnalize = { red: number; uzorak: string; cilj: string; datum: string | null; v: Record<string, number>; dodatno: Record<string, number> };

export function planAnaliza(redovi: unknown[][], m: Record<string, number>, data: Pick<Data, "posude" | "vina">, prviRed = 2): RedAnalize[] {
  const out: RedAnalize[] = [];
  redovi.forEach((r, i) => {
    const uzorak = m.uzorak == null ? "" : String(r[m.uzorak] ?? "").trim();
    const v: Record<string, number> = {}, dodatno: Record<string, number> = {};
    PARAMETRI.forEach(([k, , dod]) => { if (m[k] == null) return; const x = broj(String(r[m[k]] ?? "").replace(/^[<>≤≥]\s*/, "")); if (x != null) (dod ? dodatno : v)[k] = x; });
    if (!uzorak && !Object.keys(v).length && !Object.keys(dodatno).length) return;
    out.push({ red: prviRed + i, uzorak, cilj: nadjiCilj(uzorak, data), datum: m.datum == null ? null : datumIz(r[m.datum]), v, dodatno });
  });
  return out;
}

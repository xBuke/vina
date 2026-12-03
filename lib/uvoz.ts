// Samostalni uvoz podruma iz tablice (Excel, CSV ili zalijepljeno iz Excela).
// Ovdje je samo čitanje i plan uvoza; ništa se ne sprema. Datoteka ne uvozi ništa osim tipova, da se može provjeriti samostalno.
import type { Data } from "./types";

export type Polje = "prostorija" | "oznaka" | "vrsta" | "materijal" | "litraza" | "vino" | "godiste" | "tip" | "litara";
/** [polje, naziv, obavezno] */
export const POLJA: [Polje, string, boolean][] = [
  ["oznaka", "Oznaka posude", true], ["litraza", "Litraža", false], ["vrsta", "Tank ili bačva", false], ["materijal", "Materijal", false], ["prostorija", "Prostorija", false],
  ["vino", "Vino", false], ["godiste", "Godište", false], ["tip", "Tip vina", false], ["litara", "Litara sada", false],
];
/** Zaglavlja predloška, ista kao u izvozu „Stanje podruma”, pa se izvoz može vratiti kao uvoz. */
export const ZAGLAVLJE = ["Prostorija", "Posuda", "Vrsta", "Materijal", "Litraža (L)", "Vino", "Godište", "Tip", "Litara"];

const SINONIMI: Record<Polje, string[]> = {
  prostorija: ["prostorija", "prostor", "prostori", "hala", "room", "lokacija"],
  oznaka: ["posuda", "oznaka", "oznaka posude", "tank", "broj", "broj posude", "posoda", "sud", "vessel", "naziv posude", "id"],
  vrsta: ["vrsta", "vrsta posude", "tip posude", "type"],
  materijal: ["materijal", "material"],
  litraza: ["litraza", "zapremina", "volumen", "kapacitet", "capacity", "prostornina", "velicina", "zapremnina"],
  vino: ["vino", "sorta", "wine", "sadrzaj", "naziv vina"],
  godiste: ["godiste", "berba", "letnik", "vintage", "godina"],
  tip: ["tip", "tip vina", "boja"],
  litara: ["litara", "stanje", "kolicina", "litri", "litrov", "trenutno", "litres", "liters", "volume", "l"],
};
export const norm = (s: unknown) => String(s ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/\(.*?\)/g, "").replace(/\s+/g, " ").trim();
export const broj = (s: unknown): number | null => {
  if (typeof s === "number") return Number.isFinite(s) ? s : null;
  const t = String(s ?? "").replace(/[lL]\s*$/, "").trim().replace(/\s/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", ".");
  if (t === "") return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
};

/** CSV ili tekst zalijepljen iz Excela. Razdjelnik se prepoznaje sam (tab, točka-zarez ili zarez). */
export function citajTekst(t: string): string[][] {
  const prvi = t.split(/\r?\n/).find((r) => r.trim()) || "";
  const d = prvi.includes("\t") ? "\t" : (prvi.match(/;/g) || []).length >= (prvi.match(/,/g) || []).length && prvi.includes(";") ? ";" : ",";
  const out: string[][] = [];
  let red: string[] = [], polje = "", nav = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (nav) { if (c === '"') { if (t[i + 1] === '"') { polje += '"'; i++; } else nav = false; } else polje += c; continue; }
    if (c === '"' && polje === "") { nav = true; continue; }
    if (c === d) { red.push(polje); polje = ""; continue; }
    if (c === "\n" || c === "\r") { if (c === "\r" && t[i + 1] === "\n") i++; red.push(polje); out.push(red); red = []; polje = ""; continue; }
    polje += c;
  }
  if (polje !== "" || red.length) { red.push(polje); out.push(red); }
  return out.map((r) => r.map((x) => x.trim())).filter((r) => r.some((x) => x !== ""));
}

/** Koji stupac je koje polje, prema zaglavlju. */
export function prepoznaj(zaglavlje: unknown[]): Partial<Record<Polje, number>> {
  const z = zaglavlje.map(norm), m: Partial<Record<Polje, number>> = {}, zauzeto = new Set<number>();
  const trazi = (tocno: boolean) => POLJA.forEach(([p]) => {
    if (m[p] != null) return;
    const i = z.findIndex((h, j) => !zauzeto.has(j) && h !== "" && SINONIMI[p].some((s) => (tocno ? h === s : h.startsWith(s + " ") || (s.length > 3 && h.includes(s)))));
    if (i >= 0) { m[p] = i; zauzeto.add(i); }
  });
  trazi(true); trazi(false);
  return m;
}
/** Izgleda li prvi redak kao zaglavlje (a ne kao podaci)? */
export const imaZaglavlje = (redovi: unknown[][]) => !!redovi.length && prepoznaj(redovi[0]).oznaka != null;

const MAT: [RegExp, string][] = [[/barri|barik/, "barrique"], [/jaj|egg/, "jaje"], [/epox|epoks/, "beton epoxy"], [/beton|concrete/, "beton"], [/drv|hrast|les|wood|oak/, "drvo"], [/plast|pvc|poli/, "plastika"], [/inox|inoks|celik|nehrd|rost|steel/, "inox"]];
const jeBacva = (s: string) => /bacv|barri|barik|bure|sod|barrel|fucij/.test(s);

export type RedUvoza = {
  red: number; oznaka: string; vrsta: "tank" | "bacva"; materijal: string; litraza: number | null; prostorija: string | null;
  /** id postojeće posude; null = nova */
  postojeca: string | null;
  vino: string | null; litara: number | null;
};
export type VinoUvoza = { kljuc: string; naziv: string; godiste: number | null; tip: "bijelo" | "ruzicasto" | "crno" | null; postojece: string | null };
export type PlanUvoza = { redovi: RedUvoza[]; vina: VinoUvoza[]; noveProstorije: string[]; /** tekst je hrvatski predložak s {0}, {1}; prikaz ga prevodi */
  greske: { red: number; tekst: string; a: (string | number)[] }[] };

/** Što bi uvoz napravio. `redovi` su podaci bez zaglavlja; `prviRed` je broj prvog retka u datoteci (za poruke). */
export function planUvoza(redovi: unknown[][], m: Partial<Record<Polje, number>>, data: Pick<Data, "posude" | "vina" | "prostorije">, prviRed = 2): PlanUvoza {
  const p: PlanUvoza = { redovi: [], vina: [], noveProstorije: [], greske: [] };
  const c = (r: unknown[], k: Polje) => (m[k] == null ? "" : String(r[m[k]!] ?? "").trim());
  const sobe = new Map(data.prostorije.filter((x) => x.aktivna).map((x) => [norm(x.naziv), x.naziv]));
  const vina = new Map<string, VinoUvoza>(), vidjeno = new Set<string>();
  redovi.forEach((r, i) => {
    const red = prviRed + i, g = (t: string, ...a: (string | number)[]) => p.greske.push({ red, tekst: t, a });
    if (!r.some((x) => String(x ?? "").trim() !== "")) return;
    const oznaka = c(r, "oznaka");
    if (!oznaka) return g("nema oznake posude");
    const vt = norm(c(r, "vrsta")), mt = norm(c(r, "materijal"));
    const vrsta: "tank" | "bacva" = jeBacva(vt) || (!vt && jeBacva(mt)) ? "bacva" : "tank";
    const materijal = MAT.find(([re]) => re.test(mt))?.[1] || (vrsta === "bacva" ? "barrique" : "inox");
    const litraza = broj(c(r, "litraza")), lit = m.litara == null ? null : broj(c(r, "litara"));
    const k = vrsta + "|" + norm(oznaka);
    if (vidjeno.has(k)) return g("posuda {0} se u tablici ponavlja", oznaka);
    const iste = data.posude.filter((x) => x.aktivna && norm(x.oznaka) === norm(oznaka));
    const post = iste.find((x) => x.vrsta === vrsta) || (m.vrsta == null && m.materijal == null && iste.length === 1 ? iste[0] : undefined);
    const lz = litraza ?? post?.litraza ?? null;
    if (!post && !(litraza && litraza > 0)) return g("nova posuda {0} nema litražu", oznaka);
    if (m.litara != null && c(r, "litara") !== "" && lit == null) return g("posuda {0}: „{1}” nije broj litara", oznaka, c(r, "litara"));
    if (lit != null && lit < 0) return g("posuda {0}: litara ne može biti manje od 0", oznaka);
    if (lit != null && lz != null && lit > lz) return g("posuda {0}: {1} L ne stane u {2} L", oznaka, lit, lz);
    let vinoK: string | null = null;
    let naziv = c(r, "vino"), god = broj(c(r, "godiste"));
    const uNazivu = naziv.match(/^(.*\S)\s+((?:19|20)\d\d)$/);
    if (uNazivu && god == null) { naziv = uNazivu[1]; god = Number(uNazivu[2]); }
    if ((lit || 0) > 0 && !naziv) return g("posuda {0}: ima litre, a nema vino", oznaka);
    if (naziv && (lit || 0) > 0) {
      vinoK = norm(naziv) + "|" + (god ?? "");
      if (!vina.has(vinoK)) {
        const kand = data.vina.filter((x) => norm(x.naziv) === norm(naziv) && (god == null || x.godiste === god)).sort((a, b) => Number(b.aktivno) - Number(a.aktivno) || (b.godiste || 0) - (a.godiste || 0));
        const tt = norm(c(r, "tip"));
        vina.set(vinoK, { kljuc: vinoK, naziv, godiste: god, tip: /crn|rdec|red/.test(tt) ? "crno" : /ruz|roz|ros/.test(tt) ? "ruzicasto" : /bijel|bel|white/.test(tt) ? "bijelo" : null, postojece: kand[0]?.id || null });
      }
    }
    vidjeno.add(k);
    const soba = c(r, "prostorija");
    if (soba && !sobe.has(norm(soba))) { sobe.set(norm(soba), soba); p.noveProstorije.push(soba); }
    p.redovi.push({ red, oznaka, vrsta: post ? post.vrsta : vrsta, materijal, litraza: lz, prostorija: soba ? sobe.get(norm(soba))! : null, postojeca: post?.id || null, vino: vinoK, litara: lit });
  });
  p.vina = [...vina.values()];
  return p;
}

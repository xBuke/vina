// Rad bez interneta.
//  1) Snimka: zadnje učitano stanje vinarije čuva se u IndexedDB, pa se aplikacija može otvoriti i bez signala.
//  2) Red: unosi koji idu kroz podrum_operacija (pretakanje, sredstvo, analiza, bilješka…) spremaju se na uređaju
//     i šalju redom kad se veza vrati. Svaki nosi vlastiti id, pa se isti unos ne može upisati dvaput.
//  3) Prije slanja se provjerava je li posuda još u stanju u kojem je bila kad je unos napravljen. Ako ju je netko
//     u međuvremenu promijenio, unos se NE šalje nego čeka da ga korisnik pogleda.
// Datoteka ne ovisi o Reactu ni o Supabaseu, da se slanje može provjeriti samostalno.
import type { Data, OpInput } from "./types";

export type Cek = {
  id: string;
  kada: string;
  o: OpInput;
  /** stanje posuda koje unos mijenja, kakvo je bilo u trenutku unosa */
  prije: { posuda: string; vino: string | null; litara: number | null }[];
  /** slanje je već jednom pokušano (odgovor se mogao izgubiti) */
  pokusaj?: boolean;
  /** zašto nije poslan; takav unos čeka odluku korisnika */
  greska?: string;
};

export const jeMrezna = (m: string | undefined | null) => /fetch|network|load failed|networkerror|timeout|offline/i.test(m || "");
export const noviId = () => (typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : "xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx".replace(/[x8]/g, (c) => { const r = (Math.random() * 16) | 0; return (c === "x" ? r : (r & 3) | 8).toString(16); }));

const kljucReda = (vid: string) => `podrum-red:${vid}`;
export function ucitajRed(vid: string): Cek[] {
  try { const r = JSON.parse(localStorage.getItem(kljucReda(vid)) || "[]"); return Array.isArray(r) ? r : []; } catch { return []; }
}
export function spremiRed(vid: string, red: Cek[]) {
  try { if (red.length) localStorage.setItem(kljucReda(vid), JSON.stringify(red)); else localStorage.removeItem(kljucReda(vid)); } catch { /* */ }
}

const danas = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const isto = (a: number | null | undefined, b: number | null | undefined) => Math.abs(Number(a || 0) - Number(b || 0)) < 0.0005;

/** Stanje kakvo će biti kad se unosi iz reda upišu. Mijenja se samo ono što korisnik odmah mora vidjeti. */
export function primijeni(base: Data, red: Cek[], userId: string, ime: string): Data {
  if (!red.length) return base;
  const posude = base.posude.map((p) => ({ ...p }));
  const poId = new Map(posude.map((p) => [p.id, p]));
  const operacije = [...base.operacije], stavke = [...base.stavke], analize = [...base.analize], boce = [...base.boce], dodaci = [...base.dodaci];
  let n = -1;
  red.forEach((c) => {
    const o = c.o, datum = o.datum || danas();
    operacije.unshift({ id: c.id, vinarija_id: base.vinarija.id, datum, kada: c.kada, vrsta: o.vrsta, opis: o.opis, vino_id: o.vino || null, user_id: userId, ime, ponistava: null, ponistena_s: null, ceka: true });
    (o.stavke || []).forEach((s) => {
      const p = poId.get(s.posuda);
      if (!p) return;
      stavke.push({ id: n--, operacija_id: c.id, posuda_id: p.id, vino_prije: p.vino_id, litara_prije: p.litara, vino_poslije: s.litara > 0 ? s.vino : null, litara_poslije: s.litara });
      p.vino_id = s.litara > 0 ? s.vino : null; p.litara = s.litara;
    });
    (o.dodaci || []).forEach((d) => dodaci.push({ id: n--, operacija_id: c.id, sredstvo: d.sredstvo, doza_g_hl: d.doza, grama: d.grama }));
    (o.boce || []).forEach((b) => boce.push({ id: n--, operacija_id: c.id, vino_id: b.vino, kolicina: b.kolicina, format: b.format ?? 0.75, faza: b.faza || "prodaja", serija_id: b.serija || null }));
    if (o.analiza) {
      const a = o.analiza, br = (k: string) => (a[k] == null || a[k] === "" ? null : Number(a[k]));
      analize.unshift({
        id: "cek-" + c.id, operacija_id: c.id, vino_id: a.vino || o.vino || null, posuda_id: a.posuda || null, datum, izvor: a.izvor || "vlastito", laboratorij: a.laboratorij || null,
        babo: br("babo"), ostatak_secera: br("ostatak_secera"), uk_kiselina: br("uk_kiselina"), ph: br("ph"), yan: br("yan"), alkohol: br("alkohol"), hlapive: br("hlapive"),
        so2_slobodni: br("so2_slobodni"), so2_ukupni: br("so2_ukupni"), napomena: a.napomena || null, dodatno: a.dodatno || null, parcela_id: a.parcela || null,
      });
    }
  });
  return { ...base, posude, operacije, stavke, analize, boce, dodaci };
}

/** Stanje posuda koje unos dira, zapisano uz unos da se pri slanju može provjeriti. */
export function stanjePrije(data: Data, o: OpInput): Cek["prije"] {
  return (o.stavke || []).map((s) => { const p = data.posude.find((x) => x.id === s.posuda); return { posuda: s.posuda, vino: p?.vino_id ?? null, litara: p?.litara ?? null }; });
}

export type IshodSlanja = { red: Cek[]; poslano: number; stalo: boolean };

/**
 * Šalje red po redu. `ucitaj` vraća svježe stanje s poslužitelja, `posalji` šalje jedan unos i vraća grešku (ili null).
 * Vraća red koji ostaje (neposlani zbog veze i oni s greškom).
 */
export async function posaljiRed(red: Cek[], ucitaj: () => Promise<Data>, posalji: (c: Cek) => Promise<string | null>, userId: string, ime: string, spremi: (r: Cek[]) => void): Promise<IshodSlanja> {
  let stanje: Data;
  try { stanje = await ucitaj(); } catch { return { red, poslano: 0, stalo: true }; }
  const ostaje: Cek[] = [];
  let poslano = 0, stalo = false;
  const upisane = new Set(stanje.operacije.map((x) => x.id));
  for (let i = 0; i < red.length; i++) {
    const c = red[i];
    if (stalo || c.greska) { ostaje.push(c); continue; }
    if (upisane.has(c.id)) { poslano++; continue; } // već je upisan (odgovor se prošli put izgubio)
    const ime1 = (id: string) => stanje.posude.find((p) => p.id === id)?.oznaka || "?";
    const drugacije = c.prije.find((p) => { const s = stanje.posude.find((x) => x.id === p.posuda); return !s || (s.vino_id ?? null) !== (p.vino ?? null) || !isto(s.litara, p.litara); });
    if (drugacije) {
      // poruku slaže prikaz (components/Veza.tsx), ovdje je samo razlog i oznaka posude
      ostaje.push({ ...c, greska: `${c.pokusaj ? "@nesigurno" : "@promijenjeno"}:${ime1(drugacije.posuda)}` });
      continue;
    }
    spremi([...ostaje, { ...c, pokusaj: true }, ...red.slice(i + 1)]);
    const g = await posalji(c);
    if (g == null) { poslano++; stanje = primijeni(stanje, [c], userId, ime); continue; }
    if (jeMrezna(g)) { stalo = true; ostaje.push({ ...c, pokusaj: true }); continue; }
    ostaje.push({ ...c, greska: g });
  }
  spremi(ostaje);
  return { red: ostaje, poslano, stalo };
}

/* ───────────── snimka u IndexedDB ───────────── */
export type Snimka = { vid: string; userId: string; data: Data; kada: string };
const BAZA = "podrum-offline", SPREMISTE = "snimke";
function otvori(): Promise<IDBDatabase> {
  return new Promise((ok, ne) => {
    const r = indexedDB.open(BAZA, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(SPREMISTE);
    r.onsuccess = () => ok(r.result); r.onerror = () => ne(r.error);
  });
}
export async function spremiSnimku(s: Snimka) {
  try { const db = await otvori(); await new Promise<void>((ok, ne) => { const t = db.transaction(SPREMISTE, "readwrite"); t.objectStore(SPREMISTE).put(s, s.vid); t.oncomplete = () => ok(); t.onerror = () => ne(t.error); }); db.close(); } catch { /* bez snimke aplikacija radi kao i prije */ }
}
export async function ucitajSnimku(vid: string): Promise<Snimka | null> {
  try { const db = await otvori(); const s = await new Promise<Snimka | null>((ok, ne) => { const r = db.transaction(SPREMISTE).objectStore(SPREMISTE).get(vid); r.onsuccess = () => ok(r.result || null); r.onerror = () => ne(r.error); }); db.close(); return s; } catch { return null; }
}
export async function obrisiSnimke() {
  try { const db = await otvori(); await new Promise<void>((ok) => { const t = db.transaction(SPREMISTE, "readwrite"); t.objectStore(SPREMISTE).clear(); t.oncomplete = () => ok(); t.onerror = () => ok(); }); db.close(); } catch { /* */ }
}

/** Tko je zadnji bio prijavljen i u kojim je vinarijama: treba za otvaranje bez veze, kad se prijava ne može osvježiti. */
export type Zadnji = { userId: string; email: string; vid: string; clanstva: any[] };
export function spremiZadnjeg(z: Zadnji) { try { localStorage.setItem("podrum-zadnji", JSON.stringify(z)); } catch { /* */ } }
export function zadnji(): Zadnji | null { try { return JSON.parse(localStorage.getItem("podrum-zadnji") || "null"); } catch { return null; } }
export function zaboraviZadnjeg() { try { localStorage.removeItem("podrum-zadnji"); } catch { /* */ } }

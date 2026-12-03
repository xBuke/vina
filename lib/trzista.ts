// Tržišta (države) u kojima se Podrum nudi. Tržište određuje demonstracijsku vinariju,
// poslovne primjere i dostupne lokalne obrasce. Jezik sučelja bira se odvojeno (lib/jezici.ts).
// Sve što se razlikuje po državi stoji ovdje, na jednom mjestu.

export type Trziste = "hr" | "si" | "rs" | "ba" | "me" | "mk" | "al";
export type Valuta = "EUR" | "RSD" | "BAM" | "MKD" | "ALL";
export type KljucPredloska = "hr" | "rs" | "si" | "zajednicki";
/** dostupno: radi u aplikaciji · pilot: slažemo s prvim vinarijama · nema: nije u planu ove iteracije */
export type Dostupnost = "dostupno" | "pilot" | "nema";

export type TrzisteProfil = {
  kod: Trziste;
  /** ISO oznaka države, za signal s mreže i jezik preglednika */
  iso: string;
  /** vremenska zona kao slab signal države kad nema drugog */
  zona: string;
  /** naziv države na njezinu jeziku, za izbornik */
  naziv: string;
  /** jezik sučelja koji predlažemo kad posjetitelj nema svoj izbor */
  jezik: "hr" | "en" | "sl" | "sr" | "mk" | "sq";
  /** koji demo predložak otvara ovo tržište */
  predlozak: KljucPredloska;
  /** valuta u kojoj vinarija iz te države upisuje prodaju vina i otkup grožđa */
  valutaZapisa: Valuta;
  obrasci: {
    /** hrvatska Izjava o berbi, zalihama i proizvodnji (AGRONET) */
    izjaveHR: boolean;
    /** odabir parcela s hrvatskog ARKOD-a */
    arkod: boolean;
    /** nacionalne evidencije za tu državu */
    lokalni: Dostupnost;
  };
};

export const TRZISTA: TrzisteProfil[] = [
  { kod: "hr", iso: "HR", zona: "Europe/Zagreb", naziv: "Hrvatska", jezik: "hr", predlozak: "hr", valutaZapisa: "EUR", obrasci: { izjaveHR: true, arkod: true, lokalni: "dostupno" } },
  { kod: "si", iso: "SI", zona: "Europe/Ljubljana", naziv: "Slovenija", jezik: "sl", predlozak: "si", valutaZapisa: "EUR", obrasci: { izjaveHR: false, arkod: false, lokalni: "pilot" } },
  { kod: "rs", iso: "RS", zona: "Europe/Belgrade", naziv: "Srbija", jezik: "sr", predlozak: "rs", valutaZapisa: "RSD", obrasci: { izjaveHR: false, arkod: false, lokalni: "pilot" } },
  { kod: "ba", iso: "BA", zona: "Europe/Sarajevo", naziv: "Bosna i Hercegovina", jezik: "hr", predlozak: "zajednicki", valutaZapisa: "BAM", obrasci: { izjaveHR: false, arkod: false, lokalni: "pilot" } },
  { kod: "me", iso: "ME", zona: "Europe/Podgorica", naziv: "Crna Gora", jezik: "sr", predlozak: "zajednicki", valutaZapisa: "EUR", obrasci: { izjaveHR: false, arkod: false, lokalni: "pilot" } },
  { kod: "mk", iso: "MK", zona: "Europe/Skopje", naziv: "Северна Македонија", jezik: "mk", predlozak: "zajednicki", valutaZapisa: "MKD", obrasci: { izjaveHR: false, arkod: false, lokalni: "pilot" } },
  { kod: "al", iso: "AL", zona: "Europe/Tirane", naziv: "Shqipëria", jezik: "sq", predlozak: "zajednicki", valutaZapisa: "ALL", obrasci: { izjaveHR: false, arkod: false, lokalni: "pilot" } },
];

export const trziste = (kod: string | null | undefined): TrzisteProfil | undefined => TRZISTA.find((t) => t.kod === String(kod || "").toLowerCase());
export const PODRAZUMIJEVANO: Trziste = "hr";

/** Stabilna poveznica za tržište, npr. za kampanju ili poruku vinariji. */
export const poveznicaTrzista = (kod: Trziste, osnova = "https://podrum.mangai.hr") => `${osnova}/?market=${kod}`;

const KLJUC = "podrum-trziste";

/** Tržište izričito zadano u poveznici (?market=rs). */
export function trzisteIzPoveznice(search: string): Trziste | null {
  try { return trziste(new URLSearchParams(search).get("market"))?.kod ?? null; } catch { return null; }
}
/** Tržište koje je posjetitelj ranije sam odabrao. */
export function spremljenoTrziste(): Trziste | null {
  try { return trziste(localStorage.getItem(KLJUC))?.kod ?? null; } catch { return null; }
}
export function spremiTrziste(k: Trziste) { try { localStorage.setItem(KLJUC, k); } catch { /* */ } }

/** Prijedlog iz onoga što preglednik sam kaže: regija u jeziku, pa vremenska zona. Bez GPS-a. */
export function trzisteIzPreglednika(): Trziste | null {
  try {
    for (const l of navigator.languages || [navigator.language]) {
      const iso = (l.split("-")[1] || "").toUpperCase();
      const t = TRZISTA.find((x) => x.iso === iso);
      if (t) return t.kod;
    }
    const z = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return TRZISTA.find((x) => x.zona === z)?.kod ?? null;
  } catch { return null; }
}
/** Prijedlog prema državi iz koje dolazi zahtjev (zaglavlje poslužitelja), ako je dostupno. */
export async function trzisteIzMreze(): Promise<Trziste | null> {
  try {
    const j = await (await fetch("/api/trziste", { cache: "no-store" })).json();
    return TRZISTA.find((x) => x.iso === String(j.c || "").toUpperCase())?.kod ?? null;
  } catch { return null; }
}

const ZNAK: Record<Valuta, string> = { EUR: "€", RSD: "RSD", BAM: "KM", MKD: "ден", ALL: "L" };
export const znakValute = (v: Valuta) => ZNAK[v];

import type { Data } from "./types";

/** Operacije koje se računaju (bez pogrešnih koje su poništene i bez samih poništenja). */
function vazece(data: Data) {
  const iskljuci = new Set<string>();
  data.operacije.forEach((o) => { if (o.ponistena_s) { iskljuci.add(o.id); iskljuci.add(o.ponistena_s); } });
  return new Map(data.operacije.filter((o) => !iskljuci.has(o.id)).map((o) => [o.id, o]));
}

/** Stanje svake posude na kraju zadanog dana, iz knjige operacija. */
export function stanjeNaDan(data: Data, datum: string) {
  const ops = vazece(data);
  const zad = new Map<string, { kljuc: string; vino: string | null; litara: number }>();
  data.stavke.forEach((s) => {
    const o = ops.get(s.operacija_id);
    if (!o || o.datum > datum) return;
    const k = `${o.datum}|${o.kada}|${String(s.id).padStart(12, "0")}`;
    const prev = zad.get(s.posuda_id);
    if (!prev || k > prev.kljuc) zad.set(s.posuda_id, { kljuc: k, vino: s.vino_poslije, litara: Number(s.litara_poslije || 0) });
  });
  return zad;
}

/** Litre u bocama po vinu na kraju dana (zaliha za prodaju, bez arhive). */
export function boceNaDan(data: Data, datum: string) {
  const ops = vazece(data);
  const m = new Map<string, number>();
  data.boce.forEach((b) => {
    const o = ops.get(b.operacija_id);
    if (!o || o.datum > datum) return;
    m.set(b.vino_id, (m.get(b.vino_id) || 0) + b.kolicina * Number(b.format || 0.75));
  });
  return m;
}

export function arhivaNaDan(data: Data, datum: string) {
  const ops = vazece(data);
  const m = new Map<string, number>(); // vino_id -> litre
  data.arhivaKretanja.forEach((k) => {
    const o = ops.get(k.operacija_id);
    if (!o || o.datum > datum) return;
    const a = data.arhiva.find((x) => x.id === k.arhiva_id);
    if (!a) return;
    const key = a.vino_id || "arhiva:" + a.naziv + (a.godiste || "");
    m.set(key, (m.get(key) || 0) + k.kolicina * Number(a.format));
  });
  return m;
}

export type Kategorija = "bijelo" | "crno_ruzicasto" | "nepoznato";
export function kategorijaVina(tip: string | null | undefined): Kategorija {
  if (tip === "bijelo") return "bijelo";
  if (tip === "crno" || tip === "ruzicasto") return "crno_ruzicasto";
  return "nepoznato";
}
export const KATEGORIJE: Record<Kategorija, string> = { bijelo: "Bijelo", crno_ruzicasto: "Crno i ružičasto", nepoznato: "Tip nije upisan" };

// Trošak po litri i po boci. Sve se računa iz onoga što je već upisano:
//   trošak vina = troškovi upisani uz to vino + udio općih troškova godišta (dijele se po litrama)
//   trošak boce = trošak po litri × veličina boce + ambalaža po boci
// Litre vina = što je sada u posudama + što je napunjeno u boce + što je prodano u rinfuzi. Gubici time poskupljuju litru, kako i treba.
import type { Data, Trosak, Vino, VrstaTroska } from "./types";

export const VRSTE_TROSKA: [VrstaTroska, string][] = [
  ["grozdje", "Grožđe"], ["rad", "Rad"], ["sredstva", "Enološka sredstva"], ["rezije", "Režije"], ["oprema", "Oprema i bačve"], ["ostalo", "Ostalo"],
];
export const vrstaTroskaIme = (v: string) => VRSTE_TROSKA.find(([k]) => k === v)?.[1] || v;

export type TrosakVina = {
  vino: Vino;
  litara: number; uPosudama: number; napunjenoL: number; rinfuzaL: number;
  izravno: number; udio: number; ukupno: number;
  /** izravni troškovi + udio općih, po vrsti */
  poVrsti: Record<VrstaTroska, number>;
  poLitri: number | null;
  ambalaza: number | null;
  /** odakle je cijena ambalaže: stvarna punjenja ovog vina, prosjek svih punjenja ili cjenik nabave */
  ambalazaIzvor: "punjenja" | "prosjek" | "cjenik" | null;
  /** boca 0,75 L */
  poBoci: number | null;
  prodajna: number | null;
  stavke: Trosak[];
};

const prazno = (): Record<VrstaTroska, number> => ({ grozdje: 0, rad: 0, sredstva: 0, rezije: 0, oprema: 0, ostalo: 0 });

/** Prosječna nabavna cijena po komadu (ponderirana količinom), po materijalu. */
export function cijeneMaterijala(data: Data) {
  const z = new Map<string, { k: number; i: number }>();
  data.materijalKretanja.forEach((x) => {
    if (x.obrisano || x.razlog !== "nabava" || x.cijena == null || !(x.kolicina > 0)) return;
    const r = z.get(x.materijal_id) || { k: 0, i: 0 };
    r.k += x.kolicina; r.i += x.kolicina * Number(x.cijena); z.set(x.materijal_id, r);
  });
  return new Map([...z].map(([id, r]) => [id, r.i / r.k]));
}

export function obracun(data: Data) {
  const aktivne = new Map(data.operacije.filter((o) => !o.ponistena_s && o.vrsta !== "ponistenje").map((o) => [o.id, o]));
  const cijene = cijeneMaterijala(data);
  const troskovi = data.troskovi.filter((t) => !t.obrisano);

  // litre po vinu
  const uPos = new Map<string, number>(), nap = new Map<string, number>(), rinf = new Map<string, number>();
  const plus = (m: Map<string, number>, k: string, n: number) => m.set(k, (m.get(k) || 0) + n);
  data.posude.forEach((p) => { if (p.aktivna && p.vino_id && (p.litara || 0) > 0) plus(uPos, p.vino_id, p.litara || 0); });
  const bocaPoOp = new Map<string, number>();
  data.boce.forEach((b) => {
    const o = aktivne.get(b.operacija_id);
    if (!o || b.kolicina <= 0 || (o.vrsta !== "punjenje" && o.vrsta !== "unos_boca")) return;
    plus(nap, b.vino_id, b.kolicina * Number(b.format || 0.75));
    if (o.vrsta === "punjenje") plus(bocaPoOp, b.operacija_id, b.kolicina);
  });
  const prodBoca = new Map<string, { k: number; i: number }>();
  data.prodaje.forEach((p) => {
    if (!p.vino_id || !aktivne.has(p.operacija_id)) return;
    if (p.jedinica === "L") plus(rinf, p.vino_id, Number(p.kolicina));
    else { const r = prodBoca.get(p.vino_id) || { k: 0, i: 0 }; r.k += Number(p.kolicina); r.i += Number(p.kolicina) * Number(p.cijena); prodBoca.set(p.vino_id, r); }
  });
  const litara = (id: string) => (uPos.get(id) || 0) + (nap.get(id) || 0) + (rinf.get(id) || 0);

  // ambalaža: stvarna potrošnja pri punjenjima × prosječna nabavna cijena
  const ambPoVinu = new Map<string, { boca: number; iznos: number }>();
  let sveBoca = 0, sveIznos = 0;
  const trosakOp = new Map<string, number>();
  data.materijalKretanja.forEach((k) => {
    if (k.obrisano || !k.operacija_id || k.kolicina >= 0) return;
    const c = cijene.get(k.materijal_id);
    if (c != null) plus(trosakOp, k.operacija_id, -k.kolicina * c);
  });
  trosakOp.forEach((iznos, opId) => {
    const o = aktivne.get(opId), boca = bocaPoOp.get(opId) || 0;
    if (!o || !o.vino_id || !boca) return;
    const r = ambPoVinu.get(o.vino_id) || { boca: 0, iznos: 0 };
    r.boca += boca; r.iznos += iznos; ambPoVinu.set(o.vino_id, r);
    sveBoca += boca; sveIznos += iznos;
  });
  // cjenik: uobičajeni komplet za bocu 0,75 L po nabavnim cijenama
  const akt = data.materijal.filter((m) => m.aktivan && cijene.has(m.id));
  const prvi = (f: (m: (typeof akt)[number]) => boolean) => { const m = akt.find(f); return m ? cijene.get(m.id)! / Math.max(1, Number(m.boca_po_komadu) || 1) : 0; };
  const cjenik = prvi((m) => m.vrsta === "boca" && Number(m.format) === 0.75) + prvi((m) => m.vrsta === "cep") + prvi((m) => m.vrsta === "kapica")
    + akt.filter((m) => m.vrsta === "etiketa").reduce((s, m) => s + cijene.get(m.id)!, 0) + prvi((m) => m.vrsta === "karton" && (m.format == null || Number(m.format) === 0.75));

  // opći troškovi po godištu
  const opci = new Map<number, Record<VrstaTroska, number>>();
  troskovi.forEach((t) => { if (!t.vino_id && t.godiste != null) { const r = opci.get(t.godiste) || prazno(); r[t.vrsta] += t.iznos; opci.set(t.godiste, r); } });
  const litaraGodista = new Map<number, number>();
  data.vina.forEach((v) => { if (v.godiste != null) litaraGodista.set(v.godiste, (litaraGodista.get(v.godiste) || 0) + litara(v.id)); });

  const vina = new Map<string, TrosakVina>();
  data.vina.forEach((v) => {
    const l = litara(v.id);
    const stavke = troskovi.filter((t) => t.vino_id === v.id);
    const poVrsti = prazno();
    stavke.forEach((t) => { poVrsti[t.vrsta] += t.iznos; });
    const izravno = stavke.reduce((s, t) => s + t.iznos, 0);
    let udio = 0;
    const og = v.godiste != null ? opci.get(v.godiste) : undefined, lg = v.godiste != null ? litaraGodista.get(v.godiste) || 0 : 0;
    if (og && lg > 0 && l > 0) (Object.keys(og) as VrstaTroska[]).forEach((k) => { const d = (og[k] * l) / lg; poVrsti[k] += d; udio += d; });
    const ukupno = izravno + udio;
    const poLitri = l > 0 && ukupno > 0 ? ukupno / l : null;
    const a = ambPoVinu.get(v.id);
    const [ambalaza, ambalazaIzvor]: [number | null, TrosakVina["ambalazaIzvor"]] =
      a && a.boca > 0 ? [a.iznos / a.boca, "punjenja"] : sveBoca > 0 ? [sveIznos / sveBoca, "prosjek"] : cjenik > 0 ? [cjenik, "cjenik"] : [null, null];
    const pb = prodBoca.get(v.id);
    vina.set(v.id, {
      vino: v, litara: l, uPosudama: uPos.get(v.id) || 0, napunjenoL: nap.get(v.id) || 0, rinfuzaL: rinf.get(v.id) || 0,
      izravno, udio, ukupno, poVrsti, poLitri, ambalaza, ambalazaIzvor,
      poBoci: poLitri == null ? null : poLitri * 0.75 + (ambalaza || 0),
      prodajna: pb && pb.k > 0 ? pb.i / pb.k : null, stavke,
    });
  });
  const opciUkupno = (g: number) => Object.values(opci.get(g) || prazno()).reduce((s, x) => s + x, 0);
  return { vina, opciUkupno, litaraGodista };
}

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").trim();

/** Grožđe iz berbe koje po sorti i godini pripada vinu. Ako više vina istog godišta nosi istu sortu, dijeli se po litrama. */
export function prijedlogGrozdja(data: Data, v: Vino, litaraVina: (id: string) => number) {
  if (v.godiste == null || data.troskovi.some((t) => !t.obrisano && t.vino_id === v.id && t.vrsta === "grozdje")) return null;
  const naziv = norm(v.naziv);
  const redovi = data.berba.filter((b) => !b.obrisano && b.sorta && (b.datum || b.created_at).slice(0, 4) === String(v.godiste) && naziv.startsWith(norm(b.sorta)));
  if (!redovi.length) return null;
  const sorta = redovi[0].sorta!;
  const ista = data.vina.filter((x) => x.godiste === v.godiste && norm(x.naziv).startsWith(norm(sorta)));
  const sveL = ista.reduce((s, x) => s + litaraVina(x.id), 0), moje = litaraVina(v.id);
  const dio = ista.length <= 1 || sveL <= 0 ? 1 : moje / sveL;
  const kup = redovi.filter((b) => b.porijeklo === "kupljeno"), vl = redovi.filter((b) => b.porijeklo !== "kupljeno");
  const kg = (a: typeof redovi) => a.reduce((s, b) => s + Number(b.kg), 0);
  const kupIznos = kup.reduce((s, b) => s + Number(b.kg) * Number(b.cijena_kg || 0), 0);
  return {
    sorta, dio, dijeliSe: ista.length > 1,
    kupljenoKg: Math.round(kg(kup) * dio), kupljenoCijena: kg(kup) > 0 && kupIznos > 0 ? kupIznos / kg(kup) : null,
    vlastitoKg: Math.round(kg(vl) * dio),
  };
}

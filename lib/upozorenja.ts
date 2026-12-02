import { ndviIzSpremnika, zaostaju, type NdviTocka } from "./ndvi";
import type { Data } from "./types";
import { dana, fd, num, vinoIme } from "./format";
import { zadnjaAnaliza } from "./analize";

export type Upozorenje = { k: string; tezina: 1 | 2 | 3; ikona: string; tekst: string; akcija?: { kind: string; [k: string]: any }; view?: string };

/** Dug prema dobavljačima: (kg × cijena) − isplate. */
export function dugovanja(data: Data) {
  const m = new Map<string, { kg: number; iznos: number; placeno: number }>();
  data.berba.filter((b) => !b.obrisano && b.porijeklo === "kupljeno" && b.dobavljac_id).forEach((b) => {
    const r = m.get(b.dobavljac_id!) || { kg: 0, iznos: 0, placeno: 0 };
    r.kg += Number(b.kg); r.iznos += Number(b.kg) * Number(b.cijena_kg || 0);
    m.set(b.dobavljac_id!, r);
  });
  data.isplate.filter((i) => !i.obrisano).forEach((i) => {
    const r = m.get(i.dobavljac_id) || { kg: 0, iznos: 0, placeno: 0 };
    r.placeno += Number(i.iznos);
    m.set(i.dobavljac_id, r);
  });
  return m;
}

/** Karenca koja još traje, po tabli. */
export function aktivneKarence(data: Data) {
  const out: { parcela: string; do: string; sredstvo: string }[] = [];
  data.zastita.filter((z) => !z.obrisano && z.karenca_dana).forEach((z) => {
    const d = new Date(z.datum + "T12:00:00"); d.setDate(d.getDate() + Number(z.karenca_dana));
    const iso = d.toISOString().slice(0, 10);
    if ((dana(iso) ?? 1) <= 0) z.parcele.forEach((p) => out.push({ parcela: p, do: iso, sredstvo: z.sredstvo }));
  });
  return out;
}

/** Temperatura izvan granica (zadnje mjerenje u 12 h). */
export function temperatureIzvan(data: Data) {
  const out: { posuda: string; t: number; min: number | null; max: number | null }[] = [];
  const vidjeno = new Set<string>();
  for (const m of data.mjerenja) {
    if (m.vrsta !== "temp" || vidjeno.has(m.posuda_id)) continue;
    vidjeno.add(m.posuda_id);
    if (Date.now() - new Date(m.kada).getTime() > 12 * 3600e3) continue;
    const p = data.posude.find((x) => x.id === m.posuda_id);
    if (!p) continue;
    if ((p.temp_max != null && m.vrijednost > p.temp_max) || (p.temp_min != null && m.vrijednost < p.temp_min)) out.push({ posuda: p.id, t: m.vrijednost, min: p.temp_min, max: p.temp_max });
  }
  return out;
}

export function svaUpozorenja(data: Data): Upozorenje[] {
  const out: Upozorenje[] = [];
  const v = (id: string | null) => vinoIme(data.vina.find((x) => x.id === id));
  const pos = (id: string) => data.posude.find((p) => p.id === id);

  temperatureIzvan(data).forEach((t) => {
    const p = pos(t.posuda)!;
    out.push({ k: "t" + t.posuda, tezina: 3, ikona: "temp", tekst: `${p.oznaka}: ${num(t.t, 1)} °C (granica ${t.min ?? "–"}–${t.max ?? "–"} °C)`, akcija: { kind: "posuda", id: p.id } });
  });

  if (typeof window !== "undefined") {
    const sGeom = data.parcele.filter((p) => p.aktivna && p.geom);
    const m = new Map<string, NdviTocka[]>();
    sGeom.forEach((p) => { const t = ndviIzSpremnika(p); if (t) m.set(p.id, t); });
    const slabe = zaostaju(sGeom, m);
    if (slabe.length) out.push({ k: "ndvi", tezina: 1, ikona: "vinograd", tekst: slabe.length === 1 ? `Tabla ${slabe[0].parcela.oznaka} je na satelitskoj snimci manje zelena od ostalih (NDVI ${num(slabe[0].v, 2)}, ostali oko ${num(slabe[0].prosjek, 2)}).` : `${slabe.length} table su na satelitskoj snimci manje zelene od ostalih: ${slabe.map((x) => x.parcela.oznaka).join(", ")}.`, ...(slabe.length === 1 ? { akcija: { kind: "parcela", id: slabe[0].parcela.id } } : { view: "vinograd" }) } as any);
  }

  const danas = new Date().toISOString().slice(0, 10);
  // ambalaža pri kraju
  const mst = new Map<string, number>();
  (data.materijalKretanja || []).forEach((k) => { if (!k.obrisano) mst.set(k.materijal_id, (mst.get(k.materijal_id) || 0) + Number(k.kolicina)); });
  const nisko = (data.materijal || []).filter((m) => m.aktivan && m.min_zaliha != null && (mst.get(m.id) || 0) < Number(m.min_zaliha) && data.materijalKretanja.some((k) => k.materijal_id === m.id && !k.obrisano && ["nabava", "ispravak", "pocetno"].includes(k.razlog)));
  if (nisko.length) out.push({ k: "amb", tezina: 1, ikona: "boca", tekst: `Ambalaža pri kraju: ${nisko.map((m) => `${m.naziv} (${num(mst.get(m.id) || 0, 0)})`).join(", ")}.`, view: "skladiste" } as any);
  // boce spremne za prodaju
  const sst = new Map<string, number>();
  (data.boce || []).forEach((b) => { if (b.serija_id && b.faza === "odlezavanje") sst.set(b.serija_id, (sst.get(b.serija_id) || 0) + b.kolicina); });
  (data.serije || []).filter((s) => s.izlazak && s.izlazak <= danas && (sst.get(s.id) || 0) > 0).forEach((s) => {
    out.push({ k: "ser" + s.id, tezina: 1, ikona: "boca", tekst: `Spremno za prodaju: ${num(sst.get(s.id) || 0, 0)} boca ${v(s.vino_id)} (planirani izlazak ${fd(s.izlazak)}).`, akcija: { kind: "serija", id: s.id } } as any);
  });
  data.zadaci.filter((z) => (z.status === "otvoren" || z.status === "u_tijeku") && z.rok && z.rok < danas).forEach((z) => {
    out.push({ k: "z" + z.id, tezina: 2, ikona: "zadaci", tekst: `Kasni zadatak: ${z.naslov} (rok ${fd(z.rok)})`, akcija: { kind: "zadatak", id: z.id } });
  });

  const kg = new Map<string, { do: string; sredstvo: string; parcele: string[] }>();
  aktivneKarence(data).forEach((k) => { const key = k.do + "|" + k.sredstvo; const r = kg.get(key) || { do: k.do, sredstvo: k.sredstvo, parcele: [] }; r.parcele.push(k.parcela); kg.set(key, r); });
  kg.forEach((r, key) => {
    const imena = r.parcele.map((id) => data.parcele.find((x) => x.id === id)?.oznaka || "?");
    out.push({ k: "k" + key, tezina: 2, ikona: "sprej", tekst: `Karenca do ${fd(r.do)} (${r.sredstvo}): ${imena.length > 4 ? `${imena.length} tabli` : imena.join(", ")}. Ne brati prije.`, ...(r.parcele.length === 1 ? { akcija: { kind: "parcela", id: r.parcele[0] } } : { view: "vinograd" }) });
  });

  data.posude.filter((p) => p.aktivna).forEach((p) => {
    const l = p.litara || 0;
    if (p.status === "brett" && l > 0) out.push({ k: "b" + p.id, tezina: 2, ikona: "upozorenje", tekst: `${p.oznaka}: sumnja na Brett, a u bačvi je ${v(p.vino_id)}`, akcija: { kind: "posuda", id: p.id } });
    if (p.litara == null) out.push({ k: "n" + p.id, tezina: 1, ikona: "podrum", tekst: `${p.oznaka}: nije upisana količina`, akcija: { kind: "posuda", id: p.id } });
    if (p.litraza != null && l > p.litraza) out.push({ k: "x" + p.id, tezina: 2, ikona: "podrum", tekst: `${p.oznaka}: upisano više nego što stane`, akcija: { kind: "posuda", id: p.id } });
  });

  const uPodrumu = new Set(data.posude.filter((p) => p.aktivna && (p.litara || 0) > 0 && p.vino_id).map((p) => p.vino_id!));
  const bez = [...uPodrumu].filter((id) => { const a = zadnjaAnaliza(data.analize, data.operacije, id); return !a || (dana(a.datum) ?? 99) > 30; });
  if (bez.length) out.push({ k: "an", tezina: 1, ikona: "vina", tekst: `${bez.length} ${bez.length === 1 ? "vino nema" : "vina nemaju"} analizu u zadnjih 30 dana`, view: "vina" });

  let dug = 0;
  dugovanja(data).forEach((r) => (dug += Math.max(0, r.iznos - r.placeno)));
  if (dug > 0.5) out.push({ k: "dug", tezina: 1, ikona: "novac", tekst: `Za grožđe se dobavljačima još duguje ${num(dug, 2)} €`, view: "berba" });

  return out.sort((a, b) => b.tezina - a.tezina);
}

"use client";
// Pregled vizualnog sustava posuda: svi oblici, stanja i veličine na jednom mjestu, plus cijeli plan demo predloška.
// Služi za provjeru crteža (i u sivim tonovima) bez prijave. Koristi iste komponente kao naslovnica i radni plan.
import { useState } from "react";
import { PREDLOSCI, uPodatke } from "@/lib/predlosci";
import { T, JEZICI, type Jezik } from "@/lib/jezici";
import type { Posuda } from "@/lib/types";
import type { KljucPredloska } from "@/lib/trzista";
import { PosudaCrtez } from "@/components/Vessel";
import { PlanBacve, PlanTankovi, bacveSazetak, opisPosude } from "@/components/PlanPodruma";

const osnova = (o: Partial<Posuda>): Posuda => ({ id: "x", vinarija_id: "x", prostorija_id: null, oznaka: "T", vrsta: "tank", materijal: "inox", litraza: 3000, vino_id: null, litara: 0, status: "ok", proizvodjac: null, model: null, paljenje: null, hrast: null, godina: null, napomena: null, aktivna: true, redoslijed: 0, temp_min: null, temp_max: null, ...o });
const OBLICI: [string, Partial<Posuda>][] = [["Inox tank", { materijal: "inox" }], ["Betonski tank", { materijal: "beton" }], ["Betonsko jaje", { materijal: "jaje", litraza: 900 }], ["Drvena posuda", { materijal: "drvo", litraza: 1500 }], ["Barrique", { vrsta: "bacva", materijal: "barrique", litraza: 225 }], ["Stari zapis", { materijal: "", litraza: null }]];
const STANJA: [string, (lz: number | null) => number | null][] = [["prazna (0 L)", () => 0], ["nepoznato", () => null], ["trećina", (l) => (l ? Math.round(l / 3) : 500)], ["80 %", (l) => (l ? l * 0.8 : 900)], ["puna", (l) => l ?? 1000]];

export default function Posude() {
  const [sivo, setSivo] = useState(false);
  const [k, setK] = useState<KljucPredloska>("hr");
  const [jezik, setJezik] = useState<Jezik>("hr");
  const [sel, setSel] = useState<Posuda | null>(null);
  const t = T[jezik].plan;
  const d = uPodatke(PREDLOSCI[k]);
  const vino = (id: string | null) => d.vina.find((v) => v.id === id);
  const max = Math.max(1000, ...d.posude.filter((p) => p.vrsta === "tank").map((p) => p.litraza || 0));
  return (
    <main className="min-h-dvh bg-paper text-ink" style={sivo ? { filter: "grayscale(1)" } : undefined}>
      <div className="max-w-[1120px] mx-auto px-4 md:px-8 py-6">
        <div className="flex flex-wrap items-center gap-2 mb-6">
          <h1 className="text-[28px] font-bold mr-auto">Posude i plan podruma</h1>
          <select aria-label="Predložak" value={k} onChange={(e) => { setK(e.target.value as KljucPredloska); setSel(null); }} className="border border-line rounded-lg min-h-11 px-2 bg-white">{Object.values(PREDLOSCI).map((p) => <option key={p.kljuc} value={p.kljuc}>{p.naziv}</option>)}</select>
          <select aria-label="Jezik" value={jezik} onChange={(e) => setJezik(e.target.value as Jezik)} className="border border-line rounded-lg min-h-11 px-2 bg-white">{JEZICI.map((j) => <option key={j.kod} value={j.kod}>{j.naziv}</option>)}</select>
          <label className="flex items-center gap-2 min-h-11 px-3 rounded-lg border border-line bg-white"><input type="checkbox" checked={sivo} onChange={(e) => setSivo(e.target.checked)} /> Sivi tonovi</label>
        </div>

        <h2 className="text-xl font-bold mb-2">Oblici i stanja</h2>
        <div className="overflow-x-auto rounded-2xl border border-line bg-white mb-8">
          <table className="w-full text-[14px]" data-oblici>
            <thead><tr className="text-left text-mute"><th className="p-3 font-semibold">Posuda</th>{STANJA.map(([n]) => <th key={n} className="p-3 font-semibold">{n}</th>)}<th className="p-3 font-semibold">Brett · rep. · otpis</th><th className="p-3 font-semibold">velika</th></tr></thead>
            <tbody>
              {OBLICI.map(([n, o]) => {
                const p = osnova(o);
                return (
                  <tr key={n} className="border-t border-line align-bottom">
                    <th className="p-3 text-left font-semibold">{n}</th>
                    {STANJA.map(([s, f]) => <td key={s} className="p-3"><PosudaCrtez p={{ ...p, litara: f(p.litraza) }} boja={s === "80 %" ? "#4b1a3a" : "#e3c75a"} max={5000} /></td>)}
                    <td className="p-3"><div className="flex items-end gap-2">{(["brett", "reparirana", "otpis"] as const).map((st) => <PosudaCrtez key={st} p={{ ...p, status: st, litara: 0 }} boja="#999" max={5000} />)}</div></td>
                    <td className="p-3"><PosudaCrtez p={{ ...p, litara: p.litraza ? p.litraza * 0.6 : 600 }} boja="#7a1f3d" max={p.litraza || 3000} s={p.vrsta === "bacva" ? 2.4 : 1.5} detalj={2} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <h2 className="text-xl font-bold mb-2">Plan: {PREDLOSCI[k].naziv}</h2>
        <p className="text-mute mb-3" aria-live="polite">{sel ? opisPosude(sel, vino(sel.vino_id), t) : T[jezik].hero.dodirni}</p>
        {d.prostorije.map((r) => {
          const ts = d.posude.filter((p) => p.prostorija_id === r.id && p.vrsta === "tank"), bs = d.posude.filter((p) => p.prostorija_id === r.id && p.vrsta === "bacva");
          return (
            <section key={r.id} className="rounded-2xl border border-line bg-panel mb-3" data-soba>
              <h3 className="px-4 pt-3 font-bold text-lg">{r.naziv}</h3>
              {ts.length > 0 && <div className="px-1.5 md:px-3 pt-2 border-b-[6px] border-line"><PlanTankovi tankovi={ts} max={max} vino={vino} onOdaberi={setSel} odabrana={sel?.id ?? null} t={t} /></div>}
              {bs.length > 0 && <div className="px-1.5 md:px-3 py-3"><PlanBacve bacve={bs} vino={vino} onOdaberi={setSel} odabrana={sel?.id ?? null} t={t} /><p className="px-2 pt-1 text-[13px] text-mute">{t.bacva}: {bacveSazetak(bs, t)}</p></div>}
            </section>
          );
        })}
        <p className="text-sm text-mute mt-3">{t.mjerka} {t.znakovi}</p>
      </div>
    </main>
  );
}

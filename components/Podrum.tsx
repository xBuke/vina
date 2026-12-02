"use client";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { num, vinoIme, posudaIme } from "@/lib/format";
import type { Posuda } from "@/lib/types";
import { VesselSvg, BarrelSvg } from "./Vessel";
import { Btn, Dot } from "./ui";

export function upozorenja(posude: Posuda[], vinoNaziv: (id: string | null) => string) {
  const w: [string, string][] = [];
  posude.filter((p) => p.aktivna).forEach((p) => {
    const n = posudaIme(p);
    if (p.vino_id && p.litara == null) w.push([p.id, `${n}: ${vinoNaziv(p.vino_id)}, količina nije upisana`]);
    if (p.litraza == null) w.push([p.id, `${n}: litraža posude nije upisana`]);
    if (p.status === "brett" && (p.litara || 0) > 0) w.push([p.id, `${n}: sumnja na Brett, a u njoj je ${vinoNaziv(p.vino_id)}`]);
    if (p.status === "otpis" && (p.litara || 0) > 0) w.push([p.id, `${n}: označena za otpis, a još ima vina`]);
    if (vinoNaziv(p.vino_id).startsWith("Nepoznato")) w.push([p.id, `${n}: ${num(p.litara)} L nepoznatog vina, upiši koje je`]);
  });
  return w;
}

export default function Podrum() {
  const { data, vino, open } = useStore();
  const [hl, setHl] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [showW, setShowW] = useState(false);

  const posude = data.posude.filter((p) => p.aktivna).sort((a, b) => a.redoslijed - b.redoslijed || a.oznaka.localeCompare(b.oznaka, "hr", { numeric: true }));
  const tanks = posude.filter((p) => p.vrsta === "tank");
  const barrels = posude.filter((p) => p.vrsta === "bacva");
  const sum = (a: Posuda[]) => a.reduce((s, p) => s + (p.litara || 0), 0);
  const slobodno = tanks.reduce((s, p) => s + (p.litraza ? p.litraza - (p.litara || 0) : 0), 0);
  const maxCap = Math.max(1000, ...tanks.map((t) => t.litraza || 0));

  const legend = useMemo(() => {
    const m = new Map<string, number>();
    posude.forEach((p) => p.vino_id && (p.litara || 0) > 0 && m.set(p.vino_id, (m.get(p.vino_id) || 0) + (p.litara || 0)));
    return [...m.entries()].map(([id, l]) => ({ v: vino(id)!, l })).filter((x) => x.v).sort((a, b) => vinoIme(a.v).localeCompare(vinoIme(b.v), "hr"));
  }, [data]); // eslint-disable-line react-hooks/exhaustive-deps

  const w = upozorenja(data.posude, (id) => vinoIme(vino(id)));
  const qq = q.trim().toLowerCase();
  const match = (p: Posuda) => {
    if (hl && p.vino_id !== hl) return false;
    if (!qq) return true;
    return p.oznaka.toLowerCase() === qq || p.oznaka.toLowerCase().startsWith(qq) || vinoIme(vino(p.vino_id)).toLowerCase().includes(qq);
  };
  const filtering = !!(hl || qq);

  return (
    <div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-3 mb-4">
        {[[num(sum(tanks)) + " L", "vina u tankovima"], [num(sum(barrels)) + " L", `u ${barrels.length} bačava`], [num(slobodno) + " L", "slobodno u tankovima"], [String(legend.length), "vina u podrumu"]].map(([a, b]) => (
          <div key={b} className="rounded-2xl bg-panel px-3 py-2 md:px-4 md:py-3">
            <div className="font-cond font-bold text-[24px] md:text-[30px] leading-none tabular whitespace-nowrap">{a}</div>
            <div className="text-mute text-[13px] md:text-sm mt-1 leading-tight">{b}</div>
          </div>
        ))}
      </div>

      <div className="flex gap-2 mb-3">
        <div className="relative flex-1">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Traži tank ili vino, npr. B4 ili Pošip" aria-label="Traži"
            className="w-full rounded-xl border border-stone-300 px-4 min-h-12 text-[17px] focus:outline-2 focus:outline-wine" />
          {q && <button onClick={() => setQ("")} aria-label="Očisti" className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full hover:bg-stone-100 text-xl">×</button>}
        </div>
        <Btn kind="ghost" onClick={() => open({ kind: "nova-posuda" })} className="shrink-0">+ <span className="hidden sm:inline">Nova posuda</span></Btn>
      </div>

      {w.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 mb-3">
          <button onClick={() => setShowW(!showW)} className="w-full text-left px-4 min-h-12 font-semibold text-amber-900 flex items-center gap-2" aria-expanded={showW}>
            <span className="text-lg">⚠</span> {w.length} {w.length === 1 ? "stvar" : "stvari"} za provjeru <span className="ml-auto text-sm font-normal underline">{showW ? "Sakrij" : "Prikaži"}</span>
          </button>
          {showW && (
            <ul className="px-4 pb-3 space-y-1">
              {w.map(([id, t]) => <li key={t}><button onClick={() => open({ kind: "posuda", id })} className="text-left underline text-amber-900">{t}</button></li>)}
            </ul>
          )}
        </div>
      )}

      <div className="flex gap-2 overflow-x-auto pb-2 mb-3 -mx-4 px-4 md:flex-wrap md:overflow-visible">
        {legend.map(({ v, l }) => (
          <button key={v.id} onClick={() => setHl(hl === v.id ? null : v.id)} aria-pressed={hl === v.id}
            className={`shrink-0 inline-flex items-center gap-2 rounded-full border px-3 h-10 text-[15px] ${hl === v.id ? "border-ink ring-1 ring-ink bg-white" : "border-line bg-white"}`}>
            <Dot c={v.boja} /> {vinoIme(v)} <span className="text-mute tabular">{num(l, 0)} L</span>
          </button>
        ))}
        {hl && <button onClick={() => setHl(null)} className="shrink-0 rounded-full px-3 h-10 bg-stone-100 font-semibold">Prikaži sve</button>}
      </div>

      {posude.length > 0 && !filtering && <p className="text-mute text-[15px] mb-2">Dodirni bilo koju posudu za detalje i radnje.</p>}
      {data.prostorije.filter((r) => r.aktivna).map((r) => {
        const vs = posude.filter((p) => p.prostorija_id === r.id);
        if (!vs.length) return null;
        const shown = vs.filter(match);
        if (filtering && !shown.length) return null;
        const ts = shown.filter((p) => p.vrsta === "tank");
        const bs = shown.filter((p) => p.vrsta === "bacva");
        return (
          <section key={r.id} className="rounded-2xl border border-line bg-panel mb-4 overflow-hidden">
            <h2 className="px-4 pt-3 font-bold text-lg flex flex-wrap items-baseline gap-x-3">
              {r.naziv} <span className="text-sm font-normal text-mute">{vs.length} posuda · {num(sum(vs), 0)} L</span>
            </h2>
            {ts.length > 0 && (
              <div className="flex flex-wrap items-end gap-x-2 gap-y-3 px-3 pt-3 pb-0 border-b-[6px] border-line mb-3">
                {ts.map((p) => {
                  const v = vino(p.vino_id);
                  return (
                    <button key={p.id} onClick={() => open({ kind: "posuda", id: p.id })} className="flex flex-col items-center rounded-xl px-1 pb-2 hover:bg-white focus-visible:outline-2 focus-visible:outline-wine" aria-label={`${p.oznaka}, ${v ? vinoIme(v) : "prazno"}, ${num(p.litara)} litara`}>
                      <VesselSvg p={p} color={v?.boja || "#999"} max={maxCap} />
                      <span className="font-cond font-bold text-[18px] leading-none mt-1">{p.oznaka}</span>
                      <span className="text-[13px] text-mute tabular whitespace-nowrap">{p.litara == null ? "?" : num(p.litara, 0)} / {p.litraza ? num(p.litraza, 0) : "?"} L</span>
                      <span className="text-[13px] max-w-[96px] truncate">{v ? vinoIme(v) : (p.litara || 0) > 0 ? "?" : "prazno"}</span>
                    </button>
                  );
                })}
              </div>
            )}
            {bs.length > 0 && <BarrelGroups bs={bs} />}
          </section>
        );
      })}
      {filtering && !posude.some(match) && <p className="text-mute text-center py-10">Ništa ne odgovara pretrazi.</p>}
      {!posude.length && (
        <div className="text-center py-12">
          <p className="text-lg mb-4">Još nema nijedne posude. Vodič „Složi podrum” u Više te provede kroz sve korake.</p>
          <Btn onClick={() => open({ kind: "nova-posuda" })}>Dodaj prvi tank ili bačvu</Btn>
        </div>
      )}
    </div>
  );
}

function BarrelGroups({ bs }: { bs: Posuda[] }) {
  const { vino, open } = useStore();
  const g = new Map<string, Posuda[]>();
  bs.forEach((b) => { const k = (b.litara || 0) > 0 && b.vino_id ? b.vino_id : ""; g.set(k, [...(g.get(k) || []), b]); });
  const keys = [...g.keys()].sort((a, b) => (a ? 0 : 1) - (b ? 0 : 1) || g.get(b)!.length - g.get(a)!.length);
  return (
    <div className="pb-2">
      {keys.map((k) => {
        const list = g.get(k)!;
        const v = vino(k);
        const l = list.reduce((s, p) => s + (p.litara || 0), 0);
        return (
          <div key={k || "prazne"} className="px-4 py-3 border-t border-line first:border-t-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 mb-2">
              {v ? <><Dot c={v.boja} /><b>{vinoIme(v)}</b><span className="text-mute text-sm">{list.length} bačava · {num(l, 0)} L</span>
                <button onClick={() => open({ kind: "grupa", vino: k })} className="ml-auto rounded-lg border border-line bg-white px-3 h-10 font-semibold text-[15px]">Pretoči sve</button></>
                : <><b>Prazne bačve</b><span className="text-mute text-sm">{list.length}</span></>}
            </div>
            <div className="grid gap-1.5" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(46px, 1fr))" }}>
              {list.map((b) => (
                <button key={b.id} onClick={() => open({ kind: "posuda", id: b.id })} className="flex flex-col items-center rounded-lg py-1 hover:bg-white focus-visible:outline-2 focus-visible:outline-wine" aria-label={`Bačva ${b.oznaka}`}>
                  <BarrelSvg p={b} color={v?.boja || "#999"} />
                  <span className="font-cond font-semibold text-[14px] leading-none mt-0.5">{b.oznaka}</span>
                </button>
              ))}
            </div>
          </div>
        );
      })}
      <p className="px-4 pt-1 text-sm text-mute">Crvena točka: sumnja na Brett · siva točka: reparirana · prekrižena: za otpis</p>
    </div>
  );
}

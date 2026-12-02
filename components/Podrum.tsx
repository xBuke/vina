"use client";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { num, vinoIme, posudaIme } from "@/lib/format";
import type { Posuda, Vino } from "@/lib/types";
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

      <VinaPregled posude={posude} hl={hl} setHl={setHl} />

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

const mn = (n: number, f: [string, string, string]) => {
  const d = n % 10, h = n % 100;
  return `${n} ${d === 1 && h !== 11 ? f[0] : d >= 2 && d <= 4 && (h < 12 || h > 14) ? f[1] : f[2]}`;
};
const VRSTE: Record<string, string> = { vino: "Vina", "mošt": "Mošt", "baza za pjenušac": "Baze za pjenušac", "prošek": "Prošek", "jako alkoholno piće": "Jaka alkoholna pića" };
type Red = { v: Vino; l: number; t: number; b: number; tl: number; bl: number };
type Nacin = "berba" | "vrsta" | "kolicina";

function ls(k: string, d: string) { try { return localStorage.getItem(k) ?? d; } catch { return d; } }
function lsSet(k: string, v: string) { try { localStorage.setItem(k, v); } catch { /* */ } }

function Strelica({ open }: { open: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden className={`shrink-0 transition-transform ${open ? "rotate-90" : ""}`}>
      <path d="M7 4l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Traka({ rows, total, h = "h-3" }: { rows: Red[]; total: number; h?: string }) {
  return (
    <div className={`flex ${h} rounded-full overflow-hidden bg-stone-200 gap-px`} aria-hidden>
      {rows.map((r) => <div key={r.v.id} title={`${vinoIme(r.v)}: ${num(r.l, 0)} L`} style={{ width: `${(r.l / total) * 100}%`, background: r.v.boja }} />)}
    </div>
  );
}

function VinaPregled({ posude, hl, setHl }: { posude: Posuda[]; hl: string | null; setHl: (v: string | null) => void }) {
  const { vino } = useStore();
  const [otv, setOtv] = useState(() => ls("podrum-vina-otv", "0") === "1");
  const [nacin, setNacin] = useState<Nacin>(() => ls("podrum-vina-nacin", "berba") as Nacin);
  const [grupe, setGrupe] = useState<Record<string, boolean>>({});

  const m = new Map<string, Red>();
  posude.forEach((p) => {
    const l = p.litara || 0;
    if (!p.vino_id || l <= 0) return;
    const v = vino(p.vino_id);
    if (!v) return;
    const r = m.get(v.id) || { v, l: 0, t: 0, b: 0, tl: 0, bl: 0 };
    r.l += l;
    if (p.vrsta === "tank") { r.t++; r.tl += l; } else { r.b++; r.bl += l; }
    m.set(v.id, r);
  });
  const rows = [...m.values()].sort((a, b) => b.l - a.l);
  if (!rows.length) return null;
  const total = rows.reduce((s, r) => s + r.l, 0);
  const max = rows[0].l;
  const sel = hl ? m.get(hl) : undefined;

  let groups: { key: string; naslov: string; rows: Red[] }[];
  if (nacin === "kolicina") groups = [{ key: "sve", naslov: "", rows }];
  else {
    const g = new Map<string, Red[]>();
    rows.forEach((r) => {
      const k = nacin === "berba" ? String(r.v.godiste ?? "") : r.v.vrsta || "vino";
      g.set(k, [...(g.get(k) || []), r]);
    });
    const keys = [...g.keys()].sort(nacin === "berba"
      ? (a, b) => (b ? Number(b) : -1) - (a ? Number(a) : -1)
      : (a, b) => Object.keys(VRSTE).indexOf(a) - Object.keys(VRSTE).indexOf(b));
    groups = keys.map((k) => ({
      key: nacin + k,
      naslov: nacin === "berba" ? (k ? `Berba ${k}` : "Bez godine") : VRSTE[k] || k,
      rows: g.get(k)!,
    }));
  }
  const grupaOtv = (k: string, i: number) => grupe[k] ?? (i === 0 || groups.length <= 2);

  const toggle = () => { setOtv(!otv); lsSet("podrum-vina-otv", otv ? "0" : "1"); };
  const promijeni = (n: Nacin) => { setNacin(n); lsSet("podrum-vina-nacin", n); };

  return (
    <section className="rounded-2xl border border-line bg-panel mb-4">
      <button onClick={toggle} aria-expanded={otv} className="w-full text-left px-4 py-3 rounded-2xl focus-visible:outline-2 focus-visible:outline-wine">
        <div className="flex items-center gap-2 mb-2">
          <Strelica open={otv} />
          <span className="font-bold text-lg">Vina u podrumu</span>
          <span className="text-mute text-sm whitespace-nowrap">{mn(rows.length, ["vino", "vina", "vina"])}</span>
          <span className="ml-auto font-cond font-bold text-[20px] tabular whitespace-nowrap">{num(total, 0)} L</span>
        </div>
        <Traka rows={rows} total={total} />
        {!otv && <div className="text-[14px] text-mute mt-2">Dodirni za popis vina i usporedbu količina</div>}
      </button>

      {sel && (
        <div className="mx-3 mb-3 flex items-center gap-2 rounded-xl bg-white border border-ink px-3 py-2">
          <Dot c={sel.v.boja} />
          <span className="text-[15px] min-w-0">Na planu je samo <b>{vinoIme(sel.v)}</b></span>
          <button onClick={() => setHl(null)} className="ml-auto shrink-0 rounded-lg bg-stone-100 px-3 h-9 font-semibold text-[15px]">Prikaži sve</button>
        </div>
      )}

      {otv && (
        <div className="px-3 pb-3">
          <div role="radiogroup" aria-label="Kako složiti vina" className="flex rounded-xl bg-stone-200/70 p-1 mb-2">
            {([["berba", "Po berbi"], ["vrsta", "Po vrsti"], ["kolicina", "Po količini"]] as [Nacin, string][]).map(([k, t]) => (
              <button key={k} role="radio" aria-checked={nacin === k} onClick={() => promijeni(k)}
                className={`flex-1 h-10 rounded-lg text-[15px] font-semibold ${nacin === k ? "bg-white shadow-sm" : "text-mute"}`}>{t}</button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-mute px-1 mb-2">
            <span className="inline-flex items-center gap-1.5"><span className="inline-block w-5 h-2.5 rounded-sm bg-stone-500" /> u tankovima</span>
            <span className="inline-flex items-center gap-1.5"><span className="inline-block w-5 h-2.5 rounded-sm" style={{ background: "repeating-linear-gradient(135deg,#78716c 0 3px,#fff 3px 5px)" }} /> u bačvama</span>
            <span>Dodirni vino da ga vidiš na planu.</span>
          </div>

          {groups.map((g, i) => {
            const go = nacin === "kolicina" || grupaOtv(g.key, i);
            const gl = g.rows.reduce((s, r) => s + r.l, 0);
            return (
              <div key={g.key} className={nacin === "kolicina" ? "" : "rounded-xl bg-white/60 border border-line mb-2"}>
                {nacin !== "kolicina" && (
                  <button onClick={() => setGrupe({ ...grupe, [g.key]: !go })} aria-expanded={go}
                    className="w-full text-left px-3 py-2.5 rounded-xl focus-visible:outline-2 focus-visible:outline-wine">
                    <div className="flex items-center gap-2">
                      <Strelica open={go} />
                      <b className="text-[16px]">{g.naslov}</b>
                      <span className="text-mute text-sm whitespace-nowrap">{mn(g.rows.length, ["vino", "vina", "vina"])}</span>
                      <span className="ml-auto tabular font-semibold whitespace-nowrap">{num(gl, 0)} L</span>
                    </div>
                    {!go && <div className="mt-2 ml-[26px]"><Traka rows={g.rows} total={gl} h="h-2" /></div>}
                  </button>
                )}
                {go && (
                  <div className={`grid md:grid-cols-2 xl:grid-cols-3 gap-1 ${nacin === "kolicina" ? "" : "px-1 pb-1"}`}>
                    {g.rows.map((r) => <VinoRed key={r.v.id} r={r} max={max} total={total} on={hl === r.v.id} onClick={() => setHl(hl === r.v.id ? null : r.v.id)} />)}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

function VinoRed({ r, max, total, on, onClick }: { r: Red; max: number; total: number; on: boolean; onClick: () => void }) {
  const c = r.v.boja;
  const posto = Math.round((r.l / total) * 100);
  return (
    <button onClick={onClick} aria-pressed={on}
      className={`w-full text-left rounded-xl px-3 py-2 border ${on ? "border-ink ring-1 ring-ink bg-white" : "border-transparent hover:bg-white"} focus-visible:outline-2 focus-visible:outline-wine`}>
      <div className="flex items-center gap-2">
        <Dot c={c} />
        <span className="font-semibold text-[16px] truncate">{vinoIme(r.v)}</span>
        <span className="ml-auto font-cond font-bold text-[19px] tabular whitespace-nowrap">{num(r.l, 0)} L</span>
      </div>
      <div className="mt-1.5 h-3 rounded-full bg-stone-200/80 overflow-hidden flex">
        {r.tl > 0 && <div style={{ width: `${(r.tl / max) * 100}%`, background: c, boxShadow: "inset 0 0 0 1px rgba(0,0,0,.12)" }} />}
        {r.bl > 0 && <div style={{ width: `${(r.bl / max) * 100}%`, background: `repeating-linear-gradient(135deg, ${c} 0 3px, rgba(255,255,255,.7) 3px 5px)`, boxShadow: "inset 0 0 0 1px rgba(0,0,0,.12)" }} />}
      </div>
      <div className="flex text-[13px] text-mute mt-1 gap-2">
        <span>{[r.t ? mn(r.t, ["tank", "tanka", "tankova"]) : "", r.b ? mn(r.b, ["bačva", "bačve", "bačava"]) : ""].filter(Boolean).join(" · ")}</span>
        <span className="ml-auto tabular">{posto < 1 ? "<1" : posto} % podruma</span>
      </div>
    </button>
  );
}

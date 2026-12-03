"use client";
import { KONTAKT_EMAIL } from "./Vodic";
import { useState } from "react";
import { useStore } from "@/lib/store";
import { num, vinoIme, posudaIme, mn, ls, lsSet, fd, kadaTekst, OP_TIP, OP_BOJA, parseNum } from "@/lib/format";
import type { Posuda, Vino } from "@/lib/types";
import { VesselSvg, BarrelSvg } from "./Vessel";
import { Btn, Dot, Strelica, Harmonika, Sheet } from "./ui";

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

export default function Podrum({ onDnevnik }: { onDnevnik?: () => void }) {
  const { data, vino, open } = useStore();
  const [hl, setHl] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [showW, setShowW] = useState(false);
  const [inv, setInv] = useState(false);
  const [prikaz, setPrikaz] = useState<"plan" | "popis">(() => ls("podrum-prikaz", "plan") as "plan" | "popis");
  const sobe = data.prostorije.filter((r) => r.aktivna);
  const defOtv = sobe.length <= 2;
  const [otv, setOtv] = useState<Record<string, boolean>>(() => {
    const o: Record<string, boolean> = {};
    sobe.forEach((r) => { o[r.id] = ls("podrum-soba-" + r.id, defOtv ? "1" : "0") === "1"; });
    return o;
  });
  const setSoba = (id: string, v: boolean) => { setOtv((o) => ({ ...o, [id]: v })); lsSet("podrum-soba-" + id, v ? "1" : "0"); };
  const setSve = (v: boolean) => sobe.forEach((r) => setSoba(r.id, v));

  const posude = data.posude.filter((p) => p.aktivna).sort((a, b) => a.redoslijed - b.redoslijed || a.oznaka.localeCompare(b.oznaka, "hr", { numeric: true }));
  const tanks = posude.filter((p) => p.vrsta === "tank");
  const barrels = posude.filter((p) => p.vrsta === "bacva");
  const sum = (a: Posuda[]) => a.reduce((s, p) => s + (p.litara || 0), 0);
  const kap = (a: Posuda[]) => a.reduce((s, p) => s + (p.litraza || 0), 0);
  const slobodno = tanks.reduce((s, p) => s + (p.litraza ? Math.max(0, p.litraza - (p.litara || 0)) : 0), 0);
  const tankKap = kap(tanks);
  const praznih = tanks.filter((p) => !(p.litara || 0)).length;
  const maxCap = Math.max(1000, ...tanks.map((t) => t.litraza || 0));

  const w = upozorenja(data.posude, (id) => vinoIme(vino(id)));
  const qq = q.trim().toLowerCase();
  const match = (p: Posuda) => {
    if (hl && p.vino_id !== hl) return false;
    if (!qq) return true;
    return p.oznaka.toLowerCase() === qq || p.oznaka.toLowerCase().startsWith(qq) || vinoIme(vino(p.vino_id)).toLowerCase().includes(qq);
  };
  const filtering = !!(hl || qq);
  const zadnje = [...data.operacije].sort((a, b) => b.kada.localeCompare(a.kada)).slice(0, 3);
  const sveOtv = sobe.every((r) => otv[r.id]);

  return (
    <div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-3 mb-4">
        {[
          [num(sum(tanks), 0) + " L", "vina u tankovima"],
          [num(sum(barrels), 0) + " L", `u ${mn(barrels.length, ["bačvi", "bačve", "bačava"])}`],
          [num(slobodno, 0) + " L", `slobodno · ${mn(praznih, ["prazan tank", "prazna tanka", "praznih tankova"])}`],
          [(tankKap ? Math.round((sum(tanks) / tankKap) * 100) : 0) + " %", "tankova je puno"],
        ].map(([a, b]) => (
          <div key={b} className="rounded-2xl bg-panel px-3 py-2 md:px-4 md:py-3">
            <div className="font-cond font-bold text-[24px] md:text-[30px] leading-none tabular whitespace-nowrap">{a}</div>
            <div className="text-mute text-[13px] md:text-sm mt-1 leading-tight">{b}</div>
          </div>
        ))}
      </div>

      {zadnje.length > 0 && (
        <div className="rounded-2xl border border-line mb-4 px-4 py-3">
          <div className="flex items-center mb-1">
            <span className="font-bold text-[17px]">Zadnje upisano</span>
            {onDnevnik && <button onClick={onDnevnik} className="ml-auto text-[15px] font-semibold text-wine underline underline-offset-2 min-h-9">Sve u Dnevniku ›</button>}
          </div>
          <ul className="divide-y divide-line">
            {zadnje.map((o) => (
              <li key={o.id} className={`py-2 ${o.ponistena_s ? "opacity-50" : ""}`}>
                <div className="flex items-start gap-2">
                  <span className={`shrink-0 mt-0.5 rounded-md px-1.5 py-0.5 text-[12px] font-semibold ${OP_BOJA[o.vrsta] || "bg-stone-100 text-stone-800"}`}>{OP_TIP[o.vrsta] || o.vrsta}</span>
                  <span className={`text-[15px] leading-snug min-w-0 ${o.ponistena_s ? "line-through" : ""}`}>{o.opis}</span>
                </div>
                <div className="text-[13px] text-mute mt-0.5">{o.ime || "?"} · {kadaTekst(o.kada)}{o.datum !== o.kada.slice(0, 10) ? ` · za ${fd(o.datum)}` : ""}</div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex gap-2 mb-3">
        <div className="relative flex-1">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Traži tank ili vino, npr. B4 ili Pošip" aria-label="Traži"
            className="w-full rounded-xl border border-stone-300 px-4 min-h-12 text-[17px] focus:outline-2 focus:outline-wine" />
          {q && <button onClick={() => setQ("")} aria-label="Očisti" className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full hover:bg-stone-100 text-xl">×</button>}
        </div>
        <Btn kind="ghost" onClick={() => setInv(true)} className="shrink-0" aria-label="Inventura">✓ <span className="hidden sm:inline">Inventura</span></Btn>
        <Btn kind="ghost" onClick={() => open({ kind: "nova-posuda" })} className="shrink-0" aria-label="Nova posuda">+ <span className="hidden sm:inline">Nova posuda</span></Btn>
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

      {posude.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <div role="radiogroup" aria-label="Prikaz posuda" className="flex rounded-xl bg-stone-200/70 p-1">
            {([["plan", "Plan"], ["popis", "Popis"]] as const).map(([k, t]) => (
              <button key={k} role="radio" aria-checked={prikaz === k} onClick={() => { setPrikaz(k); lsSet("podrum-prikaz", k); }}
                className={`px-5 h-10 rounded-lg text-[15px] font-semibold ${prikaz === k ? "bg-white shadow-sm" : "text-mute"}`}>{t}</button>
            ))}
          </div>
          {!filtering && sobe.length > 1 && (
            <button onClick={() => setSve(!sveOtv)} className="ml-auto text-[15px] font-semibold text-wine underline underline-offset-2 min-h-10 px-1">{sveOtv ? "Zatvori sve prostorije" : "Otvori sve prostorije"}</button>
          )}
          {!filtering && <p className="basis-full text-mute text-[14px]">Dodirni prostoriju da je otvoriš, a posudu za detalje i radnje.</p>}
        </div>
      )}

      {sobe.map((r) => {
        const vs = posude.filter((p) => p.prostorija_id === r.id);
        if (!vs.length) return null;
        const shown = vs.filter(match);
        if (filtering && !shown.length) return null;
        const isOpen = filtering || !!otv[r.id];
        const ts = shown.filter((p) => p.vrsta === "tank");
        const bs = shown.filter((p) => p.vrsta === "bacva");
        const l = sum(vs), c = kap(vs);
        const prazne = vs.filter((p) => !(p.litara || 0)).length;
        return (
          <Harmonika key={r.id} open={isOpen} onToggle={() => !filtering && setSoba(r.id, !otv[r.id])}
            className="rounded-2xl border border-line bg-panel mb-3 overflow-hidden"
            naslov={r.naziv}
            meta={mn(vs.length, ["posuda", "posude", "posuda"])}
            desno={<span className="font-cond font-bold text-[19px]">{num(l, 0)} L</span>}
            ispod={<SobaTraka vs={vs} cap={c} l={l} prazne={prazne} />}>
            {prikaz === "plan" ? (
              <div className="border-t border-line">
                {ts.length > 0 && (
                  <div className="flex flex-wrap items-end gap-x-2 gap-y-3 px-3 pt-3 pb-0 border-b-[6px] border-line mb-3">
                    {ts.map((p) => {
                      const v = vino(p.vino_id);
                      return (
                        <button key={p.id} onClick={() => open({ kind: "posuda", id: p.id })} className="flex flex-col items-center rounded-xl px-1 pb-2 hover:bg-white focus-visible:outline-2 focus-visible:outline-wine" aria-label={`${p.oznaka}, ${v ? vinoIme(v) : "prazno"}, ${num(p.litara)} litara`}>
                          <VesselSvg p={p} color={v?.boja || "#999"} max={maxCap} />
                          <span className="font-cond font-bold text-[18px] leading-none mt-1">{p.oznaka}</span>
                          <span className="text-[13px] text-mute tabular whitespace-nowrap">{p.litara == null ? "?" : num(p.litara, 0)} / {p.litraza ? num(p.litraza, 0) : "?"} L</span>
                          <TempZnak p={p} />
                          <span className="text-[13px] w-[96px] text-center leading-tight line-clamp-2">{v ? vinoIme(v) : (p.litara || 0) > 0 ? "?" : <span className="text-mute">prazno</span>}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
                {bs.length > 0 && <BarrelGroups bs={bs} />}
              </div>
            ) : (
              <PopisSobe ts={ts} bs={bs} />
            )}
          </Harmonika>
        );
      })}
      {filtering && !posude.some(match) && <p className="text-mute text-center py-10">Ništa ne odgovara pretrazi.</p>}
      {inv && <Inventura onClose={() => setInv(false)} />}
      {!posude.length && (
        <div className="text-center py-12">
          <p className="text-lg mb-4">Još nema nijedne posude. Vodič „Složi podrum” u Više te provede kroz sve korake.</p>
          <Btn onClick={() => open({ kind: "nova-posuda" })}>Dodaj prvi tank ili bačvu</Btn>
          <p className="mt-6 text-[15px] text-mute max-w-md mx-auto">Ne da ti se upisivati? Pošalji nam popis tankova, vina i tabli (Excel, papir, fotografije) na <a className="underline font-semibold text-ink" href={`mailto:${KONTAKT_EMAIL}?subject=${encodeURIComponent("Unos podataka u Podrum")}`}>{KONTAKT_EMAIL}</a> i mi ćemo sve unijeti.</p>
        </div>
      )}
    </div>
  );
}

/** Traka prostorije: koliko je puna i kojim vinima. */
function SobaTraka({ vs, cap, l, prazne }: { vs: Posuda[]; cap: number; l: number; prazne: number }) {
  const { vino } = useStore();
  const m = new Map<string, number>();
  vs.forEach((p) => p.vino_id && (p.litara || 0) > 0 && m.set(p.vino_id, (m.get(p.vino_id) || 0) + (p.litara || 0)));
  const segs = [...m.entries()].sort((a, b) => b[1] - a[1]);
  const base = Math.max(cap, l, 1);
  return (
    <div>
      <div className="flex h-2.5 rounded-full overflow-hidden bg-stone-200 gap-px" aria-hidden>
        {segs.map(([id, x]) => <div key={id} style={{ width: `${(x / base) * 100}%`, background: vino(id)?.boja || "#999" }} />)}
      </div>
      <div className="text-[13px] text-mute mt-1">
        {cap ? `${Math.round((l / cap) * 100)} % puno od ${num(cap, 0)} L` : "litraža nije upisana"}
        {prazne > 0 && ` · ${mn(prazne, ["prazna", "prazne", "praznih"])}`}
      </div>
    </div>
  );
}

/** Popis posuda u prostoriji, kao tablica. */
function PopisSobe({ ts, bs }: { ts: Posuda[]; bs: Posuda[] }) {
  const { vino, open } = useStore();
  const g = new Map<string, Posuda[]>();
  bs.forEach((b) => { const k = (b.litara || 0) > 0 && b.vino_id ? b.vino_id : ""; g.set(k, [...(g.get(k) || []), b]); });
  const keys = [...g.keys()].sort((a, b) => (a ? 0 : 1) - (b ? 0 : 1) || g.get(b)!.length - g.get(a)!.length);
  return (
    <div className="border-t border-line bg-white">
      {ts.map((p) => {
        const v = vino(p.vino_id);
        const pct = p.litraza && p.litara ? Math.min(100, Math.round((p.litara / p.litraza) * 100)) : 0;
        const prazno = !(p.litara || 0);
        return (
          <button key={p.id} onClick={() => open({ kind: "posuda", id: p.id })}
            className="w-full text-left grid grid-cols-[52px_1fr_auto] items-center gap-x-3 px-4 py-2.5 border-b border-line last:border-b-0 hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-wine">
            <span className="font-cond font-bold text-[19px]">{p.oznaka}</span>
            <span className="min-w-0">
              <span className={`flex items-center gap-1.5 text-[15px] ${prazno ? "text-mute" : "font-semibold"}`}>
                {v && !prazno && <Dot c={v.boja} size={11} />}<span className="leading-tight">{prazno ? "prazno" : v ? vinoIme(v) : "?"}</span>
                {p.status !== "ok" && <span className="text-[12px] text-red-700 font-semibold">· {p.status === "brett" ? "Brett" : p.status === "otpis" ? "otpis" : "rep."}</span>}
              </span>
              <span className="block h-1.5 rounded-full bg-stone-200 mt-1 overflow-hidden"><span className="block h-full" style={{ width: pct + "%", background: v?.boja || "#999" }} /></span>
            </span>
            <span className="text-right tabular text-[14px] leading-tight">
              <b className="text-[16px]">{p.litara == null ? "?" : num(p.litara, 0)}</b><span className="text-mute"> / {p.litraza ? num(p.litraza, 0) : "?"} L</span>
            </span>
          </button>
        );
      })}
      {keys.map((k) => {
        const list = g.get(k)!;
        const v = vino(k);
        const l = list.reduce((s, p) => s + (p.litara || 0), 0);
        return (
          <div key={k || "prazne"} className="px-4 py-2.5 border-b border-line last:border-b-0">
            <div className="flex items-center gap-2 text-[15px]">
              {v ? <Dot c={v.boja} size={11} /> : null}
              <b className={v ? "" : "text-mute"}>{v ? vinoIme(v) : "Prazne bačve"}</b>
              <span className="text-mute text-[14px]">{mn(list.length, ["bačva", "bačve", "bačava"])}</span>
              {v && <span className="ml-auto tabular text-[16px] font-bold">{num(l, 0)} L</span>}
            </div>
            <div className="flex flex-wrap gap-1 mt-1.5">
              {list.map((b) => (
                <button key={b.id} onClick={() => open({ kind: "posuda", id: b.id })} aria-label={`Bačva ${b.oznaka}`}
                  className={`min-w-9 h-8 px-1.5 rounded-md border text-[14px] font-semibold tabular ${b.status === "brett" ? "border-red-400 text-red-800" : b.status === "otpis" ? "border-stone-400 line-through text-mute" : "border-line"} bg-white hover:bg-stone-50`}>{b.oznaka}</button>
              ))}
            </div>
          </div>
        );
      })}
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

const VRSTE: Record<string, string> = { vino: "Vina", "mošt": "Mošt", "baza za pjenušac": "Baze za pjenušac", "prošek": "Prošek", "jako alkoholno piće": "Jaka alkoholna pića" };
type Red = { v: Vino; l: number; t: number; b: number; tl: number; bl: number };
type Nacin = "berba" | "vrsta" | "kolicina";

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


/** Zadnja temperatura na pločici tanka (ako postoji mjerenje u zadnja 24 h). */
function TempZnak({ p }: { p: Posuda }) {
  const { data } = useStore();
  const m = data.mjerenja.find((x) => x.posuda_id === p.id && x.vrsta === "temp");
  if (!m || Date.now() - new Date(m.kada).getTime() > 24 * 3600e3) return null;
  const izvan = (p.temp_max != null && m.vrijednost > p.temp_max) || (p.temp_min != null && m.vrijednost < p.temp_min);
  return <span className={`text-[12px] font-semibold rounded-md px-1.5 tabular ${izvan ? "bg-red-100 text-red-800" : "bg-sky-50 text-sky-800"}`}>{num(m.vrijednost, 1)} °C</span>;
}

/** Inventura: obiđi podrum i potvrdi ili ispravi stanje svake posude. */
function Inventura({ onClose }: { onClose: () => void }) {
  const { data, vino, op } = useStore();
  const posude = data.posude.filter((p) => p.aktivna && (p.litara || 0) > 0).sort((a, b) => a.redoslijed - b.redoslijed || a.oznaka.localeCompare(b.oznaka, "hr", { numeric: true }));
  const [val, setVal] = useState<Record<string, string>>({});
  const [ok, setOk] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState(false);
  const promjene = posude.filter((p) => val[p.id] != null && val[p.id] !== "" && parseNum(val[p.id]) !== p.litara);
  const spremi = async () => {
    setBusy(true);
    for (const p of promjene) {
      const n = parseNum(val[p.id])!;
      const id = await op({ vrsta: "ispravak", opis: `${p.oznaka}: inventura, ${num(p.litara)} L → ${num(n)} L`, vino: p.vino_id, stavke: [{ posuda: p.id, vino: n > 0 ? p.vino_id : null, litara: n }] });
      if (!id) break;
    }
    setBusy(false); onClose();
  };
  const gotovo = posude.filter((p) => ok[p.id] || (val[p.id] != null && val[p.id] !== "")).length;
  return (
    <Sheet open onClose={onClose} title="Inventura podruma">
      <p className="text-mute mb-3">Obiđi posude. Ako je stanje točno, dodirni kvačicu. Ako nije, upiši stvarne litre. Na kraju se spreme samo razlike, svaka kao ispravak u dnevniku.</p>
      <div className="h-2 rounded-full bg-stone-200 mb-3 overflow-hidden"><div className="h-full bg-emerald-600" style={{ width: `${(gotovo / Math.max(1, posude.length)) * 100}%` }} /></div>
      <ul className="divide-y divide-line mb-4">
        {posude.map((p) => (
          <li key={p.id} className="py-2 grid grid-cols-[56px_1fr_110px_44px] gap-2 items-center">
            <b className="font-cond text-[19px]">{p.oznaka}</b>
            <span className="text-[13.5px] min-w-0"><span className="block truncate">{vinoIme(vino(p.vino_id))}</span><span className="text-mute tabular">{num(p.litara)} L</span></span>
            <input inputMode="decimal" value={val[p.id] ?? ""} placeholder={num(p.litara)} onChange={(e) => setVal({ ...val, [p.id]: e.target.value })} aria-label={`Stvarno stanje ${p.oznaka}`} className="w-full rounded-lg border border-stone-300 px-2 min-h-10 text-right tabular" />
            <button onClick={() => setOk({ ...ok, [p.id]: !ok[p.id] })} aria-pressed={!!ok[p.id]} aria-label={`${p.oznaka} je točno`} className={`w-10 h-10 rounded-lg border-2 grid place-items-center ${ok[p.id] ? "bg-emerald-600 border-emerald-600 text-white" : "border-stone-300"}`}>✓</button>
          </li>
        ))}
      </ul>
      <Btn className="w-full" disabled={busy} onClick={spremi}>{busy ? "Spremam…" : promjene.length ? `Spremi ${promjene.length} ${promjene.length === 1 ? "ispravak" : "ispravka"}` : "Sve je točno, zatvori"}</Btn>
    </Sheet>
  );
}

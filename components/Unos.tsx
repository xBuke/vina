"use client";
import { useMemo, useState } from "react";
import { bocaZaliha, useStore } from "@/lib/store";
import { num, vinoIme } from "@/lib/format";
import type { Posuda } from "@/lib/types";
import { Dot, Notice, Sheet } from "./ui";

type Need = "pun" | "pun-tank" | "any" | "none" | "boce";
const AKCIJE: { k: string; t: string; d: string; need: Need; pitanje?: string }[] = [
  { k: "pretoci", t: "Pretakanje", d: "Vino iz jedne posude u drugu", need: "pun", pitanje: "Iz koje posude pretačeš?" },
  { k: "boce", t: "Punjenje boca", d: "Iz tanka u boce, ide na zalihu", need: "pun-tank", pitanje: "Iz kojeg tanka puniš boce?" },
  { k: "bacve", t: "Punjenje bačava", d: "Iz tanka u više bačava odjednom", need: "pun-tank", pitanje: "Iz kojeg tanka puniš bačve?" },
  { k: "analiza", t: "Analiza", d: "Babo, pH, kiseline, YAN…", need: "pun", pitanje: "Koju posudu si mjerio?" },
  { k: "sredstvo", t: "Dodavanje sredstva", d: "Kvasac, SO₂, bentonit, hranjiva…", need: "pun", pitanje: "U koju posudu dodaješ?" },
  { k: "dovoz", t: "Dovoz grožđa", d: "Berba: kilogrami, tabla, Babo", need: "none" },
  { k: "prodaja-boca", t: "Prodaja boca", d: "Boce kupcu, s cijenom", need: "boce" },
  { k: "arhiva", t: "U arhivu", d: "Boce sa zalihe ili stara godišta", need: "none" },
  { k: "boce-unos", t: "Unos postojećih boca", d: "Već bocirana vina, i na odležavanju", need: "none" },
  { k: "nabava", t: "Nabava ambalaže", d: "Boce, čepovi, kapice, etikete, kartoni", need: "none" },
  { k: "masovno", t: "Sredstvo u više posuda", d: "npr. SO₂ u sve bačve odjednom", need: "none" },
  { k: "zastita", t: "Prskanje vinograda", d: "Zaštita ili gnojidba, s karencom", need: "none" },
  { k: "uzorak", t: "Uzorak grožđa", d: "Dozrijevanje: Babo, kiseline, pH", need: "none" },
  { k: "mjerenje", t: "Temperatura tanka", d: "Ručno mjerenje ili granice", need: "pun-tank", pitanje: "Koji tank?" },
  { k: "zadatak", t: "Zadatak", d: "Posao za nekoga, s rokom", need: "none" },
  { k: "rinfuza", t: "Prodaja rinfuze", d: "Litre iz tanka kupcu, s cijenom", need: "pun-tank", pitanje: "Iz kojeg tanka prodaješ?" },
  { k: "stanje", t: "Ispravak stanja", d: "Kad litre u aplikaciji nisu točne", need: "any", pitanje: "Koju posudu ispravljaš?" },
  { k: "biljeska", t: "Bilješka", d: "Kušanje, temperatura, napomena", need: "any", pitanje: "Za koju posudu je bilješka?" },
];

export function UnosSheet() {
  const { close, open } = useStore();
  const [a, setA] = useState<(typeof AKCIJE)[number] | null>(null);

  const pick = (x: (typeof AKCIJE)[number]) => {
    if (x.k === "dovoz") return open({ kind: "berba" });
    if (x.k === "arhiva") return open({ kind: "arhiva-nova" });
    if (x.k === "masovno") return open({ kind: "masovno-sredstvo" });
    if (x.k === "boce-unos") return open({ kind: "boce-unos" });
    if (x.k === "nabava") return open({ kind: "nabava" });
    if (x.k === "zastita") return open({ kind: "zastita" });
    if (x.k === "uzorak") return open({ kind: "analiza-grozdja" });
    if (x.k === "zadatak") return open({ kind: "zadatak" });
    setA(x);
  };

  return (
    <Sheet open onClose={close} wide title={a ? <button onClick={() => setA(null)} className="text-left">‹ {a.t}</button> : "Novi unos"}>
      {!a ? (
        <>
          <p className="text-mute mb-4">Što želiš upisati? Odaberi, a aplikacija te dalje vodi korak po korak.</p>
          <div className="grid grid-cols-2 gap-2 pb-2">
            {AKCIJE.map((x) => (
              <button key={x.k} onClick={() => pick(x)} className="text-left rounded-2xl border border-line bg-white px-4 py-3 min-h-20 hover:border-wine hover:bg-wine/5 focus-visible:outline-2 focus-visible:outline-wine">
                <div className="font-bold text-[17px] leading-tight">{x.t}</div>
                <div className="text-[14px] text-mute leading-snug mt-0.5">{x.d}</div>
              </button>
            ))}
          </div>
        </>
      ) : a.need === "boce" ? (
        <BocePicker />
      ) : (
        <PosudaPicker akcija={a.k} need={a.need} pitanje={a.pitanje || "Koja posuda?"} />
      )}
    </Sheet>
  );
}

function BocePicker() {
  const { data, vino, open } = useStore();
  const zal = [...bocaZaliha(data).entries()].filter(([, n]) => n > 0).map(([id, n]) => ({ v: vino(id)!, n })).filter((x) => x.v);
  if (!zal.length) return <Notice>Još nema boca na zalihi. Prvo upiši „Punjenje boca” iz tanka, pa će se boce pojaviti ovdje.</Notice>;
  return (
    <>
      <p className="text-lg font-semibold mb-3">Koje vino prodaješ?</p>
      <div className="grid gap-2">
        {zal.map(({ v, n }) => (
          <button key={v.id} onClick={() => open({ kind: "prodaja-boca", vino: v.id })} className="flex items-center gap-3 rounded-2xl border border-line px-4 min-h-16 text-left hover:border-wine">
            <Dot c={v.boja} size={18} /><span className="flex-1 font-semibold">{vinoIme(v)}</span><span className="text-mute tabular">{num(n, 0)} boca</span>
          </button>
        ))}
      </div>
    </>
  );
}

function PosudaPicker({ akcija, need, pitanje }: { akcija: string; need: Need; pitanje: string }) {
  const { data, vino, open } = useStore();
  const [q, setQ] = useState("");
  const [otvorena, setOtvorena] = useState<string | null>(null);
  const ok = (p: Posuda) => {
    const pun = (p.litara || 0) > 0 && !!p.vino_id;
    if (need === "pun") return pun;
    if (need === "pun-tank") return pun && p.vrsta === "tank";
    return true;
  };
  const qq = q.trim().toLowerCase();
  const posude = useMemo(
    () => data.posude.filter((p) => p.aktivna && ok(p)).filter((p) => !qq || p.oznaka.toLowerCase().startsWith(qq) || vinoIme(vino(p.vino_id)).toLowerCase().includes(qq))
      .sort((a, b) => a.redoslijed - b.redoslijed || a.oznaka.localeCompare(b.oznaka, "hr", { numeric: true })),
    [data, qq] // eslint-disable-line react-hooks/exhaustive-deps
  );
  const go = (p: Posuda) => (akcija === "mjerenje" ? open({ kind: "mjerenje", posuda: p.id }) : open({ kind: "posuda", id: p.id, action: akcija }));

  return (
    <>
      <p className="text-lg font-semibold mb-2">{pitanje}</p>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Traži: oznaka ili vino" aria-label="Traži posudu" autoFocus={false}
        className="w-full rounded-xl border border-stone-300 px-4 min-h-12 text-[17px] mb-4 focus:outline-2 focus:outline-wine" />
      {!posude.length && <Notice>{need === "any" ? "Nema posuda." : "Nema posuda s vinom koje odgovaraju. Prazne posude se ovdje ne prikazuju."}</Notice>}
      {data.prostorije.filter((r) => r.aktivna).map((r) => {
        const list = posude.filter((p) => p.prostorija_id === r.id);
        if (!list.length) return null;
        const tanks = list.filter((p) => p.vrsta === "tank");
        const bacve = list.filter((p) => p.vrsta === "bacva");
        const grupe = new Map<string, Posuda[]>();
        bacve.forEach((b) => { const k = b.vino_id || ""; grupe.set(k, [...(grupe.get(k) || []), b]); });
        return (
          <section key={r.id} className="mb-5">
            <h3 className="text-sm font-semibold text-mute mb-2">{r.naziv}</h3>
            {tanks.length > 0 && (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 mb-2">
                {tanks.map((p) => {
                  const v = vino(p.vino_id);
                  const pct = p.litraza && p.litara ? Math.min(100, (p.litara / p.litraza) * 100) : 0;
                  return (
                    <button key={p.id} onClick={() => go(p)} className="text-left rounded-xl border border-line px-3 py-2 hover:border-wine focus-visible:outline-2 focus-visible:outline-wine">
                      <div className="font-cond font-bold text-[22px] leading-none">{p.oznaka}</div>
                      <div className="text-[13px] truncate mt-1">{v ? vinoIme(v) : "prazno"}</div>
                      <div className="h-1.5 rounded-full bg-stone-200 mt-1.5 overflow-hidden"><div className="h-full" style={{ width: pct + "%", background: v?.boja || "#999" }} /></div>
                      <div className="text-[12px] text-mute tabular mt-0.5">{num(p.litara, 0)} L</div>
                    </button>
                  );
                })}
              </div>
            )}
            {[...grupe.entries()].map(([k, l]) => {
              const v = vino(k);
              const key = r.id + k;
              const sum = l.reduce((s, b) => s + (b.litara || 0), 0);
              return (
                <div key={key} className="rounded-xl border border-line mb-2">
                  <button onClick={() => setOtvorena(otvorena === key ? null : key)} className="w-full flex items-center gap-3 px-3 min-h-14 text-left" aria-expanded={otvorena === key}>
                    <Dot c={v?.boja || "#ddd"} /><span className="flex-1"><b>{v ? vinoIme(v) : "Prazne bačve"}</b> <span className="text-mute text-sm">{l.length} bačava · {num(sum, 0)} L</span></span>
                    <span className="text-mute">{otvorena === key ? "▲" : "▼"}</span>
                  </button>
                  {otvorena === key && (
                    <div className="px-3 pb-3">
                      {akcija === "pretoci" && v && (
                        <button onClick={() => open({ kind: "grupa", vino: k })} className="w-full rounded-xl bg-wine text-white font-semibold min-h-12 mb-2">Sve ove bačve odjednom</button>
                      )}
                      <p className="text-sm text-mute mb-1">ili odaberi jednu bačvu:</p>
                      <div className="grid gap-1.5" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(52px, 1fr))" }}>
                        {l.map((b) => <button key={b.id} onClick={() => go(b)} className="rounded-lg border border-line min-h-11 font-cond font-bold text-[17px] hover:border-wine">{b.oznaka}</button>)}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </section>
        );
      })}
    </>
  );
}

"use client";
import { tr } from "@/lib/i18n";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { mojeIme, useStore } from "@/lib/store";
import { dana, fd, kadaTekst, mn, num, parseNum, today } from "@/lib/format";
import { aktivneKarence } from "@/lib/upozorenja";
import { kmlUGeoJSON, poligoni, povrsinaHa } from "@/lib/geo";
import type { Parcela, Zastita } from "@/lib/types";
import { Btn, Field, Input, Notice, NumInput, Select, Seg, Sheet, Summary, Textarea } from "./ui";
import Icon from "./Icon";
import type { ArkodParcela, Mod } from "./Karta";
import { bojaSorte } from "./Karta";
import { NdviParcela, NdviTab } from "./Ndvi";
import { ndviSlika } from "@/lib/ndvi";
import { arkodNaTocki, grubaGeometrija } from "@/lib/arkod";
import { trzisteVinarije } from "@/lib/vinarija-trziste";
import { sb } from "@/lib/supabase";

const Karta = dynamic(() => import("./Karta"), { ssr: false, loading: () => <div className="w-full h-[420px] md:h-[560px] rounded-2xl bg-stone-100 grid place-items-center text-mute">{tr("Učitavam kartu…")}</div> });

type Tab = "karta" | "table" | "zdravlje" | "zastita" | "dozrijevanje";

/** Table uvezene s ARKOD-a prije popravka imaju koordinate zaokružene na ~10 m. Jednom ih tiho dohvati ponovo, točno. */
function usePopraviArkod() {
  const { data, reload } = useStore();
  const radi = useRef(false);
  useEffect(() => {
    const grube = data.parcele.filter((p) => p.aktivna && p.arkod_id && grubaGeometrija(p.geom));
    if (!grube.length || radi.current) return;
    radi.current = true;
    (async () => {
      let ok = 0;
      for (const p of grube) {
        const ring: number[][] = p.geom.type === "Polygon" ? p.geom.coordinates[0] : p.geom.coordinates[0][0];
        const cx = ring.reduce((a, c) => a + c[0], 0) / ring.length, cy = ring.reduce((a, c) => a + c[1], 0) / ring.length;
        const korak = Math.max(1, Math.floor(ring.length / 6));
        const tocke = [[cx, cy], ...ring.filter((_, i) => i % korak === 0).map((c) => [c[0] * 0.8 + cx * 0.2, c[1] * 0.8 + cy * 0.2])];
        for (const [x, y] of tocke) {
          try {
            const f = await arkodNaTocki(x, y);
            if (f && f.id === String(p.arkod_id)) {
              const { error } = await sb.from("podrum_parcele").update({ geom: f.geom }).eq("id", p.id);
              if (!error) ok++;
              break;
            }
          } catch { break; }
        }
      }
      if (ok) await reload();
    })();
  }, [data.parcele]); // eslint-disable-line react-hooks/exhaustive-deps
}

export default function Vinograd() {
  const { data, open } = useStore();
  usePopraviArkod();
  const [tab, setTab] = useState<Tab>("karta");
  const parcele = data.parcele.filter((p) => p.aktivna).sort((a, b) => a.oznaka.localeCompare(b.oznaka, "hr", { numeric: true }));
  const ha = parcele.reduce((s, p) => s + Number(p.povrsina_ha || 0), 0);
  const naKarti = parcele.filter((p) => p.geom).length;
  const sorte = new Map<string, number>();
  parcele.forEach((p) => sorte.set(p.sorta || tr("Bez sorte"), (sorte.get(p.sorta || tr("Bez sorte")) || 0) + Number(p.povrsina_ha || 0)));

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <div className="flex flex-wrap gap-x-5 gap-y-1 flex-1 basis-full sm:basis-auto text-[15px] whitespace-nowrap">
          <span><b className="font-cond text-[22px]">{parcele.length}</b> <span className="text-mute">{tr("tabli")}</span></span>
          <span><b className="font-cond text-[22px]">{num(ha, 2)}</b> <span className="text-mute">ha</span></span>
          <span><b className="font-cond text-[22px]">{naKarti}</b> <span className="text-mute">{tr("na karti")}</span></span>
          <span><b className="font-cond text-[22px]">{sorte.size}</b> <span className="text-mute">{tr("sorti")}</span></span>
        </div>
        <Btn kind="ghost" className="!min-h-11" onClick={() => open({ kind: "analiza-grozdja" })}><Icon n="vina" size={18} />{tr("Uzorak grožđa")}</Btn>
        <Btn className="!min-h-11" onClick={() => open({ kind: "zastita" })}><Icon n="sprej" size={18} />{tr("Prskanje")}</Btn>
      </div>
      <div role="tablist" aria-label={tr("Vinograd")} className="flex gap-1 rounded-xl bg-stone-200/70 p-1 mb-4 overflow-x-auto">
        {([["karta", "Karta"], ["table", "Table"], ["zdravlje", "Satelit"], ["zastita", "Zaštita i gnojidba"], ["dozrijevanje", "Dozrijevanje"]] as [Tab, string][]).map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`shrink-0 px-4 h-10 rounded-lg text-[15px] font-semibold whitespace-nowrap ${tab === k ? "bg-white shadow-sm" : "text-mute"}`}>{l}</button>
        ))}
      </div>
      {tab === "karta" && <KartaTab parcele={parcele} />}
      {tab === "table" && <TableTab parcele={parcele} />}
      {tab === "zdravlje" && <NdviTab parcele={parcele} naKartu={() => setTab("karta")} />}
      {tab === "zastita" && <ZastitaTab />}
      {tab === "dozrijevanje" && <DozrijevanjeTab parcele={parcele} />}
    </div>
  );
}

function KartaTab({ parcele }: { parcele: Parcela[] }) {
  const { data, save, open, setToast, reload } = useStore();
  const [mod, setMod] = useState<Mod>("pregled");
  const [cilj, setCilj] = useState<string>(""); // postojeća tabla kojoj dodajemo oblik, ili "" = nova
  const { profil: trz } = trzisteVinarije(data.vinarija);
  const arkod = trz.obrasci.arkod, drzava = trz.naziv;
  const [kand, setKand] = useState<ArkodParcela | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [crtez, setCrtez] = useState<[number, number][]>([]);
  const [vise, setVise] = useState<ArkodParcela[]>([]);
  const [spremamVise, setSpremamVise] = useState(false);
  const [odabrana, setOdabrana] = useState<string | null>(null);
  const [sat, setSat] = useState<{ url: string; bbox: number[] } | null>(null);
  const [satUcit, setSatUcit] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const prebaciSat = async () => {
    if (sat) { URL.revokeObjectURL(sat.url); setSat(null); return; }
    setSatUcit(true);
    try { setSat(await ndviSlika(parcele)); } catch (e: any) { setToast({ text: e.message, error: true }); }
    setSatUcit(false);
  };
  const bez = parcele.filter((p) => !p.geom);
  const karence = aktivneKarence(data);

  const spremiOblik = async (geom: any, extra: Partial<Parcela> = {}) => {
    const povrsina = Number((extra.povrsina_ha ?? povrsinaHa(geom)).toFixed(4));
    if (cilj) {
      const p = parcele.find((x) => x.id === cilj)!;
      await save("podrum_parcele", { geom, povrsina_ha: p.povrsina_ha || povrsina, arkod_id: extra.arkod_id ?? p.arkod_id }, cilj, `${p.oznaka} je na karti.`);
    } else {
      const r = await save("podrum_parcele", { oznaka: extra.oznaka || `Tabla ${parcele.length + 1}`, geom, povrsina_ha: povrsina, arkod_id: extra.arkod_id || null, aktivna: true }, undefined, "Nova tabla je na karti. Upiši sortu.");
      if (r) open({ kind: "parcela", id: r.id });
    }
    setKand(null); setCrtez([]); setMod("pregled"); setCilj("");
  };

  const dodajSve = async () => {
    setSpremamVise(true);
    const { error } = await sb.from("podrum_parcele").insert(vise.map((v) => ({ vinarija_id: data.vinarija.id, oznaka: v.naziv || `ARKOD ${v.id}`, arkod_id: v.id, geom: v.geom, povrsina_ha: Number(v.povrsinaHa.toFixed(4)), aktivna: true })));
    setSpremamVise(false);
    if (error) return setToast({ text: tr("Ne mogu spremiti table. Pokušaj ponovo."), error: true });
    await reload();
    setToast({ text: `Dodano ${mn(vise.length, ["tabla", "table", "tabli"])}. Upiši im sortu u kartici Table.` });
    setVise([]); setMod("pregled"); setMsg(null);
  };

  const uvoz = async (f: File) => {
    const t = await f.text();
    let gj: any = null;
    try { gj = f.name.toLowerCase().endsWith(".kml") ? kmlUGeoJSON(t) : JSON.parse(t); } catch { return setToast({ text: tr("Ne mogu pročitati datoteku. Podržani su GeoJSON i KML."), error: true }); }
    const ps = poligoni(gj);
    if (!ps.length) return setToast({ text: tr("U datoteci nema površina (poligona)."), error: true });
    for (const [i, p] of ps.entries()) {
      await save("podrum_parcele", { oznaka: p.props.name || p.props.naziv || p.props.oznaka || `Uvoz ${i + 1}`, sorta: p.props.sorta || null, geom: p.geom, povrsina_ha: Number(povrsinaHa(p.geom).toFixed(4)), aktivna: true });
    }
    setToast({ text: `Uvezeno ${mn(ps.length, ["tabla", "table", "tabli"])}.` });
  };

  return (
    <div className="grid lg:grid-cols-[1fr_320px] gap-4">
      <div className="relative">
        <Karta parcele={parcele} odabrana={odabrana} mod={mod} crtez={crtez} setCrtez={setCrtez} satelit={sat}
          onParcela={(id) => { setOdabrana(id); open({ kind: "parcela", id }); }}
          vise={vise}
          onArkod={(p, err) => {
            if (mod !== "vise") { setKand(p); setMsg(err || null); return; }
            setMsg(err || null);
            if (!p) return;
            if (parcele.some((x) => String(x.arkod_id) === p.id)) { setMsg(`ARKOD ${p.id} je već u tablama.`); return; }
            setVise((v) => (v.some((x) => x.id === p.id) ? v.filter((x) => x.id !== p.id) : [...v, p]));
          }} />
        {mod !== "pregled" && (
          <div className="absolute left-3 right-3 bottom-3 z-[500] rounded-2xl bg-white/95 backdrop-blur shadow-xl p-3 md:left-auto md:w-[380px]">
            {mod === "arkod" && (
              <>
                <div className="font-bold mb-1">{tr("Klikni na parcelu na karti")}</div>
                <p className="text-[14px] text-mute mb-2">{tr("Približi se vinogradu. Žute granice su ARKOD parcele.")}{cilj ? ` Oblik ide tabli ${parcele.find((p) => p.id === cilj)?.oznaka}.` : ""}</p>
                {msg && <p className="text-[14px] text-amber-800 mb-2">{msg}</p>}
                {kand && (
                  <div className="rounded-xl bg-panel p-2.5 mb-2 text-[14px]">
                    <b>{tr("ARKOD")}{" "}{kand.id}</b>{kand.naziv ? ` · ${kand.naziv}` : ""}<br />{num(kand.povrsinaHa, 4)} ha
                  </div>
                )}
                <div className="flex gap-2">
                  <Btn kind="ghost" className="flex-1 !min-h-11" onClick={() => { setMod("pregled"); setKand(null); setCilj(""); }}>{tr("Odustani")}</Btn>
                  <Btn className="flex-1 !min-h-11" disabled={!kand} onClick={() => kand && spremiOblik(kand.geom, { arkod_id: kand.id, povrsina_ha: kand.povrsinaHa, oznaka: kand.naziv || undefined })}>{tr("Spremi tablu")}</Btn>
                </div>
              </>
            )}
            {mod === "vise" && (
              <>
                <div className="font-bold mb-1">{tr("Klikni sve svoje parcele")}</div>
                <p className="text-[14px] text-mute mb-2">{tr("Svaka kliknuta se oboji žuto. Ponovni klik je makne. Približi se da vidiš granice.")}</p>
                {msg && <p className="text-[14px] text-amber-800 mb-2">{msg}</p>}
                {vise.length > 0 && (
                  <ul className="max-h-40 overflow-y-auto rounded-xl bg-panel px-2.5 py-1.5 mb-2 text-[14px]">
                    {vise.map((v) => (
                      <li key={v.id} className="flex items-center gap-2 py-1">
                        <span className="flex-1 min-w-0 truncate"><b>{v.naziv || `ARKOD ${v.id}`}</b> <span className="text-mute">· {num(v.povrsinaHa, 2)} ha{v.uporaba != null && v.uporaba !== 410 ? " · nije vinograd" : ""}</span></span>
                        <button aria-label={tr("Makni")} className="text-mute px-1" onClick={() => setVise(vise.filter((x) => x.id !== v.id))}><Icon n="x" size={14} /></button>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="flex gap-2">
                  <Btn kind="ghost" className="flex-1 !min-h-11" onClick={() => { setMod("pregled"); setVise([]); setMsg(null); }}>{tr("Odustani")}</Btn>
                  <Btn className="flex-1 !min-h-11" disabled={!vise.length || spremamVise} onClick={dodajSve}>{spremamVise ? tr("Spremam…") : vise.length ? `Dodaj ${mn(vise.length, ["tablu", "table", "tabli"])}` : tr("Dodaj")}</Btn>
                </div>
              </>
            )}
            {mod === "crtanje" && (
              <>
                <div className="font-bold mb-1">{tr("Klikni kutove table redom")}</div>
                <p className="text-[14px] text-mute mb-2">{crtez.length < 3 ? `Treba još ${3 - crtez.length} točke.` : `${crtez.length} točaka · ${num(povrsinaHa({ type: "Polygon", coordinates: [[...crtez, crtez[0]]] }), 4)} ha`}</p>
                <div className="flex gap-2">
                  <Btn kind="ghost" className="!min-h-11" onClick={() => setCrtez(crtez.slice(0, -1))} disabled={!crtez.length}>{tr("Vrati točku")}</Btn>
                  <Btn kind="ghost" className="flex-1 !min-h-11" onClick={() => { setMod("pregled"); setCrtez([]); setCilj(""); }}>{tr("Odustani")}</Btn>
                  <Btn className="flex-1 !min-h-11" disabled={crtez.length < 3} onClick={() => spremiOblik({ type: "Polygon", coordinates: [[...crtez, crtez[0]]] })}>{tr("Gotovo")}</Btn>
                </div>
              </>
            )}
          </div>
        )}
      </div>
      <aside className="space-y-3">
        <div className="rounded-2xl border border-line bg-white p-4">
          <div className="font-bold mb-2">{tr("Dodaj tablu na kartu")}</div>
          <Field label={tr("Kojoj tabli?")} htmlFor="ct">
            <Select id="ct" value={cilj} onChange={(e) => setCilj(e.target.value)}>
              <option value="">{tr("Nova tabla")}</option>
              {bez.map((p) => <option key={p.id} value={p.id}>{p.oznaka}{p.sorta ? ` · ${p.sorta}` : ""}</option>)}
            </Select>
          </Field>
          <div className="grid gap-2">
            {arkod && !cilj && <Btn onClick={() => { setMod("vise"); setVise([]); setMsg(null); }} className="!min-h-11"><Icon n="karta" size={18} />{tr("Odaberi više ARKOD parcela")}</Btn>}
            {arkod && <Btn kind={cilj ? "primary" : "ghost"} onClick={() => { setMod("arkod"); setKand(null); setMsg(null); }} className="!min-h-11">{cilj ? <><Icon n="karta" size={18} />{tr("Odaberi ARKOD parcelu")}</> : tr("Jednu ARKOD parcelu")}</Btn>}
            {!arkod && <p className="text-[14px] text-mute">{tr("ARKOD je hrvatski registar, pa ga za državu")}{" "}{drzava}{" "}{tr("ne nudimo. Tablu nacrtaj rukom ili uvezi datoteku.")}</p>}
            <Btn kind="ghost" onClick={() => { setMod("crtanje"); setCrtez([]); }} className="!min-h-11">{tr("Nacrtaj rukom")}</Btn>
            <Btn kind="ghost" onClick={() => file.current?.click()} className="!min-h-11"><Icon n="izvoz" size={18} className="rotate-180" />{tr("Uvezi GeoJSON / KML")}</Btn>
            <input ref={file} type="file" accept=".geojson,.json,.kml" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) uvoz(f); e.target.value = ""; }} />
          </div>
          {bez.length > 0 && <p className="text-[13px] text-mute mt-2">{mn(bez.length, ["tabla još nije", "table još nisu", "tabli još nije"])}{" "}{tr("na karti.")}</p>}
        </div>
        {parcele.some((p) => p.geom) && (
          <div className="rounded-2xl border border-line bg-white p-4">
            <div className="flex items-center gap-2 mb-1"><Icon n="satelit" size={18} className="text-emerald-800" /><b className="flex-1">{tr("Satelitski NDVI")}</b>
              <button role="switch" aria-checked={!!sat} onClick={prebaciSat} disabled={satUcit} className={`w-12 h-7 rounded-full relative transition ${sat ? "bg-emerald-700" : "bg-stone-300"}`}><span className={`absolute top-1 w-5 h-5 rounded-full bg-white shadow transition-all ${sat ? "left-6" : "left-1"}`} /></button>
            </div>
            <p className="text-[13px] text-mute">{satUcit ? tr("Dohvaćam snimku…") : sat ? tr("Najjasnija snimka zadnjih 45 dana. Crveno je slabije, zeleno bujnije.") : tr("Oboji table prema tome koliko su zelene na zadnjoj snimci.")}</p>
            {sat && <div className="mt-2 h-2.5 rounded-full" style={{ background: "linear-gradient(90deg,#d7301f,#fc8d59,#fdcc8a,#ffffbf,#d9ef8b,#91cf60,#1a9850,#006837)" }} />}
            {sat && <div className="flex justify-between text-[11.5px] text-mute mt-0.5"><span>0,1</span><span>0,4</span><span>0,8</span></div>}
          </div>
        )}
        {karence.length > 0 && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
            <div className="font-bold text-amber-900 mb-1 flex items-center gap-2"><Icon n="sprej" size={18} />{tr("Karenca traje")}</div>
            <ul className="text-[14px] text-amber-950 space-y-0.5">
              {karence.map((k, i) => <li key={i}>{data.parcele.find((p) => p.id === k.parcela)?.oznaka}: do {fd(k.do)}</li>)}
            </ul>
          </div>
        )}
        <div className="rounded-2xl border border-line bg-white p-4">
          <div className="font-bold mb-2">{tr("Sorte")}</div>
          <ul className="space-y-1">
            {[...new Map(parcele.map((p) => [p.sorta || tr("Bez sorte"), 0])).keys()].map((s) => {
              const pp = parcele.filter((p) => (p.sorta || tr("Bez sorte")) === s);
              return (
                <li key={s} className="flex items-center gap-2 text-[14.5px]">
                  <span className="w-3 h-3 rounded-sm shrink-0" style={{ background: bojaSorte(s === "Bez sorte" ? null : s) }} />
                  <span className="flex-1">{s}</span>
                  <span className="text-mute tabular">{num(pp.reduce((x, p) => x + Number(p.povrsina_ha || 0), 0), 2)} ha</span>
                </li>
              );
            })}
          </ul>
        </div>
      </aside>
    </div>
  );
}

function TableTab({ parcele }: { parcele: Parcela[] }) {
  const { data, open, save } = useStore();
  const god = new Date().getFullYear();
  const karence = aktivneKarence(data);
  return (
    <div>
      <div className="flex justify-end mb-3"><Btn kind="ghost" className="!min-h-11" onClick={async () => { const r = await save("podrum_parcele", { oznaka: `Tabla ${parcele.length + 1}`, aktivna: true }); if (r) open({ kind: "parcela", id: r.id }); }}><Icon n="plus" size={18} />{tr("Nova tabla")}</Btn></div>
      <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
        {parcele.map((p) => {
          const kg = data.berba.filter((b) => !b.obrisano && b.parcela_id === p.id && b.datum?.startsWith(String(god))).reduce((s, b) => s + Number(b.kg), 0);
          const zadnja = data.zastita.find((z) => !z.obrisano && z.parcele.includes(p.id));
          const kar = karence.find((k) => k.parcela === p.id);
          return (
            <button key={p.id} onClick={() => open({ kind: "parcela", id: p.id })} className="text-left rounded-2xl border border-line bg-white p-4 hover:border-stone-300 hover:shadow-sm">
              <div className="flex items-center gap-2 mb-1">
                <span className="w-3 h-3 rounded-sm" style={{ background: bojaSorte(p.sorta) }} />
                <b className="text-[17px] flex-1 truncate">{p.oznaka}</b>
                {!p.geom && <span className="text-[11.5px] rounded-md bg-stone-100 px-1.5 py-0.5 text-mute">{tr("nije na karti")}</span>}
              </div>
              <div className="text-[14px] text-mute">{[p.sorta, p.povrsina_ha ? `${num(Number(p.povrsina_ha), 2)} ha` : null, p.broj_loza ? `${num(p.broj_loza, 0)} trsova` : null].filter(Boolean).join(" · ") || tr("Upiši sortu i površinu")}</div>
              <div className="flex flex-wrap gap-1.5 mt-2 text-[12.5px]">
                {kg > 0 && <span className="rounded-md bg-emerald-50 text-emerald-900 px-1.5 py-0.5">{tr("berba")}{" "}{god}: {num(kg, 0)} kg{p.povrsina_ha ? ` (${num(kg / Number(p.povrsina_ha) / 1000, 1)} t/ha)` : ""}</span>}
                {zadnja && <span className="rounded-md bg-panel px-1.5 py-0.5">{tr("prskano")}{" "}{fd(zadnja.datum).replace(/ \d{4}\.$/, "")}</span>}
                {kar && <span className="rounded-md bg-amber-100 text-amber-900 px-1.5 py-0.5 font-semibold">{tr("karenca do")}{" "}{fd(kar.do).replace(/ \d{4}\.$/, "")}</span>}
              </div>
            </button>
          );
        })}
      </div>
      {!parcele.length && <p className="text-mute text-center py-10">{tr("Još nema tabli. Dodaj ih na karti ili tipkom „Nova tabla”.")}</p>}
    </div>
  );
}

function ZastitaTab() {
  const { data, open } = useStore();
  const godine = [...new Set(data.zastita.filter((z) => !z.obrisano).map((z) => z.datum.slice(0, 4)))].sort().reverse();
  const [god, setGod] = useState(godine[0] || String(new Date().getFullYear()));
  const list = data.zastita.filter((z) => !z.obrisano && z.datum.startsWith(god));
  const sredstva = new Map<string, { n: number; kol: number; jed: string }>();
  list.forEach((z) => { const r = sredstva.get(z.sredstvo) || { n: 0, kol: 0, jed: (z.jedinica || "").split("/")[0] }; r.n++; r.kol += Number(z.kolicina || 0); sredstva.set(z.sredstvo, r); });

  const ispis = () => {
    const w = window.open("", "_blank");
    if (!w) return;
    const ime = (ids: string[]) => ids.map((i) => data.parcele.find((p) => p.id === i)?.oznaka || "").join(", ");
    w.document.write(`<!doctype html><html lang="hr"><head><meta charset="utf-8"><title>Evidencija primjene SZB ${god}</title><style>body{font:12px/1.4 Arial,sans-serif;margin:24px;color:#111}h1{font-size:18px;margin:0 0 4px}table{border-collapse:collapse;width:100%;margin-top:12px}th,td{border:1px solid #999;padding:4px 6px;text-align:left;vertical-align:top}th{background:#eee}@media print{button{display:none}}</style></head><body>
<button onclick="print()" style="float:right;padding:8px 14px">Ispiši</button>
<h1>Evidencija o primjeni sredstava za zaštitu bilja i gnojiva, ${god}.</h1><div>${data.vinarija.naziv}</div>
<table><thead><tr><th>Datum</th><th>Tabla / ARKOD</th><th>Površina (ha)</th><th>Vrsta</th><th>Sredstvo</th><th>Aktivna tvar</th><th>Doza</th><th>Utrošeno</th><th>Razlog primjene</th><th>Karenca (dana)</th><th>Primijenio</th></tr></thead><tbody>
${[...list].reverse().map((z) => `<tr><td>${fd(z.datum)}</td><td>${ime(z.parcele)}<br><small>${z.parcele.map((i) => data.parcele.find((p) => p.id === i)?.arkod_id).filter(Boolean).join(", ")}</small></td><td>${z.povrsina_ha ? num(Number(z.povrsina_ha), 2) : ""}</td><td>${z.vrsta === "zastita" ? tr("Zaštita") : z.vrsta === "gnojidba" ? tr("Gnojidba") : tr("Ostalo")}</td><td>${z.sredstvo}</td><td>${z.aktivna_tvar || ""}</td><td>${z.doza != null ? num(Number(z.doza)) + " " + (z.jedinica || "") : ""}</td><td>${z.kolicina != null ? num(Number(z.kolicina)) : ""}</td><td>${z.razlog || ""}</td><td>${z.karenca_dana ?? ""}</td><td>${z.ime || ""}</td></tr>`).join("")}
</tbody></table><p style="margin-top:16px;color:#555">Izrađeno ${new Date().toLocaleString("hr-HR")} u aplikaciji Podrum. Evidenciju čuvati najmanje tri godine.</p></body></html>`);
    w.document.close();
  };

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <Select value={god} onChange={(e) => setGod(e.target.value)} aria-label={tr("Godina")} className="!w-auto !min-h-11">
          {(godine.length ? godine : [god]).map((g) => <option key={g}>{g}</option>)}
        </Select>
        <span className="text-mute flex-1">{mn(list.length, ["primjena", "primjene", "primjena"])}</span>
        <Btn kind="ghost" className="!min-h-11" onClick={ispis} disabled={!list.length}><Icon n="ispis" size={18} />{tr("Evidencija za inspekciju")}</Btn>
        <Btn className="!min-h-11" onClick={() => open({ kind: "zastita" })}><Icon n="plus" size={18} />{tr("Novo prskanje")}</Btn>
      </div>
      {sredstva.size > 0 && (
        <div className="flex flex-wrap gap-2 mb-3">
          {[...sredstva.entries()].sort((a, b) => b[1].n - a[1].n).map(([s, r]) => (
            <span key={s} className="rounded-xl bg-panel px-3 py-1.5 text-[14px]"><b>{s}</b> <span className="text-mute">{r.n}×{r.kol ? ` · ${num(r.kol)} ${r.jed}` : ""}</span></span>
          ))}
        </div>
      )}
      <ul className="rounded-2xl border border-line bg-white divide-y divide-line">
        {list.map((z) => <ZastitaRed key={z.id} z={z} />)}
        {!list.length && <li className="p-6 text-center text-mute">{tr("Nema upisanih prskanja za")}{" "}{god}{tr(". Evidencija je obavezna i čuva se tri godine.")}</li>}
      </ul>
    </div>
  );
}

function ZastitaRed({ z }: { z: Zastita }) {
  const { data, open } = useStore();
  const kraj = z.karenca_dana ? new Date(new Date(z.datum + "T12:00").getTime() + z.karenca_dana * 864e5).toISOString().slice(0, 10) : null;
  const traje = kraj && (dana(kraj) ?? 1) <= 0;
  return (
    <li>
      <button onClick={() => open({ kind: "zastita", id: z.id })} className="w-full text-left px-4 py-3 hover:bg-stone-50 flex gap-3">
        <span className={`w-9 h-9 rounded-xl grid place-items-center shrink-0 ${z.vrsta === "zastita" ? "bg-emerald-100 text-emerald-800" : z.vrsta === "gnojidba" ? "bg-amber-100 text-amber-800" : "bg-stone-100 text-stone-700"}`}><Icon n="sprej" size={18} /></span>
        <span className="flex-1 min-w-0">
          <span className="flex flex-wrap items-baseline gap-x-2"><b className="text-[15.5px]">{z.sredstvo}</b>{z.doza != null && <span className="text-mute text-[14px]">{num(Number(z.doza))} {z.jedinica}</span>}{z.razlog && <span className="text-mute text-[14px]">· {z.razlog}</span>}</span>
          <span className="block text-[13.5px] text-mute">{fd(z.datum)} · {z.parcele.map((i) => data.parcele.find((p) => p.id === i)?.oznaka).filter(Boolean).join(", ") || "—"}{z.povrsina_ha ? ` · ${num(Number(z.povrsina_ha), 2)} ha` : ""} · {z.ime}</span>
          {kraj && <span className={`inline-block mt-1 rounded-md px-1.5 py-0.5 text-[12px] font-semibold ${traje ? "bg-amber-100 text-amber-900" : "bg-stone-100 text-mute"}`}>{tr("karenca")}{" "}{z.karenca_dana} d {traje ? `· do ${fd(kraj)}` : "· prošla"}</span>}
        </span>
      </button>
    </li>
  );
}

function DozrijevanjeTab({ parcele }: { parcele: Parcela[] }) {
  const { data, open } = useStore();
  const god = String(new Date().getFullYear());
  const pon = new Set(data.operacije.filter((o) => o.ponistena_s).map((o) => o.id));
  const an = data.analize.filter((a) => a.parcela_id && !(a.operacija_id && pon.has(a.operacija_id)));
  const godine = [...new Set(an.map((a) => a.datum.slice(0, 4)))].sort().reverse();
  const [g, setG] = useState(godine[0] || god);
  const sa = parcele.map((p) => ({ p, a: an.filter((x) => x.parcela_id === p.id && x.datum.startsWith(g)).sort((x, y) => x.datum.localeCompare(y.datum)) })).filter((x) => x.a.length);
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <Select value={g} onChange={(e) => setG(e.target.value)} aria-label={tr("Godina")} className="!w-auto !min-h-11">{(godine.length ? godine : [god]).map((x) => <option key={x}>{x}</option>)}</Select>
        <p className="text-mute flex-1">{tr("Uzorci grožđa po tablama prije berbe: Babo, kiseline, pH. Krivulja pokazuje kad je koja tabla zrela.")}</p>
        <Btn className="!min-h-11" onClick={() => open({ kind: "analiza-grozdja" })}><Icon n="plus" size={18} />{tr("Uzorak grožđa")}</Btn>
      </div>
      <div className="grid md:grid-cols-2 gap-3">
        {sa.map(({ p, a }) => {
          const zad = a[a.length - 1];
          return (
            <div key={p.id} className="rounded-2xl border border-line bg-white p-4">
              <div className="flex items-center gap-2 mb-2"><span className="w-3 h-3 rounded-sm" style={{ background: bojaSorte(p.sorta) }} /><b className="flex-1">{p.oznaka}</b><span className="text-mute text-[14px]">{p.sorta}</span></div>
              <Krivulja tocke={a.filter((x) => x.babo != null).map((x) => [x.datum, Number(x.babo)])} boja="#7d1631" jedinica="°Oe" />
              <div className="flex flex-wrap gap-1.5 mt-2 text-[13px]">
                <span className="rounded-md bg-panel px-1.5 py-0.5">{tr("zadnje")}{" "}{fd(zad.datum).replace(/ \d{4}\.$/, "")}</span>
                {zad.babo != null && <span className="rounded-md bg-wine/10 text-wine px-1.5 py-0.5 font-semibold">{tr("Babo")}{" "}{num(Number(zad.babo))}</span>}
                {zad.uk_kiselina != null && <span className="rounded-md bg-panel px-1.5 py-0.5">{tr("UK")}{" "}{num(Number(zad.uk_kiselina))} g/L</span>}
                {zad.ph != null && <span className="rounded-md bg-panel px-1.5 py-0.5">pH {num(Number(zad.ph))}</span>}
              </div>
            </div>
          );
        })}
      </div>
      {!sa.length && <p className="text-mute text-center py-10">{tr("Za")}{" "}{g}{tr(". još nema uzoraka grožđa.")}</p>}
    </div>
  );
}

/** Mala linijska krivulja (SVG). */
export function Krivulja({ tocke, boja, jedinica, visina = 90 }: { tocke: [string, number][]; boja: string; jedinica: string; visina?: number }) {
  if (tocke.length < 1) return <div className="text-mute text-[13px]">{tr("Nema dovoljno podataka za krivulju.")}</div>;
  const W = 300, H = visina, pad = 18;
  const xs = tocke.map(([d]) => new Date(d).getTime()), ys = tocke.map(([, v]) => v);
  const x0 = Math.min(...xs), x1 = Math.max(...xs) || x0 + 1, y0 = Math.min(...ys), y1 = Math.max(...ys);
  const sx = (x: number) => pad + ((x - x0) / Math.max(1, x1 - x0)) * (W - pad * 2);
  const sy = (y: number) => H - pad - ((y - y0) / Math.max(0.0001, y1 - y0)) * (H - pad * 2);
  const pts = tocke.map(([, v], i) => `${tocke.length === 1 ? W / 2 : sx(xs[i])},${y1 === y0 ? H / 2 : sy(v)}`);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`Krivulja od ${num(ys[0])} do ${num(ys[ys.length - 1])} ${jedinica}`}>
      <polyline points={pts.join(" ")} fill="none" stroke={boja} strokeWidth="2.5" strokeLinejoin="round" />
      {pts.map((p, i) => { const [x, y] = p.split(",").map(Number); return <g key={i}><circle cx={x} cy={y} r="3.5" fill="#fff" stroke={boja} strokeWidth="2" /><text x={x} y={y - 8} textAnchor="middle" fontSize="10" fill="#6b625a">{num(ys[i])}</text></g>; })}
    </svg>
  );
}

export function ParcelaSheet({ id }: { id: string }) {
  const { data, save, close, open } = useStore();
  const p = data.parcele.find((x) => x.id === id);
  const [f, setF] = useState(() => ({
    oznaka: p?.oznaka || "", sorta: p?.sorta || "", povrsina: p?.povrsina_ha != null ? String(p.povrsina_ha).replace(".", ",") : "", loze: p?.broj_loza ? String(p.broj_loza) : "",
    podloga: p?.podloga || "", uzgoj: p?.uzgoj || "", sadnja: p?.godina_sadnje ? String(p.godina_sadnje) : "", vinogorje: p?.vinogorje || "", arkod: p?.arkod_id || "", lokacija: p?.lokacija || "", napomena: p?.napomena || "",
  }));
  const [ured, setUred] = useState(false);
  if (!p) return null;
  const sorte = [...new Set(data.parcele.map((x) => x.sorta).filter(Boolean))] as string[];
  const berba = data.berba.filter((b) => !b.obrisano && b.parcela_id === p.id);
  const poGod = new Map<string, number>();
  berba.forEach((b) => poGod.set(b.datum?.slice(0, 4) || "?", (poGod.get(b.datum?.slice(0, 4) || "?") || 0) + Number(b.kg)));
  const zast = data.zastita.filter((z) => !z.obrisano && z.parcele.includes(p.id)).slice(0, 6);
  const kar = aktivneKarence(data).find((k) => k.parcela === p.id);
  const spremi = async () => {
    const r = await save("podrum_parcele", {
      oznaka: f.oznaka.trim() || p.oznaka, sorta: f.sorta.trim() || null, povrsina_ha: parseNum(f.povrsina), broj_loza: f.loze ? Math.round(parseNum(f.loze) || 0) : null,
      podloga: f.podloga.trim() || null, uzgoj: f.uzgoj.trim() || null, godina_sadnje: f.sadnja ? Math.round(parseNum(f.sadnja) || 0) || null : null,
      vinogorje: f.vinogorje.trim() || null, arkod_id: f.arkod.trim() || null, lokacija: f.lokacija.trim() || null, napomena: f.napomena.trim() || null,
    }, p.id, "Tabla spremljena.");
    if (r) setUred(false);
  };
  return (
    <Sheet open onClose={close} title={<span className="flex items-center gap-2"><span className="w-3.5 h-3.5 rounded-sm" style={{ background: bojaSorte(p.sorta) }} />{p.oznaka}</span>}>
      {!ured ? (
        <>
          {kar && <Notice tone="warn"><b>{tr("Karenca traje do")}{" "}{fd(kar.do)}</b> ({kar.sredstvo}). Ne brati prije toga.</Notice>}
          <dl className="rounded-2xl bg-panel px-4 py-1 mb-4">
            {([["Sorta", p.sorta], ["Površina", p.povrsina_ha ? `${num(Number(p.povrsina_ha), 4)} ha` : null], ["Broj trsova", p.broj_loza ? num(p.broj_loza, 0) : null], ["Podloga", p.podloga], ["Uzgojni oblik", p.uzgoj], ["Godina sadnje", p.godina_sadnje ? `${p.godina_sadnje}. (${new Date().getFullYear() - p.godina_sadnje} god.)` : null], ["Vinogorje", p.vinogorje], ["ARKOD", p.arkod_id], ["Lokacija", p.lokacija], ["Napomena", p.napomena]] as [string, any][]).filter(([, v]) => v).map(([l, v]) => (
              <div key={l} className="grid grid-cols-[120px_1fr] gap-3 py-2 border-b border-line last:border-b-0"><dt className="text-mute text-[14px]">{l}</dt><dd className="text-[15px]">{v}</dd></div>
            ))}
            {!p.sorta && !p.povrsina_ha && <p className="py-3 text-mute">{tr("Još nema podataka. Dodirni „Uredi”.")}</p>}
          </dl>
          <NdviParcela p={p} />
          <div className="grid grid-cols-2 gap-2 mb-4">
            <button onClick={() => open({ kind: "zastita", parcela: p.id })} className="text-left rounded-2xl bg-wine text-white px-3.5 py-2.5 min-h-14"><div className="font-bold">{tr("Prskanje")}</div><div className="text-[13px] text-white/80">{tr("zaštita ili gnojidba")}</div></button>
            <button onClick={() => open({ kind: "analiza-grozdja", parcela: p.id })} className="text-left rounded-2xl border border-line px-3.5 py-2.5 min-h-14"><div className="font-bold">{tr("Uzorak grožđa")}</div><div className="text-[13px] text-mute">{tr("Babo, kiseline, pH")}</div></button>
            <button onClick={() => open({ kind: "zadatak", parcela: p.id })} className="text-left rounded-2xl border border-line px-3.5 py-2.5 min-h-14"><div className="font-bold">{tr("Zadatak")}</div><div className="text-[13px] text-mute">{tr("rezidba, košnja…")}</div></button>
            <button onClick={() => setUred(true)} className="text-left rounded-2xl border border-line px-3.5 py-2.5 min-h-14"><div className="font-bold">{tr("Uredi")}</div><div className="text-[13px] text-mute">{tr("sorta, površina, ARKOD")}</div></button>
          </div>
          {poGod.size > 0 && (
            <div className="rounded-2xl border border-line p-4 mb-3">
              <div className="font-bold mb-1">{tr("Berba po godinama")}</div>
              <ul className="text-[15px]">{[...poGod.entries()].sort().reverse().map(([g, kg]) => <li key={g} className="flex py-1 border-b border-line last:border-0"><span className="flex-1">{g}.</span><b className="tabular">{num(kg, 0)} kg</b>{p.povrsina_ha ? <span className="text-mute w-24 text-right tabular">{num(kg / Number(p.povrsina_ha) / 1000, 1)}{" "}{tr("t/ha")}</span> : null}</li>)}</ul>
            </div>
          )}
          <div className="rounded-2xl border border-line p-4 mb-3">
            <div className="font-bold mb-1">{tr("Zadnja prskanja")}</div>
            {zast.length ? <ul className="text-[14.5px]">{zast.map((z) => <li key={z.id} className="py-1 border-b border-line last:border-0"><b>{z.sredstvo}</b> <span className="text-mute">· {fd(z.datum)}{z.razlog ? ` · ${z.razlog}` : ""}</span></li>)}</ul> : <p className="text-mute">{tr("Još nema.")}</p>}
          </div>
          {p.geom && <Btn kind="danger" className="w-full mb-2" onClick={() => save("podrum_parcele", { geom: null }, p.id, "Tabla je maknuta s karte.")}>{tr("Makni s karte")}</Btn>}
          <Btn kind="ghost" className="w-full" onClick={async () => { await save("podrum_parcele", { aktivna: false }, p.id, `${p.oznaka} je arhivirana.`); close(); }}>Arhiviraj tablu (više se ne obrađuje)</Btn>
        </>
      ) : (
        <>
          <Field label={tr("Naziv table")} htmlFor="po"><Input id="po" value={f.oznaka} onChange={(e) => setF({ ...f, oznaka: e.target.value })} /></Field>
          <Field label={tr("Sorta")} htmlFor="ps"><Input id="ps" list="sorte" value={f.sorta} onChange={(e) => setF({ ...f, sorta: e.target.value })} placeholder={tr("npr. Plavac Mali")} /></Field>
          <datalist id="sorte">{sorte.map((s) => <option key={s} value={s} />)}</datalist>
          <div className="grid grid-cols-2 gap-3">
            <Field label={tr("Površina")} htmlFor="pp"><NumInput id="pp" value={f.povrsina} onChange={(v) => setF({ ...f, povrsina: v })} unit="ha" /></Field>
            <Field label={tr("Broj trsova")} htmlFor="pl"><NumInput id="pl" value={f.loze} onChange={(v) => setF({ ...f, loze: v })} /></Field>
            <Field label={tr("Podloga")} htmlFor="ppo"><Input id="ppo" value={f.podloga} onChange={(e) => setF({ ...f, podloga: e.target.value })} placeholder={tr("npr. Kober 5BB")} /></Field>
            <Field label={tr("Godina sadnje")} htmlFor="pg"><NumInput id="pg" value={f.sadnja} onChange={(v) => setF({ ...f, sadnja: v })} /></Field>
          </div>
          <Field label={tr("Uzgojni oblik")} htmlFor="pu"><Input id="pu" value={f.uzgoj} onChange={(e) => setF({ ...f, uzgoj: e.target.value })} placeholder={tr("npr. Guyot, kordonac, glava")} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={tr("Vinogorje")} htmlFor="pv"><Input id="pv" value={f.vinogorje} onChange={(e) => setF({ ...f, vinogorje: e.target.value })} /></Field>
            <Field label={tr("ARKOD ID")} htmlFor="pa"><Input id="pa" value={f.arkod} onChange={(e) => setF({ ...f, arkod: e.target.value })} /></Field>
          </div>
          <Field label={tr("Lokacija / položaj")} htmlFor="plo"><Input id="plo" value={f.lokacija} onChange={(e) => setF({ ...f, lokacija: e.target.value })} /></Field>
          <Field label={tr("Napomena")} htmlFor="pn"><Textarea id="pn" value={f.napomena} onChange={(e) => setF({ ...f, napomena: e.target.value })} /></Field>
          <Btn className="w-full mb-2" onClick={spremi}>{tr("Spremi")}</Btn>
          <Btn kind="ghost" className="w-full" onClick={() => setUred(false)}>{tr("Odustani")}</Btn>
        </>
      )}
    </Sheet>
  );
}

const RAZLOZI = ["Peronospora", "Pepelnica", "Siva plijesan", "Grozdov moljac", "Crna pjegavost", "Ekskorioza", "Američki cvrčak", "Grinje", "Korovi", "Gnojidba", "Folijarna prihrana"];
const JEDINICE = ["L/ha", "kg/ha", "mL/100 L", "g/100 L", "%"];

export function ZastitaSheet({ id, parcela }: { id?: string; parcela?: string }) {
  const { data, save, close, userId } = useStore();
  const z = id ? data.zastita.find((x) => x.id === id) : undefined;
  const parcele = data.parcele.filter((p) => p.aktivna).sort((a, b) => a.oznaka.localeCompare(b.oznaka, "hr", { numeric: true }));
  const zadnja = data.zastita.find((x) => !x.obrisano);
  const [f, setF] = useState({
    datum: z?.datum || today(), vrsta: (z?.vrsta || "zastita") as Zastita["vrsta"], parcele: z?.parcele || (parcela ? [parcela] : []),
    sredstvo: z?.sredstvo || "", tvar: z?.aktivna_tvar || "", doza: z?.doza != null ? String(z.doza).replace(".", ",") : "", jedinica: z?.jedinica || "L/ha",
    kolicina: z?.kolicina != null ? String(z.kolicina).replace(".", ",") : "", karenca: z?.karenca_dana != null ? String(z.karenca_dana) : "", razlog: z?.razlog || "", voda: z?.voda_l != null ? String(z.voda_l) : "", napomena: z?.napomena || "",
  });
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const ha = f.parcele.reduce((s, i) => s + Number(data.parcele.find((p) => p.id === i)?.povrsina_ha || 0), 0);
  const doza = parseNum(f.doza);
  const procjena = doza != null && ha && (f.jedinica === "L/ha" || f.jedinica === "kg/ha") ? doza * ha : null;
  const prethodna = [...new Map(data.zastita.filter((x) => !x.obrisano).map((x) => [x.sredstvo, x])).values()];
  const sorte = [...new Set(parcele.map((p) => p.sorta).filter(Boolean))] as string[];
  const tog = (pid: string) => setF({ ...f, parcele: f.parcele.includes(pid) ? f.parcele.filter((x) => x !== pid) : [...f.parcele, pid] });
  const uzmiSredstvo = (s: string) => {
    const p = prethodna.find((x) => x.sredstvo.toLowerCase() === s.toLowerCase());
    setF({ ...f, sredstvo: s, ...(p && !z ? { tvar: p.aktivna_tvar || f.tvar, doza: p.doza != null ? String(p.doza).replace(".", ",") : f.doza, jedinica: p.jedinica || f.jedinica, karenca: p.karenca_dana != null ? String(p.karenca_dana) : f.karenca } : {}) });
  };
  const spremi = async () => {
    setErr(null);
    if (!f.parcele.length) return setErr("Odaberi barem jednu tablu.");
    if (!f.sredstvo.trim()) return setErr("Upiši sredstvo.");
    setBusy(true);
    const row: any = {
      datum: f.datum, vrsta: f.vrsta, parcele: f.parcele, sredstvo: f.sredstvo.trim(), aktivna_tvar: f.tvar.trim() || null, doza, jedinica: f.jedinica,
      kolicina: parseNum(f.kolicina) ?? (procjena != null ? Number(procjena.toFixed(2)) : null), povrsina_ha: ha ? Number(ha.toFixed(4)) : null,
      karenca_dana: f.karenca ? Math.round(parseNum(f.karenca) || 0) : null, razlog: f.razlog.trim() || null, voda_l: parseNum(f.voda), napomena: f.napomena.trim() || null,
    };
    if (!z) row.ime = mojeIme(data, userId);
    const r = await save("podrum_zastita", row, z?.id, z ? tr("Spremljeno.") : `Upisano: ${row.sredstvo} na ${mn(f.parcele.length, ["tablu", "table", "tabli"])}`);
    setBusy(false);
    if (r) close();
  };
  return (
    <Sheet open onClose={close} title={z ? tr("Prskanje") : tr("Novo prskanje ili gnojidba")}>
      {z && <p className="text-[13px] text-mute mb-3">{tr("Upisao")}{" "}{z.ime || "?"} · {kadaTekst(z.created_at)}</p>}
      <Seg value={f.vrsta} onChange={(v) => setF({ ...f, vrsta: v })} options={[["zastita", "Zaštita"], ["gnojidba", "Gnojidba"], ["ostalo", "Ostalo"]]} />
      <Field label={tr("Datum")} htmlFor="zd"><Input id="zd" type="date" value={f.datum} max={today()} onChange={(e) => setF({ ...f, datum: e.target.value })} /></Field>
      <div className="flex items-center mb-1.5"><span className="font-semibold flex-1">{tr("Koje table?")}</span>
        <button type="button" onClick={() => setF({ ...f, parcele: f.parcele.length === parcele.length ? [] : parcele.map((p) => p.id) })} className="text-wine font-semibold text-[14px] min-h-9">{f.parcele.length === parcele.length ? tr("Ništa") : "Sve"}</button>
      </div>
      {sorte.length > 1 && (
        <div className="flex flex-wrap gap-1.5 mb-2">{sorte.map((s) => <button key={s} type="button" onClick={() => setF({ ...f, parcele: [...new Set([...f.parcele, ...parcele.filter((p) => p.sorta === s).map((p) => p.id)])] })} className="rounded-lg bg-panel px-2.5 h-8 text-[13px] font-semibold">{tr("+ sve")}{" "}{s}</button>)}</div>
      )}
      <div className="flex flex-wrap gap-1.5 mb-1 max-h-48 overflow-y-auto">
        {parcele.map((p) => (
          <button key={p.id} type="button" role="checkbox" aria-checked={f.parcele.includes(p.id)} onClick={() => tog(p.id)}
            className={`rounded-xl border px-3 h-10 text-[14px] font-semibold ${f.parcele.includes(p.id) ? "border-wine bg-wine/10 text-wine" : "border-stone-300 bg-white"}`}>{p.oznaka}</button>
        ))}
      </div>
      <p className="text-[13px] text-mute mb-4">{f.parcele.length ? `${mn(f.parcele.length, ["tabla", "table", "tabli"])} · ${num(ha, 2)} ha` : tr("Ništa odabrano")}</p>
      <Field label={tr("Sredstvo")} htmlFor="zs" help={zadnja && !z ? `Zadnje upisano: ${zadnja.sredstvo}` : undefined}>
        <Input id="zs" list="sredstva-szb" value={f.sredstvo} onChange={(e) => uzmiSredstvo(e.target.value)} placeholder={tr("trgovački naziv")} />
      </Field>
      <datalist id="sredstva-szb">{prethodna.map((x) => <option key={x.sredstvo} value={x.sredstvo} />)}</datalist>
      <Field label={tr("Aktivna tvar (nije obavezno)")} htmlFor="zt"><Input id="zt" value={f.tvar} onChange={(e) => setF({ ...f, tvar: e.target.value })} placeholder={tr("npr. bakreni oksiklorid")} /></Field>
      <div className="grid grid-cols-[1fr_130px] gap-3">
        <Field label={tr("Doza")} htmlFor="zdz"><NumInput id="zdz" value={f.doza} onChange={(v) => setF({ ...f, doza: v })} /></Field>
        <Field label={tr("Jedinica")} htmlFor="zj"><Select id="zj" value={f.jedinica} onChange={(e) => setF({ ...f, jedinica: e.target.value })}>{JEDINICE.map((j) => <option key={j}>{j}</option>)}</Select></Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label={tr("Ukupno utrošeno")} htmlFor="zk"><NumInput id="zk" value={f.kolicina} onChange={(v) => setF({ ...f, kolicina: v })} placeholder={procjena != null ? num(procjena, 2) : ""} unit={f.jedinica.split("/")[0]} /></Field>
        <Field label={tr("Voda")} htmlFor="zv"><NumInput id="zv" value={f.voda} onChange={(v) => setF({ ...f, voda: v })} unit="L" /></Field>
      </div>
      <Field label={tr("Karenca")} htmlFor="zka" help={tr("Broj dana od prskanja do berbe, piše na etiketi sredstva.")}><NumInput id="zka" value={f.karenca} onChange={(v) => setF({ ...f, karenca: v })} unit="dana" /></Field>
      <Field label={tr("Protiv čega / razlog")} htmlFor="zr"><Input id="zr" list="razlozi" value={f.razlog} onChange={(e) => setF({ ...f, razlog: e.target.value })} /></Field>
      <datalist id="razlozi">{RAZLOZI.map((r) => <option key={r} value={r} />)}</datalist>
      <Field label={tr("Napomena")} htmlFor="zn"><Input id="zn" value={f.napomena} onChange={(e) => setF({ ...f, napomena: e.target.value })} placeholder={tr("vrijeme, stroj, uvjeti…")} /></Field>
      {f.karenca && f.datum && <Summary>{tr("Karenca do")}{" "}<b>{fd(new Date(new Date(f.datum + "T12:00").getTime() + (parseNum(f.karenca) || 0) * 864e5).toISOString().slice(0, 10))}</b>{tr(". Do tada se te table ne beru.")}</Summary>}
      {err && <Notice tone="error">{err}</Notice>}
      <Btn className="w-full mb-2" disabled={busy} onClick={spremi}>{busy ? tr("Spremam…") : tr("Spremi")}</Btn>
      {z && <Btn kind="danger" className="w-full" onClick={async () => { await save("podrum_zastita", { obrisano: true }, z.id, "Unos je obrisan (ostaje u Dnevniku)."); close(); }}>{tr("Obriši unos")}</Btn>}
    </Sheet>
  );
}

export function AnalizaGrozdjaSheet({ parcela }: { parcela?: string }) {
  const { data, op, close } = useStore();
  const parcele = data.parcele.filter((p) => p.aktivna).sort((a, b) => a.oznaka.localeCompare(b.oznaka, "hr", { numeric: true }));
  const [f, setF] = useState({ parcela: parcela || "", datum: today(), babo: "", uk: "", ph: "", yan: "", nap: "" });
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const spremi = async () => {
    setErr(null);
    const p = parcele.find((x) => x.id === f.parcela);
    if (!p) return setErr("Odaberi tablu.");
    const babo = parseNum(f.babo), uk = parseNum(f.uk), ph = parseNum(f.ph), yan = parseNum(f.yan);
    if (babo == null && uk == null && ph == null) return setErr("Upiši barem Babo, kiseline ili pH.");
    setBusy(true);
    const vals = [babo != null ? `Babo ${num(babo)}` : "", uk != null ? `UK ${num(uk)}` : "", ph != null ? `pH ${num(ph)}` : ""].filter(Boolean).join(", ");
    const id = await op({ vrsta: "analiza", opis: `Dozrijevanje ${p.oznaka}${p.sorta ? ` (${p.sorta})` : ""}: ${vals}`, datum: f.datum, analiza: { parcela: p.id, babo, uk_kiselina: uk, ph, yan, napomena: f.nap.trim() || null, izvor: "vlastito" } });
    setBusy(false);
    if (id) close();
  };
  return (
    <Sheet open onClose={close} title={tr("Uzorak grožđa")}>
      <p className="text-mute mb-4">{tr("Mjerenje zrelosti prije berbe. Iz uzoraka se crta krivulja dozrijevanja po tabli.")}</p>
      <Field label={tr("Tabla")} htmlFor="ap">
        <Select id="ap" value={f.parcela} onChange={(e) => setF({ ...f, parcela: e.target.value })}>
          <option value="">{tr("Odaberi…")}</option>
          {parcele.map((p) => <option key={p.id} value={p.id}>{p.oznaka}{p.sorta ? ` · ${p.sorta}` : ""}</option>)}
        </Select>
      </Field>
      <Field label={tr("Datum")} htmlFor="ad"><Input id="ad" type="date" value={f.datum} max={today()} onChange={(e) => setF({ ...f, datum: e.target.value })} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label={tr("Babo")} htmlFor="ab"><NumInput id="ab" value={f.babo} onChange={(v) => setF({ ...f, babo: v })} unit="°" autoFocus /></Field>
        <Field label={tr("Ukupna kiselost")} htmlFor="au"><NumInput id="au" value={f.uk} onChange={(v) => setF({ ...f, uk: v })} unit="g/L" /></Field>
        <Field label={tr("pH")} htmlFor="aph"><NumInput id="aph" value={f.ph} onChange={(v) => setF({ ...f, ph: v })} /></Field>
        <Field label={tr("YAN")} htmlFor="ay"><NumInput id="ay" value={f.yan} onChange={(v) => setF({ ...f, yan: v })} unit="mg/L" /></Field>
      </div>
      <Field label={tr("Napomena")} htmlFor="an"><Input id="an" value={f.nap} onChange={(e) => setF({ ...f, nap: e.target.value })} placeholder={tr("npr. zdravstveno stanje, okus sjemenki")} /></Field>
      {err && <Notice tone="error">{err}</Notice>}
      <Btn className="w-full" disabled={busy} onClick={spremi}>{busy ? tr("Spremam…") : tr("Spremi uzorak")}</Btn>
    </Sheet>
  );
}

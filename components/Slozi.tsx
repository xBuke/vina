"use client";
import { tr } from "@/lib/i18n";
import { useMemo, useState } from "react";
import { sb } from "@/lib/supabase";
import { useStore } from "@/lib/store";
import { BOJE, MATERIJALI, num, parseNum, posudaIme, vinoIme } from "@/lib/format";
import type { Posuda } from "@/lib/types";
import { Btn, Dot, Field, Input, Notice, NumInput, Select } from "./ui";

const KORACI = ["Prostorije", "Tankovi", "Bačve", "Vina", "Stanje"];

export default function Slozi({ onDone }: { onDone: () => void }) {
  const { data, open } = useStore();
  const [k, setK] = useState(0);
  const tanks = data.posude.filter((p) => p.aktivna && p.vrsta === "tank").length;
  const bac = data.posude.filter((p) => p.aktivna && p.vrsta === "bacva").length;
  return (
    <div className="max-w-3xl">
      <h1 className="text-[32px] font-bold leading-tight mb-1">{tr("Složi svoj podrum")}</h1>
      <p className="text-mute mb-4">{tr("Pet kratkih koraka. Sve se sprema odmah, a kasnije možeš dodavati i mijenjati u Postavkama.")}</p>
      <button onClick={() => open({ kind: "uvoz" })} data-uvoz-otvori className="w-full text-left rounded-2xl bg-panel px-4 py-3 mb-4 flex items-center gap-3 hover:bg-stone-200/60">
        <span className="flex-1"><b className="block">{tr("Imaš popis u Excelu?")}</b><span className="block text-[14.5px] text-mute">{tr("Učitaj posude, vina i stanje odjednom, umjesto da ih upisuješ korak po korak.")}</span></span>
        <span className="font-semibold text-wine whitespace-nowrap">{tr("Uvezi ›")}</span>
      </button>
      <ol className="flex gap-1 mb-6 overflow-x-auto -mx-4 px-4">
        {KORACI.map((n, i) => (
          <li key={n} className="flex-1 min-w-[96px]">
            <button onClick={() => setK(i)} className={`w-full text-left rounded-xl px-3 py-2 border ${i === k ? "border-wine bg-wine text-white" : i < k ? "border-wine/30 bg-wine/5" : "border-line"}`}>
              <div className={`text-xs whitespace-nowrap ${i === k ? "text-white/80" : "text-mute"}`}>{tr("Korak")}{" "}{i + 1}</div>
              <div className="font-semibold text-[15px] whitespace-nowrap">{n}</div>
            </button>
          </li>
        ))}
      </ol>
      {k === 0 && <Prostorije />}
      {k === 1 && <Posude vrsta="tank" />}
      {k === 2 && <Posude vrsta="bacva" />}
      {k === 3 && <Vina />}
      {k === 4 && <Stanje onDone={onDone} />}
      <div className="flex gap-2 mt-6 pt-4 border-t border-line">
        {k > 0 && <Btn kind="ghost" onClick={() => setK(k - 1)}>{tr("‹ Natrag")}</Btn>}
        <div className="flex-1" />
        {k < 4 ? <Btn onClick={() => setK(k + 1)}>{k === 2 && !bac ? tr("Nemam bačava, dalje ›") : tr("Dalje ›")}</Btn> : null}
      </div>
      {k > 0 && k < 4 && <p className="text-sm text-mute">{tr("Do sada:")}{" "}{tanks} tankova, {bac} bačava, {data.vina.filter((v) => v.aktivno).length}{" "}{tr("vina.")}</p>}
    </div>
  );
}

function Prostorije() {
  const { data, reload, setToast } = useStore();
  const [n, setN] = useState("");
  const list = data.prostorije.filter((r) => r.aktivna);
  const add = async (naziv: string) => {
    if (!naziv.trim()) return;
    const { error } = await sb.from("podrum_prostorije").insert({ vinarija_id: data.vinarija.id, naziv: naziv.trim(), redoslijed: Math.max(0, ...data.prostorije.map((r) => r.redoslijed)) + 1 });
    if (error) return setToast({ text: tr("Ne mogu spremiti prostoriju."), error: true });
    setN(""); await reload();
  };
  const rename = async (id: string, naziv: string) => { if (naziv.trim()) { await sb.from("podrum_prostorije").update({ naziv: naziv.trim() }).eq("id", id); await reload(); } };
  return (
    <section>
      <h2 className="text-2xl font-bold mb-1">{tr("Koje prostorije imaš?")}</h2>
      <p className="text-mute mb-4">{tr("Dijelovi podruma ili skupine posuda, onako kako ih zoveš: npr. „Inox hala”, „Barrique podrum”, „Stari podrum”. Ako je sve na jednom mjestu, dovoljna je jedna.")}</p>
      <ul className="space-y-2 mb-4">
        {list.map((r) => <li key={r.id}><Input defaultValue={r.naziv} onBlur={(e) => e.target.value !== r.naziv && rename(r.id, e.target.value)} aria-label={tr("Naziv prostorije")} /></li>)}
      </ul>
      <div className="grid grid-cols-[1fr_auto] gap-2 mb-3"><Input value={n} onChange={(e) => setN(e.target.value)} placeholder={tr("Nova prostorija")} aria-label={tr("Nova prostorija")} onKeyDown={(e) => e.key === "Enter" && add(n)} /><Btn onClick={() => add(n)}>{tr("Dodaj")}</Btn></div>
      <div className="flex flex-wrap gap-2">
        {["Inox hala", "Barrique podrum", "Stari podrum", "Betonski tankovi"].filter((x) => !list.some((r) => r.naziv === x)).map((x) => (
          <button key={x} onClick={() => add(x)} className="rounded-full bg-stone-100 px-3 h-10 font-semibold">+ {x}</button>
        ))}
      </div>
    </section>
  );
}

function Posude({ vrsta }: { vrsta: "tank" | "bacva" }) {
  const { data, reload, setToast } = useStore();
  const isB = vrsta === "bacva";
  const rooms = data.prostorije.filter((r) => r.aktivna);
  const [f, setF] = useState({ prefix: isB ? "" : "", od: "1", do: isB ? "" : "", litraza: isB ? "225" : "", materijal: isB ? "barrique" : "inox", room: rooms[isB ? rooms.length - 1 : 0]?.id || "", proizvodjac: "" });
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const od = parseInt(f.od, 10), dO = parseInt(f.do, 10);
  const oznake = useMemo(() => {
    const px = f.prefix.trim();
    if (!Number.isNaN(od) && !Number.isNaN(dO) && dO >= od && dO - od < 300) return Array.from({ length: dO - od + 1 }, (_, i) => `${px}${od + i}`);
    if (px) return [/\d/.test(px) ? px : px + (f.od || "")];
    if (!Number.isNaN(od)) return [String(od)];
    return [];
  }, [f, od, dO, isB]);
  const postoje = data.posude.filter((p) => p.aktivna && p.vrsta === vrsta);
  const lz = parseNum(f.litraza);

  const add = async () => {
    setErr(null);
    if (!oznake.length) return setErr(isB ? tr("Upiši od kojeg do kojeg broja.") : tr("Upiši oznaku, npr. slovo A i brojeve od 1 do 7."));
    if (!lz) return setErr("Upiši litražu.");
    if (!f.room) return setErr("Prvo dodaj barem jednu prostoriju (korak 1).");
    const clash = oznake.filter((o) => postoje.some((p) => p.oznaka === o));
    if (clash.length) return setErr(`Već postoji: ${clash.slice(0, 8).join(", ")}${clash.length > 8 ? "…" : ""}`);
    setBusy(true);
    const maxRed = Math.max(0, ...data.posude.filter((p) => p.prostorija_id === f.room).map((p) => p.redoslijed));
    const { error } = await sb.from("podrum_posude").insert(oznake.map((o, i) => ({
      vinarija_id: data.vinarija.id, prostorija_id: f.room, oznaka: o, vrsta, materijal: f.materijal, litraza: lz, redoslijed: maxRed + i + 1, proizvodjac: f.proizvodjac || null,
    })));
    setBusy(false);
    if (error) return setErr("Ne mogu spremiti.");
    await reload();
    setToast({ text: `Dodano: ${oznake.length === 1 ? (isB ? "bačva " : "") + oznake[0] : `${oznake.length} ${isB ? "bačava" : "tankova"} (${oznake[0]}–${oznake.at(-1)})`}` });
    setF({ ...f, prefix: isB ? "" : f.prefix, od: isB && !Number.isNaN(dO) ? String(dO + 1) : "1", do: "" });
  };
  const makni = async (p: Posuda) => { await sb.from("podrum_posude").update({ aktivna: false }).eq("id", p.id); await reload(); };

  return (
    <section>
      <h2 className="text-2xl font-bold mb-1">{isB ? tr("Koje bačve imaš?") : tr("Koje tankove imaš?")}</h2>
      <p className="text-mute mb-4">{isB
        ? tr("Bačve se dodaju u skupinama. Npr. od broja 1 do 40, 225 L. Za bačve druge veličine dodaj još jednu skupinu. Proizvođača, paljenje i hrast možeš upisati kasnije na kartici bačve.")
        : tr("Tankove iste veličine dodaješ odjednom. Npr. slovo A, od 1 do 7, 10.200 L, inox, pa dobiješ A1 do A7. Za drugu veličinu ili prostoriju ponovi.")}</p>
      <div className="rounded-2xl border border-line p-4 mb-4">
        <div className={`grid gap-3 ${isB ? "grid-cols-2" : "grid-cols-3"}`}>
          {!isB && <Field label={tr("Slovo")} htmlFor="px"><Input id="px" value={f.prefix} onChange={(e) => setF({ ...f, prefix: e.target.value.toUpperCase() })} placeholder={tr("npr. A")} /></Field>}
          <Field label={isB ? tr("Od broja") : "Od"} htmlFor="od"><Input id="od" inputMode="numeric" value={f.od} onChange={(e) => setF({ ...f, od: e.target.value.replace(/\D/g, "") })} /></Field>
          <Field label={isB ? tr("Do broja") : "Do"} htmlFor="do"><Input id="do" inputMode="numeric" value={f.do} onChange={(e) => setF({ ...f, do: e.target.value.replace(/\D/g, "") })} placeholder={isB ? "npr. 40" : "npr. 7"} /></Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label={tr("Litraža svake")} htmlFor="lz"><NumInput id="lz" value={f.litraza} onChange={(x) => setF({ ...f, litraza: x })} unit="L" /></Field>
          <Field label={tr("Materijal")} htmlFor="mt"><Select id="mt" value={f.materijal} onChange={(e) => setF({ ...f, materijal: e.target.value })}>{MATERIJALI.map((m) => <option key={m}>{m}</option>)}</Select></Field>
        </div>
        <Field label={tr("Prostorija")} htmlFor="rm"><Select id="rm" value={f.room} onChange={(e) => setF({ ...f, room: e.target.value })}>{rooms.map((r) => <option key={r.id} value={r.id}>{r.naziv}</option>)}</Select></Field>
        {isB && <Field label={tr("Proizvođač (nije obavezno)")} htmlFor="pz"><Input id="pz" value={f.proizvodjac} onChange={(e) => setF({ ...f, proizvodjac: e.target.value })} /></Field>}
        {oznake.length > 0 && lz ? <Notice tone="ok">{tr("Dodat ćeš")}{" "}{oznake.length === 1 ? (isB ? "bačvu " : "tank ") + oznake[0] : `${oznake.length} ${isB ? "bačava" : "tankova"}: ${oznake[0]} do ${oznake.at(-1)}`}, svaki po {num(lz)} L.</Notice> : null}
        {err && <Notice tone="error">{err}</Notice>}
        <Btn className="w-full" disabled={busy} onClick={add}>{busy ? tr("Spremam…") : tr("Dodaj")}</Btn>
      </div>
      {postoje.length > 0 && (
        <>
          <div className="font-semibold mb-2">Dodano ({postoje.length})</div>
          {rooms.map((r) => {
            const l = postoje.filter((p) => p.prostorija_id === r.id).sort((a, b) => a.oznaka.localeCompare(b.oznaka, "hr", { numeric: true }));
            if (!l.length) return null;
            return (
              <div key={r.id} className="mb-3">
                <div className="text-sm text-mute mb-1">{r.naziv}</div>
                <div className="flex flex-wrap gap-1.5">
                  {l.map((p) => (
                    <span key={p.id} className="inline-flex items-center rounded-full bg-stone-100 pl-3 pr-1 h-9 text-[15px]">{p.oznaka} <span className="text-mute ml-1 text-sm">{num(p.litraza, 0)} L</span>
                      {!(p.litara || 0) && <button onClick={() => makni(p)} aria-label={`Makni ${p.oznaka}`} className="w-7 h-7 rounded-full hover:bg-stone-200 ml-1">×</button>}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </>
      )}
    </section>
  );
}

function Vina() {
  const { data, reload, setToast } = useStore();
  const [n, setN] = useState("");
  const [g, setG] = useState(String(new Date().getFullYear()));
  const vina = data.vina.filter((v) => v.aktivno);
  const add = async () => {
    if (!n.trim()) return;
    const { error } = await sb.from("podrum_vina").insert({ vinarija_id: data.vinarija.id, naziv: n.trim(), godiste: g ? Number(g) : null, boja: BOJE[data.vina.length % BOJE.length] });
    if (error) return setToast({ text: tr("Ne mogu spremiti vino."), error: true });
    setN(""); await reload();
  };
  return (
    <section>
      <h2 className="text-2xl font-bold mb-1">{tr("Koja vina sada imaš u podrumu?")}</h2>
      <p className="text-mute mb-4">{tr("Svako vino s godištem berbe, npr. „Plavac Mali 2025” i „Plavac Mali 2026” su dva vina. U sljedećem koraku upisuješ u kojoj su posudi.")}</p>
      <div className="grid grid-cols-[1fr_6.5rem_auto] gap-2 mb-4">
        <Input value={n} onChange={(e) => setN(e.target.value)} placeholder={tr("Naziv vina")} aria-label={tr("Naziv vina")} onKeyDown={(e) => e.key === "Enter" && add()} />
        <Input value={g} inputMode="numeric" onChange={(e) => setG(e.target.value.replace(/\D/g, "").slice(0, 4))} aria-label={tr("Godište")} />
        <Btn onClick={add}>{tr("Dodaj")}</Btn>
      </div>
      <div className="flex flex-wrap gap-2">
        {vina.map((v) => <span key={v.id} className="inline-flex items-center gap-2 rounded-full border border-line px-3 h-10"><Dot c={v.boja} /> {vinoIme(v)}</span>)}
        {!vina.length && <p className="text-mute">{tr("Još nema vina.")}</p>}
      </div>
    </section>
  );
}

function Stanje({ onDone }: { onDone: () => void }) {
  const { data, op } = useStore();
  const posude = data.posude.filter((p) => p.aktivna).sort((a, b) => a.redoslijed - b.redoslijed || a.oznaka.localeCompare(b.oznaka, "hr", { numeric: true }));
  const tanks = posude.filter((p) => p.vrsta === "tank");
  const bacve = posude.filter((p) => p.vrsta === "bacva");
  const vina = data.vina.filter((v) => v.aktivno);
  const [rows, setRows] = useState<Record<string, { vino: string; l: string }>>(() => Object.fromEntries(posude.map((p) => [p.id, { vino: p.vino_id || "", l: p.litara ? String(p.litara) : "" }])));
  const [grp, setGrp] = useState({ od: "", do: "", vino: "" });
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (id: string, x: Partial<{ vino: string; l: string }>) => setRows((r) => ({ ...r, [id]: { ...r[id], ...x } }));

  const fillGroup = () => {
    const a = parseInt(grp.od, 10), b = parseInt(grp.do || grp.od, 10);
    if (Number.isNaN(a) || !grp.vino) return setErr("Za skupinu bačava upiši brojeve i odaberi vino.");
    setErr(null);
    setRows((r) => {
      const n = { ...r };
      bacve.forEach((p) => { const x = parseInt(p.oznaka, 10); if (!Number.isNaN(x) && x >= a && x <= b) n[p.id] = { vino: grp.vino, l: String(p.litraza || "") }; });
      return n;
    });
  };

  const changed = posude.filter((p) => {
    const r = rows[p.id]; const l = parseNum(r?.l || "") || 0;
    return l !== (p.litara || 0) || (l > 0 && (r.vino || null) !== p.vino_id);
  });

  const save = async () => {
    setErr(null);
    for (const p of changed) {
      const r = rows[p.id]; const l = parseNum(r.l) || 0;
      if (l > 0 && !r.vino) return setErr(`${posudaIme(p)}: odaberi vino.`);
      if (p.litraza && l > p.litraza) return setErr(`${posudaIme(p)}: stane najviše ${num(p.litraza)} L.`);
    }
    if (!changed.length) return onDone();
    setBusy(true);
    const total = changed.reduce((s, p) => s + (parseNum(rows[p.id].l) || 0), 0);
    const id = await op({ vrsta: "pocetno_stanje", opis: `Početno stanje: ${changed.length} posuda, ukupno ${num(total)} L`, stavke: changed.map((p) => { const l = parseNum(rows[p.id].l) || 0; return { posuda: p.id, vino: l > 0 ? rows[p.id].vino : null, litara: l }; }) });
    setBusy(false);
    if (id) onDone();
  };

  const row = (p: Posuda) => (
    <div key={p.id} className="grid grid-cols-[3.5rem_1fr_7.5rem] gap-2 items-center py-1.5 border-t border-line">
      <div><div className="font-cond font-bold text-[18px] leading-none">{p.oznaka}</div><div className="text-[12px] text-mute">{num(p.litraza, 0)} L</div></div>
      <Select value={rows[p.id]?.vino || ""} onChange={(e) => set(p.id, { vino: e.target.value })} aria-label={`Vino u ${p.oznaka}`} className="!min-h-11 !text-[15px]">
        <option value="">{tr("prazno")}</option>
        {vina.map((v) => <option key={v.id} value={v.id}>{vinoIme(v)}</option>)}
      </Select>
      <div className="flex gap-1">
        <input inputMode="decimal" value={rows[p.id]?.l || ""} onChange={(e) => set(p.id, { l: e.target.value })} placeholder="L" aria-label={`Litara u ${p.oznaka}`} className="w-full rounded-xl border border-stone-300 px-2 min-h-11 text-[15px] tabular text-right" />
        {p.litraza && <button type="button" onClick={() => set(p.id, { l: String(p.litraza) })} className="shrink-0 rounded-lg bg-stone-100 px-2 text-sm font-semibold" title={tr("Puno")}>{tr("Pun")}</button>}
      </div>
    </div>
  );

  return (
    <section>
      <h2 className="text-2xl font-bold mb-1">{tr("Što je danas u kojoj posudi?")}</h2>
      <p className="text-mute mb-4">{tr("Za svaku posudu odaberi vino i upiši litre. „Pun” upiše litražu posude. Prazne ostavi kako jesu. Ako vina nema na popisu, vrati se korak natrag.")}</p>
      {!vina.length && <Notice tone="warn">{tr("Prvo dodaj vina u koraku 4.")}</Notice>}
      {bacve.length > 0 && vina.length > 0 && (
        <div className="rounded-2xl bg-panel p-4 mb-4">
          <div className="font-semibold mb-2">{tr("Brzo: skupina bačava punih istim vinom")}</div>
          <div className="grid grid-cols-[5rem_5rem_1fr] gap-2 mb-2">
            <Input inputMode="numeric" value={grp.od} onChange={(e) => setGrp({ ...grp, od: e.target.value.replace(/\D/g, "") })} placeholder={tr("od")} aria-label={tr("Od bačve")} />
            <Input inputMode="numeric" value={grp.do} onChange={(e) => setGrp({ ...grp, do: e.target.value.replace(/\D/g, "") })} placeholder={tr("do")} aria-label={tr("Do bačve")} />
            <Select value={grp.vino} onChange={(e) => setGrp({ ...grp, vino: e.target.value })} aria-label={tr("Vino")}><option value="">{tr("vino…")}</option>{vina.map((v) => <option key={v.id} value={v.id}>{vinoIme(v)}</option>)}</Select>
          </div>
          <Btn kind="ghost" className="w-full" onClick={fillGroup}>{tr("Označi te bačve kao pune")}</Btn>
        </div>
      )}
      {tanks.length > 0 && <><h3 className="font-bold text-lg mt-2">{tr("Tankovi")}</h3>{tanks.map(row)}</>}
      {bacve.length > 0 && <><h3 className="font-bold text-lg mt-4">{tr("Bačve")}</h3>{bacve.map(row)}</>}
      {!posude.length && <Notice tone="warn">{tr("Još nema posuda. Dodaj ih u koracima 2 i 3.")}</Notice>}
      {err && <div className="mt-4"><Notice tone="error">{err}</Notice></div>}
      <Btn className="w-full mt-4" disabled={busy} onClick={save}>{busy ? tr("Spremam…") : changed.length ? `Spremi stanje (${changed.length} posuda) i otvori podrum` : tr("Gotovo, otvori podrum")}</Btn>
    </section>
  );
}

"use client";
import { tr } from "@/lib/i18n";
import { useAmbalaza } from "./Skladiste";
import { useMemo, useState } from "react";
import { sb } from "@/lib/supabase";
import { useStore } from "@/lib/store";
import { eur, valuta, fd, MATERIJALI, num, parseNum, posudaIme, STATUS, today, vinoIme, mn, prije, kadaTekst, OP_TIP, OP_BOJA, ANALIZA_POLJA, fmtL } from "@/lib/format";
import type { Analiza, Operacija, Posuda } from "@/lib/types";
import { Btn, Dot, Field, Harmonika, Input, Notice, NumInput, Select, Seg, Sheet, Summary, Textarea, useOtvoreno } from "./ui";
import { emptyVino, FormatPicker, KupacPicker, OdredistePicker, resolveKupac, resolveVino, VinoPicker } from "./pickers";
import { PosudaCrtez, BarrelSvg, oblikPosude, razinaPosude } from "./Vessel";
import { T, odabraniJezik } from "@/lib/jezici";
import UndoBtn from "./UndoBtn";

const L = (n: number | null | undefined) => `${num(n)} L`;

function DateField({ v, set }: { v: string; set: (s: string) => void }) {
  return (
    <Field label={tr("Datum")} help={tr("Ostavi današnji, ili promijeni ako upisuješ nešto od ranije.")} htmlFor="dt">
      <Input id="dt" type="date" value={v} max={today()} onChange={(e) => set(e.target.value)} />
    </Field>
  );
}

function destOptions(posude: Posuda[], prostorije: { id: string; naziv: string }[], exclude: string, vinoNaziv: (id: string | null) => string, filter?: (p: Posuda) => boolean) {
  return prostorije.map((r) => {
    const list = posude.filter((p) => p.aktivna && p.prostorija_id === r.id && p.id !== exclude && p.status !== "otpis" && (!filter || filter(p)));
    if (!list.length) return null;
    return (
      <optgroup key={r.id} label={r.naziv}>
        {list.map((p) => <option key={p.id} value={p.id}>{posudaIme(p)} · {(p.litara || 0) > 0 ? `${vinoNaziv(p.vino_id)} ${num(p.litara)} L` : "prazno"}{p.litraza ? ` / ${num(p.litraza)} L` : ""}</option>)}
      </optgroup>
    );
  });
}

export function PosudaSheet({ id, action: initial }: { id: string; action?: string }) {
  const { data, vino, posuda, close, open } = useStore();
  const [action, setAction] = useState<string | undefined>(initial);
  const [povOtv, setPovOtv] = useOtvoreno("podrum-kartica-povijest", true);
  const [bacOtv, setBacOtv] = useOtvoreno("podrum-kartica-bacva", false);
  const p = posuda(id);
  if (!p) return null;
  const v = vino(p.vino_id);
  const isB = p.vrsta === "bacva";
  const has = (p.litara || 0) > 0 && !!v;
  const pct = p.litraza && p.litara ? Math.round((p.litara / p.litraza) * 100) : 0;
  const room = data.prostorije.find((r) => r.id === p.prostorija_id);

  const opIds = new Set(data.stavke.filter((s) => s.posuda_id === p.id).map((s) => s.operacija_id));
  const prefix = posudaIme(p) + ":";
  const poDatumu = (a: Operacija, b: Operacija) => b.datum.localeCompare(a.datum) || b.kada.localeCompare(a.kada);
  const ops = data.operacije.filter((o) => opIds.has(o.id) || o.opis.startsWith(prefix)).sort(poDatumu);
  const vinoOps = v ? data.operacije.filter((o) => o.vino_id === v.id && !ops.includes(o)).sort(poDatumu) : [];

  const acts: [string, string, string][] = [];
  if (has) acts.push(["pretoci", "Pretoči", "u drugu posudu"]);
  if (has && !isB) acts.push(["boce", "Napuni boce", "iz ove posude"]);
  if (has && !isB) acts.push(["bacve", "Napuni bačve", "više odjednom"]);
  if (has) acts.push(["sredstvo", "Dodaj sredstvo", "kvasac, SO₂, bentonit…"]);
  if (has) acts.push(["analiza", "Upiši analizu", "Babo, pH, kiseline…"]);
  if (has) acts.push(["rinfuza", "Prodaj rinfuzu", "litre kupcu"]);
  acts.push(["stanje", has ? tr("Ispravi stanje") : tr("Upiši stanje"), has ? "ako se ne slaže" : "koje je vino i koliko"]);
  acts.push(["biljeska", "Bilješka", "slobodan tekst"]);
  if (!isB) acts.push(["mjerenje", "Temperatura", "upiši ili postavi granice"]);
  acts.push(["zadatak", "Zadatak", "za podrumara, s rokom"]);

  const title = action ? <button onClick={() => setAction(undefined)} className="text-left">‹ {posudaIme(p)}</button> : posudaIme(p);
  const slobodno = p.litraza ? Math.max(0, p.litraza - (p.litara || 0)) : null;

  return (
    <Sheet open onClose={close} title={title}>
      {!action && (
        <>
          <div className="flex gap-4 items-end mb-3">
            <div className="shrink-0"><PosudaCrtez p={p} boja={v?.boja || "#9a9a9a"} s={isB ? 1.8 : 1.25} detalj={2} /></div>
            <div className="flex-1 min-w-0">
              <div className="text-mute text-sm">{T[odabraniJezik() || "hr"].plan.oblik[oblikPosude(p)]}{oblikPosude(p) === "neutral" && p.materijal ? ` (${p.materijal})` : ""}{room ? ` · ${room.naziv}` : ""}</div>
              <div className="font-cond font-bold text-[44px] leading-none tabular">{p.litara == null ? "?" : num(p.litara)} L</div>
              <div className="h-2.5 rounded-full bg-stone-200 overflow-hidden my-2"><div className="h-full" style={{ width: Math.min(100, pct) + "%", background: v?.boja || "#999" }} /></div>
              <div className="text-mute text-sm">{razinaPosude(p).stanje === "nepoznato" ? tr("Količina nije upisana. ") : ""}{p.litraza ? `${pct} % od ${L(p.litraza)}${slobodno ? ` · stane još ${L(slobodno)}` : " · puna"}` : tr("Litraža nije upisana")}</div>
            </div>
          </div>
          {v && (p.litara || 0) !== 0 ? (
            <button onClick={() => open({ kind: "vino", id: v.id })} className="w-full flex items-center gap-2 rounded-xl border border-line px-4 h-12 mb-3 font-semibold text-left hover:bg-stone-50">
              <Dot c={v.boja} /> <span className="truncate">{vinoIme(v)}</span> <span className="ml-auto text-mute font-normal text-sm whitespace-nowrap">{tr("sve o vinu ›")}</span>
            </button>
          ) : <p className="text-mute mb-3">{p.litara == null ? tr("Količina nije upisana. Upiši stanje da se zna je li posuda prazna.") : tr("Posuda je prazna.")}</p>}
          {p.napomena && <Notice><span className="text-mute">{tr("Napomena:")}</span> {p.napomena}</Notice>}
          {p.status === "brett" && <Notice tone="warn"><b>{tr("Sumnja na Brett.")}</b> {has ? tr("U bačvi je vino: provjeri ga i ne toči dalje dok nema nalaza.") : tr("Ne toči vino u ovu bačvu dok se ne sanira.")}</Notice>}
          {p.status === "reparirana" && <Notice><b>{tr("Reparirana bačva.")}</b>{" "}{tr("Vraćena u upotrebu nakon popravka.")}</Notice>}
          {p.status === "otpis" && <Notice tone="warn">{tr("Ova bačva je označena za otpis.")}</Notice>}

          {has && v && <Pregled vinoId={v.id} posudaOps={ops} onAnaliza={() => setAction("analiza")} />}

          <p className="font-bold text-lg mb-2">{tr("Što želiš napraviti?")}</p>
          <div className="grid grid-cols-2 gap-2 mb-4">
            {acts.map(([k, l, d]) => (
              <button key={k} onClick={() => (k === "mjerenje" ? open({ kind: "mjerenje", posuda: p.id }) : k === "zadatak" ? open({ kind: "zadatak", posuda: p.id }) : setAction(k))} className={`text-left rounded-2xl border px-3.5 py-2.5 min-h-14 ${k === acts[0][0] ? "bg-wine text-white border-wine" : "bg-white border-line hover:bg-stone-50"}`}>
                <div className="font-bold text-[16px] leading-tight">{tr(l)}</div>
                <div className={`text-[13px] leading-snug ${k === acts[0][0] ? "text-white/80" : "text-mute"}`}>{tr(d)}</div>
              </button>
            ))}
          </div>

          <TempOdjeljak posudaId={p.id} />
          <div className="rounded-2xl border border-line mb-3">
            <Harmonika open={povOtv} onToggle={() => setPovOtv(!povOtv)}
              naslov={ops.length ? tr("Povijest posude") : v && has ? tr("Povijest vina") : tr("Povijest posude")}
              meta={ops.length ? mn(ops.length, ["unos", "unosa", "unosa"]) : vinoOps.length ? mn(vinoOps.length, ["unos", "unosa", "unosa"]) : "prazno"}>
              <div className="px-4 pb-2">
                {!ops.length && vinoOps.length > 0 && <p className="text-sm text-mute mb-1">{tr("U ovoj posudi još ništa nije upisano, pa je ovdje što se radilo s vinom")}{" "}{v ? vinoIme(v) : ""}.</p>}
                <Povijest list={ops.length ? ops : vinoOps} />
              </div>
            </Harmonika>
          </div>

          {isB && (
            <div className="rounded-2xl border border-line mb-3">
              <Harmonika open={bacOtv} onToggle={() => setBacOtv(!bacOtv)} naslov={tr("Stanje i podaci bačve")}
                meta={tr(STATUS[p.status])} desno={p.status !== "ok" ? <span className="text-red-700 text-sm font-semibold">!</span> : undefined}>
                <div className="px-4 pb-4"><BarrelInfo p={p} /></div>
              </Harmonika>
            </div>
          )}

          <div className="grid grid-cols-[1fr_auto] gap-2 mb-2">
            <Btn kind="ghost" onClick={() => setAction("uredi")}>Uredi posudu (oznaka, litraža, mjesto…)</Btn>
            <Btn kind="ghost" onClick={() => setAction("qr")} aria-label={tr("QR naljepnica")}><Icon n="qr" size={20} />{tr("QR")}</Btn>
          </div>
        </>
      )}
      {action === "pretoci" && <Pretoci p={p} done={() => setAction(undefined)} />}
      {action === "boce" && <Boce p={p} done={() => setAction(undefined)} />}
      {action === "bacve" && <NapuniBacve p={p} done={() => setAction(undefined)} />}
      {action === "sredstvo" && <Sredstvo p={p} done={() => setAction(undefined)} />}
      {action === "analiza" && <AnalizaForm p={p} done={() => setAction(undefined)} />}
      {action === "rinfuza" && <Rinfuza p={p} done={() => setAction(undefined)} />}
      {action === "stanje" && <Stanje p={p} done={() => setAction(undefined)} />}
      {action === "biljeska" && <Biljeska p={p} done={() => setAction(undefined)} />}
      {action === "uredi" && <UrediPosudu p={p} done={() => setAction(undefined)} />}
      {action === "qr" && <QrPosude p={p} />}
    </Sheet>
  );
}

export { analizaVrijednosti, zadnjaAnaliza } from "@/lib/analize";
import { analizaVrijednosti, zadnjaAnaliza, ANALIZA_DODATNO } from "@/lib/analize";
import { TempOdjeljak } from "./Mjerenja";
import { QrSlika } from "./Etikete";
import Icon from "./Icon";

/** Kratki pregled stanja: zadnja analiza, zadnja radnja, zadnje sredstvo. */
function Pregled({ vinoId, posudaOps, onAnaliza }: { vinoId: string; posudaOps: Operacija[]; onAnaliza: () => void }) {
  const { data } = useStore();
  const an = zadnjaAnaliza(data.analize, data.operacije, vinoId);
  const vals = an ? analizaVrijednosti(an) : [];
  const aktivne = posudaOps.filter((o) => !o.ponistena_s && o.vrsta !== "ponistenje");
  const radnja = aktivne[0];
  const sred = aktivne.find((o) => o.vrsta === "sredstvo");
  const sredNazivi = sred ? data.dodaci.filter((d) => d.operacija_id === sred.id).map((d) => d.sredstvo).join(", ") : "";
  const Red = ({ l, children }: { l: string; children: React.ReactNode }) => (
    <div className="grid grid-cols-[104px_1fr] gap-x-3 py-2 border-b border-line last:border-b-0">
      <dt className="text-mute text-[14px] pt-0.5">{l}</dt><dd className="text-[15px] min-w-0">{children}</dd>
    </div>
  );
  return (
    <dl className="rounded-2xl bg-panel px-4 py-1 mb-4">
      <Red l="Zadnja analiza">
        {an ? (
          <>
            <div className="font-semibold">{fd(an.datum)} <span className="font-normal text-mute">· {prije(an.datum)}{an.izvor === "laboratorij" || an.laboratorij ? ` · ${an.laboratorij || "laboratorij"}` : ""}</span></div>
            {vals.length > 0 && <div className="flex flex-wrap gap-1 mt-1">{vals.map((x) => <span key={x} className="rounded-md bg-white border border-line px-1.5 py-0.5 text-[13px] tabular">{x}</span>)}</div>}
          </>
        ) : <button onClick={onAnaliza} className="text-left text-wine font-semibold underline underline-offset-2">{tr("Još nema analize, upiši prvu")}</button>}
      </Red>
      <Red l="Zadnja radnja">
        {radnja ? (
          <>
            <div><span className="font-semibold">{tr(OP_TIP[radnja.vrsta] || radnja.vrsta)}</span> <span className="text-mute">· {fd(radnja.datum)} · {prije(radnja.datum)}</span></div>
            <div className="text-[13px] text-mute">{radnja.ime || "?"}</div>
          </>
        ) : <span className="text-mute">{tr("ništa upisano u ovoj posudi")}</span>}
      </Red>
      {sred && (
        <Red l="Zadnje sredstvo">
          <div><span className="font-semibold">{sredNazivi || "sredstvo"}</span> <span className="text-mute">· {fd(sred.datum)} · {prije(sred.datum)}</span></div>
        </Red>
      )}
    </dl>
  );
}

/** Popis unosa s oznakom vrste, datumom, tko i Poništi. */
export function Povijest({ list, max = 5 }: { list: Operacija[]; max?: number }) {
  const [sve, setSve] = useState(false);
  if (!list.length) return <p className="text-mute py-2">{tr("Još ništa nije upisano.")}</p>;
  const shown = sve ? list : list.slice(0, max);
  return (
    <>
      <ul className="divide-y divide-line">
        {shown.map((o) => (
          <li key={o.id} className={`py-2.5 ${o.ponistena_s ? "opacity-50" : ""}`}>
            <div className="flex items-center gap-2 mb-0.5">
              <span className={`rounded-md px-1.5 py-0.5 text-[12px] font-semibold ${OP_BOJA[o.vrsta] || "bg-stone-100 text-stone-800"}`}>{tr(OP_TIP[o.vrsta] || o.vrsta)}</span>
              <span className="text-[13px] text-mute">{fd(o.datum)}</span>
              {o.ceka && <span className="rounded-md px-1.5 py-0.5 text-[12px] font-semibold bg-stone-800 text-white">{tr("čeka slanje")}</span>}
            </div>
            <div className={`text-[15px] leading-snug ${o.ponistena_s ? "line-through" : ""}`}>{o.opis}</div>
            <div className="text-[13px] text-mute flex items-center gap-2 flex-wrap">
              {o.ime || "?"} · upisano {kadaTekst(o.kada)}{o.ponistena_s && " · poništeno"}
              {!o.ponistena_s && o.user_id && o.vrsta !== "ponistenje" && <UndoBtn opId={o.id} className="ml-auto" />}
            </div>
          </li>
        ))}
      </ul>
      {list.length > max && (
        <button onClick={() => setSve(!sve)} className="w-full min-h-11 font-semibold text-wine">{sve ? tr("Prikaži manje") : `Prikaži sve (${list.length})`}</button>
      )}
    </>
  );
}

function BarrelInfo({ p }: { p: Posuda }) {
  const { reload, setToast } = useStore();
  const set = async (status: string) => {
    const { error } = await sb.from("podrum_posude").update({ status }).eq("id", p.id);
    if (error) setToast({ text: tr("Ne mogu spremiti status."), error: true });
    else { await reload(); setToast({ text: `Bačva ${p.oznaka}: ${tr(STATUS[status])}` }); }
  };
  return (
    <div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[15px] mb-3">
        {([["Proizvođač", p.proizvodjac], ["Model", p.model], ["Paljenje", p.paljenje], ["Hrast", p.hrast], ["Godina bačve", p.godina]] as [string, any][]).flatMap(([a, b]) => [
          <dt key={a + "t"} className="text-mute">{a}</dt>, <dd key={a + "d"}>{b || "–"}</dd>,
        ])}
      </dl>
      <div className="font-semibold mb-2">{tr("Stanje bačve")}</div>
      <div className="grid grid-cols-2 gap-2">
        {Object.entries(STATUS).map(([k, l]) => (
          <button key={k} onClick={() => set(k)} aria-pressed={p.status === k} className={`rounded-xl border min-h-11 font-semibold ${p.status === k ? "border-wine bg-wine/10 text-wine" : "border-line bg-white"}`}>{l}</button>
        ))}
      </div>
    </div>
  );
}

function useSubmit() {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const run = async (f: () => Promise<string | null | void>) => {
    setErr(null); setBusy(true);
    try { const e = await f(); if (e) setErr(e); } finally { setBusy(false); }
  };
  return { busy, err, setErr, run };
}

function Pretoci({ p, done }: { p: Posuda; done: () => void }) {
  const { data, vino, posuda, op } = useStore();
  const v = vino(p.vino_id)!;
  const [to, setTo] = useState("");
  const [l, setL] = useState(String(p.litara || ""));
  const [g, setG] = useState("");
  const [dat, setDat] = useState(today());
  const [kup, setKup] = useState(emptyVino("__novo"));
  const s = useSubmit();
  const d = posuda(to);
  const lit = parseNum(l) || 0, gub = parseNum(g) || 0;
  const mix = d && (d.litara || 0) > 0 && d.vino_id !== p.vino_id;
  const ostaje = (p.litara || 0) - lit - gub;
  const novo = (d?.litara || 0) + lit;
  const vn = (id: string | null) => vinoIme(vino(id));

  const save = () => s.run(async () => {
    if (!d) return "Odaberi u koju posudu ide vino.";
    if (lit <= 0) return "Upiši koliko litara pretačeš.";
    if (ostaje < 0) return `U ${posudaIme(p)} je samo ${L(p.litara)}.`;
    if (d.litraza && novo > d.litraza) return `U ${posudaIme(d)} stane još ${L(d.litraza - (d.litara || 0))}.`;
    let target = p.vino_id;
    if (mix) {
      const r = await resolveVino(kup, data.vinarija.id, data.vina.length);
      if (r.err) return r.err;
      target = r.id;
    }
    const opis = mix
      ? `${posudaIme(p)} → ${posudaIme(d)}: kupaža ${L(lit)} ${vinoIme(v)} + ${L(d.litara)} ${vn(d.vino_id)}${gub ? `, gubitak ${L(gub)}` : ""}`
      : `${posudaIme(p)} → ${posudaIme(d)}: ${L(lit)} ${vinoIme(v)}${gub ? `, gubitak ${L(gub)}` : ""}`;
    const id = await op({
      vrsta: mix ? "kupaza" : "pretakanje", opis, datum: dat, vino: target,
      stavke: [{ posuda: p.id, vino: ostaje > 0 ? p.vino_id : null, litara: Math.max(0, ostaje) }, { posuda: d.id, vino: target, litara: novo }],
    });
    if (id) done();
  });

  return (
    <div>
      <h3 className="text-xl font-bold mb-1">{tr("Pretoči iz")}{" "}{posudaIme(p)}</h3>
      <p className="text-mute mb-4">U {posudaIme(p)} je {L(p.litara)} {vinoIme(v)}.</p>
      <OdredistePicker value={to} onChange={setTo} exclude={p.id} />
      <Field label={tr("Koliko litara?")} htmlFor="l">
        <NumInput id="l" value={l} onChange={setL} unit="L" />
        <div className="flex gap-2 mt-2">
          <button type="button" onClick={() => setL(String(p.litara || 0))} className="rounded-lg bg-stone-100 px-3 h-9 font-semibold">{tr("Sve")}</button>
          <button type="button" onClick={() => setL(String(Math.round((p.litara || 0) / 2)))} className="rounded-lg bg-stone-100 px-3 h-9 font-semibold">{tr("Pola")}</button>
          {d?.litraza && <button type="button" onClick={() => setL(String(Math.min(p.litara || 0, d.litraza! - (d.litara || 0))))} className="rounded-lg bg-stone-100 px-3 h-9 font-semibold">{tr("Koliko stane")}</button>}
        </div>
      </Field>
      <Field label={tr("Gubitak (talog, nije obavezno)")} htmlFor="g"><NumInput id="g" value={g} onChange={setG} unit="L" placeholder="0" /></Field>
      {mix && (
        <>
          <Notice tone="warn">U {posudaIme(d!)} je već {L(d!.litara)} {vn(d!.vino_id)}{tr(". Ako ih miješaš, to je kupaža i dobiva novo ime.")}</Notice>
          <VinoPicker value={kup} onChange={setKup} label={tr("Kako se zove kupaža?")} />
        </>
      )}
      <DateField v={dat} set={setDat} />
      {d && lit > 0 && (
        <Summary>
          Iz <b>{posudaIme(p)}</b> ide <b>{L(lit)}</b> u <b>{posudaIme(d)}</b>. U {posudaIme(p)} ostaje <b>{L(Math.max(0, ostaje))}</b>, u {posudaIme(d)} će biti <b>{L(novo)}</b>.
        </Summary>
      )}
      {s.err && <Notice tone="error">{s.err}</Notice>}
      <Btn className="w-full" disabled={s.busy} onClick={save}>{s.busy ? tr("Spremam…") : lit > 0 ? `Pretoči ${L(lit)}` : tr("Pretoči")}</Btn>
    </div>
  );
}

function Boce({ p, done }: { p: Posuda; done: () => void }) {
  const { data, vino, op } = useStore();
  const v = vino(p.vino_id)!;
  const [fmt, setFmt] = useState(0.75);
  const [n, setN] = useState("");
  const [g, setG] = useState("");
  const [dat, setDat] = useState(today());
  const [faza, setFaza] = useState<"prodaja" | "odlezavanje">("prodaja");
  const [iz, setIz] = useState("");
  const [mj, setMj] = useState("");
  const s = useSubmit();
  const bo = Math.round(parseNum(n) || 0), gub = parseNum(g) || 0, f = Number(fmt);
  const amb = useAmbalaza(f, bo);
  const lit = Math.round(bo * f * 1000) / 1000;
  const ostaje = (p.litara || 0) - lit - gub;
  const plus = (m: number) => { const d = new Date(dat || today()); d.setMonth(d.getMonth() + m); setIz(d.toISOString().slice(0, 10)); };
  const save = () => s.run(async () => {
    if (bo <= 0) return "Upiši koliko boca je napunjeno.";
    if (ostaje < 0) return `Za ${num(bo)} boca treba ${L(lit + gub)}, a u ${posudaIme(p)} je ${L(p.litara)}.`;
    const { data: ser, error } = await sb.from("podrum_serije").insert({ vinarija_id: data.vinarija.id, vino_id: v.id, format: f, datum_punjenja: dat, izlazak: faza === "odlezavanje" ? iz || null : null, mjesto: mj.trim() || null }).select("id").single();
    if (error) return "Ne mogu spremiti seriju boca. Pokušaj ponovo.";
    amb.zapamti();
    const id = await op({
      vrsta: "punjenje", opis: `${posudaIme(p)}: punjenje ${num(bo)} boca ${fmtL(f)} ${vinoIme(v)} (${L(lit)}${gub ? `, gubitak ${L(gub)}` : ""})${faza === "odlezavanje" ? ", odležava" : ""}`,
      datum: dat, vino: v.id, stavke: [{ posuda: p.id, vino: ostaje > 0 ? v.id : null, litara: Math.max(0, ostaje) }], boce: [{ vino: v.id, kolicina: bo, format: f, faza, serija: ser.id }],
      materijal: amb.stavke,
    });
    if (id) done();
  });
  return (
    <div>
      <h3 className="text-xl font-bold mb-1">{tr("Napuni boce iz")}{" "}{posudaIme(p)}</h3>
      <p className="text-mute mb-4">{vinoIme(v)}, u posudi {L(p.litara)}.</p>
      <FormatPicker value={fmt} onChange={setFmt} />
      <Field label={tr("Koliko boca?")} htmlFor="n"><NumInput id="n" value={n} onChange={setN} unit="boca" /></Field>
      <Field label={tr("Gubitak pri punjenju (nije obavezno)")} htmlFor="g"><NumInput id="g" value={g} onChange={setG} unit="L" placeholder="0" /></Field>
      <DateField v={dat} set={setDat} />
      <Field label={tr("Što s bocama?")}><Seg value={faza} onChange={(x) => setFaza(x as any)} options={[["prodaja", "Odmah u prodaju"], ["odlezavanje", "Odležavaju"]]} /></Field>
      {faza === "odlezavanje" && (
        <div className="rounded-2xl bg-panel p-3 mb-4">
          <Field label={tr("Planirani izlazak u prodaju (nije obavezno)")} htmlFor="biz">
            <div className="flex flex-wrap gap-1.5 mb-2">{[[6, "+6 mj."], [12, "+1 god."], [24, "+2 god."], [36, "+3 god."]].map(([m, l]) => <button key={m} type="button" onClick={() => plus(m as number)} className="rounded-lg bg-white border border-line px-3 h-9 font-semibold text-[14px]">{l}</button>)}</div>
            <Input id="biz" type="date" value={iz} onChange={(e) => setIz(e.target.value)} />
          </Field>
          <Field label={tr("Mjesto u podrumu (nije obavezno)")} htmlFor="bmj"><Input id="bmj" value={mj} onChange={(e) => setMj(e.target.value)} placeholder={tr("npr. paleta 2, red B")} /></Field>
        </div>
      )}
      {amb.ui}
      {bo > 0 && <Summary><b>{num(bo)} boca od {fmtL(f)}</b> = {L(lit)}. U {posudaIme(p)} ostaje <b>{L(Math.max(0, ostaje))}</b>. {faza === "odlezavanje" ? tr("Boce odležavaju i ne vide se u Prodaji dok ih ne pustiš.") : tr("Boce idu na zalihu za prodaju.")}{amb.fali ? ` Za ${amb.fali} ${amb.fali === 1 ? "stavku" : "stavke"} ambalaže nema dovoljno na zalihi (svejedno se može spremiti).` : ""}</Summary>}
      {s.err && <Notice tone="error">{s.err}</Notice>}
      <Btn className="w-full" disabled={s.busy} onClick={save}>{s.busy ? tr("Spremam…") : `Spremi punjenje`}</Btn>
    </div>
  );
}

function NapuniBacve({ p, done }: { p: Posuda; done: () => void }) {
  const { data, vino, op } = useStore();
  const v = vino(p.vino_id)!;
  const prazne = data.posude.filter((b) => b.aktivna && b.vrsta === "bacva" && !(b.litara || 0) && b.status !== "otpis" && b.litraza);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [dat, setDat] = useState(today());
  const s = useSubmit();
  const chosen = prazne.filter((b) => sel.has(b.id));
  const need = chosen.reduce((x, b) => x + (b.litraza || 0), 0);
  const ostaje = (p.litara || 0) - need;
  const toggle = (id: string) => { const n = new Set(sel); n.has(id) ? n.delete(id) : n.add(id); setSel(n); };
  const firstN = (k: number) => { let left = p.litara || 0; const n = new Set<string>(); for (const b of prazne) { if (n.size >= k || (b.litraza || 0) > left) break; n.add(b.id); left -= b.litraza || 0; } setSel(n); };
  const save = () => s.run(async () => {
    if (!chosen.length) return "Odaberi barem jednu bačvu.";
    if (ostaje < 0) return `Za odabrane bačve treba ${L(need)}, a u ${posudaIme(p)} je ${L(p.litara)}.`;
    const id = await op({
      vrsta: "punjenje_bacava", opis: `${posudaIme(p)} → ${chosen.length} bačava (${chosen.map((b) => b.oznaka).join(", ")}): ${L(need)} ${vinoIme(v)}`, datum: dat, vino: v.id,
      stavke: [{ posuda: p.id, vino: ostaje > 0 ? v.id : null, litara: ostaje }, ...chosen.map((b) => ({ posuda: b.id, vino: v.id, litara: b.litraza! }))],
    });
    if (id) done();
  });
  return (
    <div>
      <h3 className="text-xl font-bold mb-1">{tr("Napuni bačve iz")}{" "}{posudaIme(p)}</h3>
      <p className="text-mute mb-4">{tr("Dodirni bačve koje puniš. Svaka se puni do vrha.")}</p>
      {!prazne.length ? <Notice>{tr("Nema praznih bačava. Kad isprazniš neku, pojavit će se ovdje.")}</Notice> : (
        <>
          <div className="flex gap-2 mb-3 flex-wrap">
            {[4, 10, 20].filter((k) => k <= prazne.length).map((k) => <button key={k} type="button" onClick={() => firstN(k)} className="rounded-lg bg-stone-100 px-3 h-10 font-semibold">{tr("Prvih")}{" "}{k}</button>)}
            <button type="button" onClick={() => setSel(new Set())} className="rounded-lg bg-stone-100 px-3 h-10 font-semibold">{tr("Očisti")}</button>
          </div>
          <div className="grid gap-1.5 mb-4" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(52px, 1fr))" }}>
            {prazne.map((b) => (
              <button key={b.id} type="button" onClick={() => toggle(b.id)} aria-pressed={sel.has(b.id)} className={`flex flex-col items-center rounded-lg py-1.5 border-2 ${sel.has(b.id) ? "border-wine bg-wine/10" : "border-transparent"}`}>
                <BarrelSvg p={{ ...b, litara: sel.has(b.id) ? 1 : 0 }} color={v.boja} />
                <span className="font-cond font-semibold text-[14px]">{b.oznaka}</span>
                <span className="text-[11px] text-mute">{num(b.litraza)} L</span>
              </button>
            ))}
          </div>
        </>
      )}
      <DateField v={dat} set={setDat} />
      {chosen.length > 0 && <Summary><b>{chosen.length}{" "}{tr("bačava")}</b> = {L(need)}. U {posudaIme(p)} ostaje <b>{L(Math.max(0, ostaje))}</b>.</Summary>}
      {s.err && <Notice tone="error">{s.err}</Notice>}
      <Btn className="w-full" disabled={s.busy || !prazne.length} onClick={save}>{s.busy ? tr("Spremam…") : tr("Napuni odabrane bačve")}</Btn>
    </div>
  );
}

function Sredstvo({ p, done }: { p: Posuda; done: () => void }) {
  const { data, vino, op, reload } = useStore();
  const v = vino(p.vino_id)!;
  const sr = data.sredstva.filter((x) => x.aktivno);
  const [s1, setS1] = useState(sr[0]?.naziv || "__novo");
  const [novo, setNovo] = useState("");
  const [doza, setDoza] = useState("");
  const [gr, setGr] = useState("");
  const [dat, setDat] = useState(today());
  const s = useSubmit();
  const dz = parseNum(doza);
  const auto = dz != null ? Math.round(((dz * (p.litara || 0)) / 100) * 10) / 10 : null;
  const grama = parseNum(gr) ?? auto;
  const save = () => s.run(async () => {
    const ime = s1 === "__novo" ? novo.trim() : s1;
    if (!ime) return "Odaberi ili upiši sredstvo.";
    if (s1 === "__novo") { await sb.from("podrum_sredstva").insert({ vinarija_id: data.vinarija.id, naziv: ime }); await reload(); }
    const id = await op({
      vrsta: "sredstvo", opis: `${posudaIme(p)}: + ${ime}${dz != null ? ` ${num(dz)} g/hL` : ""}${grama != null ? ` (${num(grama)} g)` : ""}`, datum: dat, vino: v.id,
      dodaci: [{ sredstvo: ime, doza: dz, grama }],
    });
    if (id) done();
  });
  return (
    <div>
      <h3 className="text-xl font-bold mb-1">{tr("Dodaj sredstvo u")}{" "}{posudaIme(p)}</h3>
      <p className="text-mute mb-4">{vinoIme(v)}, {L(p.litara)}. Doza se upisuje u gramima po hektolitru (g/hL), a ukupni grami se izračunaju sami.</p>
      <Field label={tr("Sredstvo")} htmlFor="sr">
        <Select id="sr" value={s1} onChange={(e) => setS1(e.target.value)}>
          {sr.map((x) => <option key={x.id}>{x.naziv}</option>)}
          <option value="__novo">{tr("+ Novo sredstvo")}</option>
        </Select>
      </Field>
      {s1 === "__novo" && <Field label={tr("Naziv sredstva")} htmlFor="srn"><Input id="srn" value={novo} onChange={(e) => setNovo(e.target.value)} placeholder={tr("npr. Bentonit")} /></Field>}
      <div className="grid grid-cols-2 gap-3">
        <Field label={tr("Doza")} htmlFor="dz"><NumInput id="dz" value={doza} onChange={setDoza} unit="g/hL" /></Field>
        <Field label={tr("Ukupno")} htmlFor="gr"><NumInput id="gr" value={gr} onChange={setGr} unit="g" placeholder={auto != null ? num(auto) : ""} /></Field>
      </div>
      <DateField v={dat} set={setDat} />
      {grama != null && <Summary>U <b>{posudaIme(p)}</b> ide <b>{num(grama)} g</b>{" "}{tr("sredstva")}{" "}{s1 === "__novo" ? novo : s1}.</Summary>}
      {s.err && <Notice tone="error">{s.err}</Notice>}
      <Btn className="w-full" disabled={s.busy} onClick={save}>{s.busy ? tr("Spremam…") : tr("Spremi")}</Btn>
    </div>
  );
}

const AN: [string, string, string][] = [["babo", "Šećer", "°Babo"], ["ostatak_secera", "Ostatak šećera", "g/L"], ["uk_kiselina", "Ukupna kiselina", "g/L"], ["ph", "pH", ""], ["yan", "YAN", "mg/L"]];
const AN2: [string, string, string][] = [["alkohol", "Alkohol", "vol %"], ["hlapive", "Hlapive kiseline", "g/L"], ["so2_slobodni", "Slobodni SO₂", "mg/L"], ["so2_ukupni", "Ukupni SO₂", "mg/L"]];

function AnalizaForm({ p, done }: { p: Posuda; done: () => void }) {
  const { vino, op } = useStore();
  const v = vino(p.vino_id)!;
  const [izvor, setIzvor] = useState<"vlastito" | "laboratorij">("vlastito");
  const [lab, setLab] = useState("");
  const [val, setVal] = useState<Record<string, string>>({});
  const [more, setMore] = useState(false);
  const [nap, setNap] = useState("");
  const [dat, setDat] = useState(today());
  const s = useSubmit();
  const save = () => s.run(async () => {
    const a: Record<string, any> = { izvor, laboratorij: izvor === "laboratorij" ? lab : null, posuda: p.id, vino: v.id, napomena: nap || null };
    let any = false;
    [...AN, ...AN2].forEach(([k]) => { const n = parseNum(val[k] || ""); a[k] = n; if (n != null) any = true; });
    const dod: Record<string, number> = {};
    ANALIZA_DODATNO.forEach(([k]) => { const n = parseNum(val["d_" + k] || ""); if (n != null) { dod[k] = n; any = true; } });
    if (Object.keys(dod).length) a.dodatno = dod;
    if (!any) return "Upiši barem jednu vrijednost.";
    const parts = [...[...AN, ...AN2].filter(([k]) => a[k] != null).map(([k, l, u]) => `${l} ${num(a[k])}${u ? " " + u : ""}`), ...ANALIZA_DODATNO.filter(([k]) => dod[k] != null).map(([k, l, u]) => `${l} ${num(dod[k])}${u}`)].join(", ");
    const id = await op({ vrsta: "analiza", opis: `${posudaIme(p)}: analiza ${vinoIme(v)} (${izvor === "laboratorij" ? lab || "laboratorij" : "vlastita"}): ${parts}`, datum: dat, vino: v.id, analiza: a });
    if (id) done();
  });
  const box = (list: [string, string, string][]) => (
    <div className="grid grid-cols-2 gap-3">
      {list.map(([k, l, u]) => <Field key={k} label={l} htmlFor={k}><NumInput id={k} value={val[k] || ""} onChange={(x) => setVal({ ...val, [k]: x })} unit={u} /></Field>)}
    </div>
  );
  return (
    <div>
      <h3 className="text-xl font-bold mb-1">{tr("Analiza:")}{" "}{vinoIme(v)}</h3>
      <p className="text-mute mb-4">{tr("Upiši samo ono što si mjerio. Prazna polja se preskaču.")}</p>
      <Field label={tr("Tko je mjerio?")}><Seg value={izvor} onChange={setIzvor} options={[["vlastito", "Mi sami"], ["laboratorij", "Laboratorij"]]} /></Field>
      {izvor === "laboratorij" && <Field label={tr("Laboratorij i broj izvještaja")} htmlFor="lab"><Input id="lab" value={lab} onChange={(e) => setLab(e.target.value)} placeholder={tr("npr. HAPIH, br. 1234/26")} /></Field>}
      {box(AN)}
      <button type="button" onClick={() => setMore(!more)} className="underline text-wine font-semibold mb-4">{more ? tr("Manje polja") : `Više parametara (alkohol, SO₂ i još ${ANALIZA_DODATNO.length})`}</button>
      {more && box(AN2)}
      {more && [...new Set(ANALIZA_DODATNO.map((x) => x[3]))].map((g) => (
        <details key={g} className="rounded-xl border border-line mb-2 group">
          <summary className="cursor-pointer px-3 min-h-11 flex items-center font-semibold">{g} <span className="ml-2 text-mute font-normal text-[13px]">{ANALIZA_DODATNO.filter((x) => x[3] === g).map((x) => x[1]).join(", ")}</span></summary>
          <div className="px-3 pt-2">{box(ANALIZA_DODATNO.filter((x) => x[3] === g).map(([k, l, u]) => ["d_" + k, l, u.trim()] as [string, string, string]))}</div>
        </details>
      ))}
      <Field label={tr("Napomena")} htmlFor="nap"><Input id="nap" value={nap} onChange={(e) => setNap(e.target.value)} placeholder={tr("nije obavezno")} /></Field>
      <DateField v={dat} set={setDat} />
      {s.err && <Notice tone="error">{s.err}</Notice>}
      <Btn className="w-full" disabled={s.busy} onClick={save}>{s.busy ? tr("Spremam…") : tr("Spremi analizu")}</Btn>
    </div>
  );
}

function Rinfuza({ p, done }: { p: Posuda; done: () => void }) {
  const { data, vino, op, reload } = useStore();
  const v = vino(p.vino_id)!;
  const [k, setK] = useState({ id: "", novi: "" });
  const [l, setL] = useState("");
  const [c, setC] = useState("");
  const [dat, setDat] = useState(today());
  const s = useSubmit();
  const lit = parseNum(l) || 0, cij = parseNum(c);
  const ostaje = (p.litara || 0) - lit;
  const save = () => s.run(async () => {
    if (lit <= 0) return "Upiši koliko litara prodaješ.";
    if (ostaje < 0) return `U ${posudaIme(p)} je samo ${L(p.litara)}.`;
    if (cij == null) return "Upiši cijenu po litri.";
    const kr = await resolveKupac(k, data.vinarija.id, data.kupci);
    if (kr.err) return kr.err;
    if (k.id === "__novi") await reload();
    const id = await op({
      vrsta: "prodaja_rinfuze", opis: `${posudaIme(p)}: prodaja rinfuze ${L(lit)} ${vinoIme(v)}, ${kr.naziv}, ${eur(cij)}/L`, datum: dat, vino: v.id,
      stavke: [{ posuda: p.id, vino: ostaje > 0 ? v.id : null, litara: ostaje }],
      prodaja: { kupac_id: kr.id, kupac: kr.naziv, vino: v.id, kolicina: lit, jedinica: "L", cijena: cij },
    });
    if (id) done();
  });
  return (
    <div>
      <h3 className="text-xl font-bold mb-1">{tr("Prodaj rinfuzu iz")}{" "}{posudaIme(p)}</h3>
      <p className="text-mute mb-4">{vinoIme(v)}, u posudi {L(p.litara)}.</p>
      <KupacPicker value={k} onChange={setK} />
      <div className="grid grid-cols-2 gap-3">
        <Field label={tr("Litara")} htmlFor="l"><NumInput id="l" value={l} onChange={setL} unit="L" /></Field>
        <Field label={tr("Cijena po litri")} htmlFor="c"><NumInput id="c" value={c} onChange={setC} unit={valuta() + "/L"} /></Field>
      </div>
      <DateField v={dat} set={setDat} />
      <Notice>{tr("Ne zaboravi prateći dokument: zahtjev u AGRONET-u najkasnije 72 sata prije otpreme.")}</Notice>
      {lit > 0 && cij != null && <Summary>{tr("Prodaješ")}{" "}<b>{L(lit)}</b> za <b>{eur(lit * cij)}</b>. U {posudaIme(p)} ostaje <b>{L(Math.max(0, ostaje))}</b>.</Summary>}
      {s.err && <Notice tone="error">{s.err}</Notice>}
      <Btn className="w-full" disabled={s.busy} onClick={save}>{s.busy ? tr("Spremam…") : tr("Spremi prodaju")}</Btn>
    </div>
  );
}

function Stanje({ p, done }: { p: Posuda; done: () => void }) {
  const { data, vino, op } = useStore();
  const [vs, setVs] = useState(emptyVino(p.vino_id || ""));
  const [l, setL] = useState(p.litara == null ? "" : String(p.litara));
  const [dat, setDat] = useState(today());
  const s = useSubmit();
  const lit = parseNum(l);
  const save = () => s.run(async () => {
    if (lit == null || lit < 0) return "Upiši koliko je litara u posudi (0 ako je prazna).";
    if (p.litraza && lit > p.litraza) return `U ${posudaIme(p)} stane najviše ${L(p.litraza)}.`;
    let vid: string | null = null;
    if (lit > 0) { const r = await resolveVino(vs, data.vinarija.id, data.vina.length); if (r.err) return r.err; vid = r.id; }
    const staro = p.litara == null ? "?" : L(p.litara);
    const id = await op({
      vrsta: "ispravak", opis: `${posudaIme(p)}: ispravak stanja, bilo ${staro}${p.vino_id ? " " + vinoIme(vino(p.vino_id)) : ""}, sada ${L(lit)}${vid ? " " + (vs.id === "__novo" ? vs.novi : vinoIme(vino(vid))) : ""}`,
      datum: dat, vino: vid, stavke: [{ posuda: p.id, vino: vid, litara: lit }],
    });
    if (id) done();
  });
  return (
    <div>
      <h3 className="text-xl font-bold mb-1">{(p.litara || 0) > 0 ? tr("Ispravi stanje") : tr("Upiši stanje")}: {posudaIme(p)}</h3>
      <p className="text-mute mb-4">{tr("Koristi kad stvarno stanje nije isto kao u aplikaciji, npr. nakon mjerenja ili kad prvi put upisuješ posudu. Za pretakanje koristi „Pretoči”.")}</p>
      <Field label={tr("Koliko je litara sada u posudi?")} htmlFor="l"><NumInput id="l" value={l} onChange={setL} unit="L" /></Field>
      {(lit || 0) > 0 && <VinoPicker value={vs} onChange={setVs} />}
      <DateField v={dat} set={setDat} />
      {s.err && <Notice tone="error">{s.err}</Notice>}
      <Btn className="w-full" disabled={s.busy} onClick={save}>{s.busy ? tr("Spremam…") : tr("Spremi stanje")}</Btn>
    </div>
  );
}

function Biljeska({ p, done }: { p: Posuda; done: () => void }) {
  const { op } = useStore();
  const [t, setT] = useState("");
  const [dat, setDat] = useState(today());
  const s = useSubmit();
  const save = () => s.run(async () => {
    if (!t.trim()) return "Upiši bilješku.";
    const id = await op({ vrsta: "biljeska", opis: `${posudaIme(p)}: ${t.trim()}`, datum: dat, vino: p.vino_id });
    if (id) done();
  });
  return (
    <div>
      <h3 className="text-xl font-bold mb-1">{tr("Bilješka za")}{" "}{posudaIme(p)}</h3>
      <p className="text-mute mb-4">{tr("Sve što želiš zapamtiti: kušanje, temperatura, dizanje s taloga…")}</p>
      <Field label={tr("Bilješka")} htmlFor="t"><Textarea id="t" value={t} onChange={(e) => setT(e.target.value)} placeholder={tr("npr. Temp. 16 °C, vrenje usporilo")} /></Field>
      <DateField v={dat} set={setDat} />
      {s.err && <Notice tone="error">{s.err}</Notice>}
      <Btn className="w-full" disabled={s.busy} onClick={save}>{s.busy ? tr("Spremam…") : tr("Spremi bilješku")}</Btn>
    </div>
  );
}

export function UrediPosudu({ p, done }: { p: Posuda; done: () => void }) {
  const { data, reload, setToast, close } = useStore();
  const [f, setF] = useState({
    oznaka: p.oznaka, prostorija_id: p.prostorija_id || "", materijal: p.materijal, litraza: p.litraza == null ? "" : String(p.litraza), napomena: p.napomena || "",
    proizvodjac: p.proizvodjac || "", model: p.model || "", paljenje: p.paljenje || "", hrast: p.hrast || "", godina: p.godina == null ? "" : String(p.godina),
  });
  const s = useSubmit();
  const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value });
  const save = () => s.run(async () => {
    if (!f.oznaka.trim()) return "Upiši oznaku.";
    const lz = parseNum(f.litraza);
    if (lz != null && (p.litara || 0) > lz) return `U posudi je ${L(p.litara)}, litraža ne može biti manja.`;
    const { error } = await sb.from("podrum_posude").update({
      oznaka: f.oznaka.trim(), prostorija_id: f.prostorija_id || null, materijal: f.materijal, litraza: lz, napomena: f.napomena.trim() || null,
      proizvodjac: f.proizvodjac || null, model: f.model || null, paljenje: f.paljenje || null, hrast: f.hrast || null, godina: f.godina ? Number(f.godina) : null,
    }).eq("id", p.id);
    if (error) return "Ne mogu spremiti promjene.";
    await reload(); setToast({ text: `Spremljeno: ${posudaIme({ ...p, oznaka: f.oznaka })}` }); done();
  });
  const remove = () => s.run(async () => {
    if ((p.litara || 0) > 0) return "Posuda nije prazna. Prvo pretoči ili ispravi stanje na 0.";
    const { error } = await sb.from("podrum_posude").update({ aktivna: false }).eq("id", p.id);
    if (error) return "Ne mogu maknuti posudu.";
    await reload(); setToast({ text: `${posudaIme(p)} je maknuta s plana. Povijest ostaje u dnevniku.` }); close();
  });
  return (
    <div>
      <h3 className="text-xl font-bold mb-4">{tr("Uredi")}{" "}{posudaIme(p)}</h3>
      <div className="grid grid-cols-2 gap-3">
        <Field label={tr("Oznaka")} htmlFor="oz"><Input id="oz" value={f.oznaka} onChange={set("oznaka")} /></Field>
        <Field label={tr("Litraža")} htmlFor="lz"><NumInput id="lz" value={f.litraza} onChange={(x) => setF({ ...f, litraza: x })} unit="L" /></Field>
      </div>
      <Field label={tr("Prostorija")} htmlFor="pr"><Select id="pr" value={f.prostorija_id} onChange={set("prostorija_id")}>{data.prostorije.filter((r) => r.aktivna).map((r) => <option key={r.id} value={r.id}>{r.naziv}</option>)}</Select></Field>
      <Field label={tr("Materijal")} htmlFor="mt"><Select id="mt" value={f.materijal} onChange={set("materijal")}>{MATERIJALI.map((m) => <option key={m}>{m}</option>)}</Select></Field>
      {p.vrsta === "bacva" && (
        <div className="grid grid-cols-2 gap-3">
          <Field label={tr("Proizvođač")} htmlFor="pz"><Input id="pz" value={f.proizvodjac} onChange={set("proizvodjac")} /></Field>
          <Field label={tr("Model")} htmlFor="md"><Input id="md" value={f.model} onChange={set("model")} /></Field>
          <Field label={tr("Paljenje")} htmlFor="pl"><Input id="pl" value={f.paljenje} onChange={set("paljenje")} placeholder={tr("M, MT, M+TH…")} /></Field>
          <Field label={tr("Hrast")} htmlFor="hr"><Input id="hr" value={f.hrast} onChange={set("hrast")} placeholder="F, S, A" /></Field>
          <Field label={tr("Godina bačve")} htmlFor="gd"><Input id="gd" inputMode="numeric" value={f.godina} onChange={set("godina")} /></Field>
        </div>
      )}
      <Field label={tr("Napomena")} htmlFor="np"><Textarea id="np" value={f.napomena} onChange={set("napomena")} /></Field>
      {s.err && <Notice tone="error">{s.err}</Notice>}
      <Btn className="w-full mb-3" disabled={s.busy} onClick={save}>{tr("Spremi promjene")}</Btn>
      <Btn kind="danger" className="w-full" disabled={s.busy} onClick={remove}>{tr("Makni posudu s plana")}</Btn>
    </div>
  );
}

export function GrupaSheet({ vinoId }: { vinoId: string }) {
  const { data, vino, posuda, op, close } = useStore();
  const v = vino(vinoId);
  const bs = useMemo(() => data.posude.filter((b) => b.aktivna && b.vrsta === "bacva" && b.vino_id === vinoId && (b.litara || 0) > 0), [data, vinoId]);
  const sum = bs.reduce((s, b) => s + (b.litara || 0), 0);
  const [to, setTo] = useState("");
  const [g, setG] = useState("");
  const [dat, setDat] = useState(today());
  const s = useSubmit();
  const d = posuda(to);
  const gub = parseNum(g) || 0;
  const novo = (d?.litara || 0) + sum - gub;
  if (!v) return null;
  const save = () => s.run(async () => {
    if (!d) return "Odaberi tank.";
    if (d.litraza && novo > d.litraza) return `U ${posudaIme(d)} stane još ${L(d.litraza - (d.litara || 0))}.`;
    const id = await op({
      vrsta: "praznjenje_bacava", opis: `${bs.length} bačava → ${posudaIme(d)}: ${L(sum - gub)} ${vinoIme(v)}${gub ? `, gubitak ${L(gub)}` : ""}`, datum: dat, vino: v.id,
      stavke: [...bs.map((b) => ({ posuda: b.id, vino: null, litara: 0 })), { posuda: d.id, vino: v.id, litara: novo }],
    });
    if (id) close();
  });
  return (
    <Sheet open onClose={close} title={<span className="inline-flex items-center gap-2"><Dot c={v.boja} /> {vinoIme(v)}</span>}>
      <h3 className="text-xl font-bold mb-1">{tr("Pretoči sve bačve u tank")}</h3>
      <p className="text-mute mb-4">{bs.length} bačava, ukupno {L(sum)}{tr(". Sve se isprazne jednim unosom.")}</p>
      <OdredistePicker value={to} onChange={setTo} label={tr("U koji tank?")} filter={(p) => p.vrsta === "tank" && (!(p.litara || 0) || p.vino_id === vinoId)} />
      <Field label={tr("Gubitak (talog, nije obavezno)")} htmlFor="g"><NumInput id="g" value={g} onChange={setG} unit="L" placeholder="0" /></Field>
      <DateField v={dat} set={setDat} />
      {d && <Summary>{bs.length} bačava ide u <b>{posudaIme(d)}</b>{tr(", gdje će biti")}{" "}<b>{L(novo)}</b>.</Summary>}
      {s.err && <Notice tone="error">{s.err}</Notice>}
      <Btn className="w-full" disabled={s.busy} onClick={save}>{s.busy ? tr("Spremam…") : tr("Pretoči sve")}</Btn>
    </Sheet>
  );
}

export function NovaPosudaSheet() {
  const { data, reload, setToast, close } = useStore();
  const [vrsta, setVrsta] = useState<"tank" | "bacva">("tank");
  const [f, setF] = useState({ oznaka: "", prostorija_id: data.prostorije.find((r) => r.aktivna)?.id || "", nova: "", materijal: "inox", litraza: "", broj: "1", proizvodjac: "", model: "", paljenje: "", hrast: "", godina: "" });
  const s = useSubmit();
  const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value });
  const save = () => s.run(async () => {
    const lz = parseNum(f.litraza);
    if (!f.oznaka.trim()) return vrsta === "bacva" ? tr("Upiši broj bačve.") : tr("Upiši oznaku tanka, npr. B15.");
    if (!lz) return "Upiši litražu.";
    let room = f.prostorija_id;
    if (room === "__nova") {
      if (!f.nova.trim()) return "Upiši naziv nove prostorije.";
      const { data: r, error } = await sb.from("podrum_prostorije").insert({ vinarija_id: data.vinarija.id, naziv: f.nova.trim(), redoslijed: data.prostorije.length + 1 }).select("id").single();
      if (error) return "Ne mogu spremiti prostoriju.";
      room = r.id;
    }
    const n = Math.max(1, Math.min(200, Math.round(parseNum(f.broj) || 1)));
    const start = parseInt(f.oznaka, 10);
    const oznake = n > 1 && !Number.isNaN(start) && String(start) === f.oznaka.trim() ? Array.from({ length: n }, (_, i) => String(start + i)) : [f.oznaka.trim()];
    const clash = oznake.filter((o) => data.posude.some((p) => p.aktivna && p.vrsta === vrsta && p.oznaka === o));
    if (clash.length) return `Oznaka ${clash.join(", ")} već postoji.`;
    const maxRed = Math.max(0, ...data.posude.filter((p) => p.prostorija_id === room).map((p) => p.redoslijed));
    const rows = oznake.map((o, i) => ({
      vinarija_id: data.vinarija.id, prostorija_id: room, oznaka: o, vrsta, materijal: vrsta === "bacva" ? (f.materijal === "inox" ? "barrique" : f.materijal) : f.materijal, litraza: lz,
      proizvodjac: f.proizvodjac || null, model: f.model || null, paljenje: f.paljenje || null, hrast: f.hrast || null, godina: f.godina ? Number(f.godina) : null, redoslijed: maxRed + i + 1,
    }));
    const { error } = await sb.from("podrum_posude").insert(rows);
    if (error) return "Ne mogu spremiti posudu.";
    await reload(); setToast({ text: oznake.length > 1 ? `Dodano ${oznake.length} bačava (${oznake[0]}–${oznake.at(-1)})` : `Dodano: ${vrsta === "bacva" ? "bačva " : ""}${oznake[0]}` }); close();
  });
  return (
    <Sheet open onClose={close} title={tr("Nova posuda")}>
      <p className="text-mute mb-4">{tr("Nova posuda je prazna. Kad je dodaš, otvori je i odaberi „Upiši stanje” ako već ima vina.")}</p>
      <Field label={tr("Što dodaješ?")}><Seg value={vrsta} onChange={(v) => { setVrsta(v); setF({ ...f, materijal: v === "bacva" ? "barrique" : "inox", litraza: v === "bacva" ? "225" : f.litraza }); }} options={[["tank", "Tank"], ["bacva", "Bačvu"]]} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label={vrsta === "bacva" ? tr("Broj bačve") : tr("Oznaka")} htmlFor="oz"><Input id="oz" value={f.oznaka} onChange={set("oznaka")} placeholder={vrsta === "bacva" ? "npr. 80" : "npr. B15"} /></Field>
        <Field label={tr("Litraža")} htmlFor="lz"><NumInput id="lz" value={f.litraza} onChange={(x) => setF({ ...f, litraza: x })} unit="L" /></Field>
      </div>
      {vrsta === "bacva" && <Field label={tr("Koliko komada?")} help={tr("Za više istih bačava: upiši prvi broj gore, npr. 80, i ovdje 5, pa dobiješ 80–84.")} htmlFor="br"><NumInput id="br" value={f.broj} onChange={(x) => setF({ ...f, broj: x })} unit="kom" /></Field>}
      <Field label={tr("Prostorija")} htmlFor="pr">
        <Select id="pr" value={f.prostorija_id} onChange={set("prostorija_id")}>
          {data.prostorije.filter((r) => r.aktivna).map((r) => <option key={r.id} value={r.id}>{r.naziv}</option>)}
          <option value="__nova">{tr("+ Nova prostorija")}</option>
        </Select>
      </Field>
      {f.prostorija_id === "__nova" && <Field label={tr("Naziv prostorije")} htmlFor="np"><Input id="np" value={f.nova} onChange={set("nova")} placeholder={tr("npr. Stari podrum")} /></Field>}
      <Field label={tr("Materijal")} htmlFor="mt"><Select id="mt" value={f.materijal} onChange={set("materijal")}>{MATERIJALI.map((m) => <option key={m}>{m}</option>)}</Select></Field>
      {vrsta === "bacva" && (
        <div className="grid grid-cols-2 gap-3">
          <Field label={tr("Proizvođač")} htmlFor="pz"><Input id="pz" value={f.proizvodjac} onChange={set("proizvodjac")} /></Field>
          <Field label={tr("Model")} htmlFor="md"><Input id="md" value={f.model} onChange={set("model")} /></Field>
          <Field label={tr("Paljenje")} htmlFor="pl"><Input id="pl" value={f.paljenje} onChange={set("paljenje")} /></Field>
          <Field label={tr("Hrast")} htmlFor="hr"><Input id="hr" value={f.hrast} onChange={set("hrast")} placeholder="F, S, A" /></Field>
          <Field label={tr("Godina bačve")} htmlFor="gd"><Input id="gd" inputMode="numeric" value={f.godina} onChange={set("godina")} /></Field>
        </div>
      )}
      {s.err && <Notice tone="error">{s.err}</Notice>}
      <Btn className="w-full" disabled={s.busy} onClick={save}>{s.busy ? tr("Spremam…") : tr("Dodaj")}</Btn>
    </Sheet>
  );
}


/** QR naljepnica za posudu: skeniraj mobitelom i otvori karticu. */
function QrPosude({ p }: { p: Posuda }) {
  const url = typeof window !== "undefined" ? `${location.origin}/#p=${p.id}` : "";
  const ispis = () => {
    const img = document.querySelector<HTMLImageElement>("#qr-posuda img");
    const w = window.open("", "_blank"); if (!w || !img) return;
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>QR ${p.oznaka}</title><style>body{font-family:Arial,sans-serif;margin:24px}.n{border:1px dashed #999;width:62mm;padding:4mm;text-align:center}.n img{width:48mm;height:48mm}.o{font-size:28px;font-weight:700}@media print{button{display:none}}</style></head><body><button onclick="print()">Ispiši</button><div class="n"><img src="${img.src}"><div class="o">${p.oznaka}</div><div>${p.litraza ? p.litraza + " L" : ""}</div></div></body></html>`);
    w.document.close();
  };
  return (
    <div className="text-center">
      <h3 className="text-xl font-bold mb-1">{tr("QR naljepnica za")}{" "}{p.oznaka}</h3>
      <p className="text-mute mb-4">{tr("Zalijepi je na tank ili bačvu. Podrumar je skenira kamerom mobitela i odmah mu se otvori kartica posude.")}</p>
      <div id="qr-posuda" className="inline-block rounded-2xl border border-line p-4 mb-3"><QrSlika tekst={url} size={200} /><div className="font-cond font-bold text-[28px]">{p.oznaka}</div></div>
      <div className="flex gap-2 justify-center"><Btn onClick={ispis}><Icon n="ispis" size={18} />{tr("Ispiši naljepnicu")}</Btn></div>
      <p className="text-[13px] text-mute mt-3">{tr("Naljepnice za sve posude odjednom su u Postavkama.")}</p>
    </div>
  );
}

/** Isto sredstvo u više posuda odjednom (npr. SO₂ u sve bačve jednog vina). */
export function MasovnoSredstvo() {
  const { data, vino, op, close, reload } = useStore();
  const sr = data.sredstva.filter((x) => x.aktivno);
  const pune = data.posude.filter((p) => p.aktivna && (p.litara || 0) > 0 && p.vino_id).sort((a, b) => a.redoslijed - b.redoslijed || a.oznaka.localeCompare(b.oznaka, "hr", { numeric: true }));
  const [sel, setSel] = useState<string[]>([]);
  const [s1, setS1] = useState(sr[0]?.naziv || "__novo");
  const [novo, setNovo] = useState("");
  const [doza, setDoza] = useState("");
  const [dat, setDat] = useState(today());
  const s = useSubmit();
  const dz = parseNum(doza);
  const odabrane = pune.filter((p) => sel.includes(p.id));
  const litre = odabrane.reduce((x, p) => x + (p.litara || 0), 0);
  const vinaU = [...new Set(pune.map((p) => p.vino_id!))];
  const save = () => s.run(async () => {
    const ime = s1 === "__novo" ? novo.trim() : s1;
    if (!ime) return "Odaberi ili upiši sredstvo.";
    if (!odabrane.length) return "Odaberi posude.";
    if (s1 === "__novo") { await sb.from("podrum_sredstva").insert({ vinarija_id: data.vinarija.id, naziv: ime }); await reload(); }
    for (const p of odabrane) {
      const grama = dz != null ? Math.round(((dz * (p.litara || 0)) / 100) * 10) / 10 : null;
      const id = await op({ vrsta: "sredstvo", opis: `${posudaIme(p)}: + ${ime}${dz != null ? ` ${num(dz)} g/hL` : ""}${grama != null ? ` (${num(grama)} g)` : ""}`, datum: dat, vino: p.vino_id, dodaci: [{ sredstvo: ime, doza: dz, grama }] });
      if (!id) return null;
    }
    close();
  });
  return (
    <Sheet open onClose={close} title={tr("Sredstvo u više posuda")}>
      <p className="text-mute mb-3">{tr("Npr. SO₂ u sve bačve jednog vina. Za svaku posudu se izračuna i upiše posebno, da se vidi u njenoj povijesti.")}</p>
      <div className="flex flex-wrap gap-1.5 mb-2">
        {vinaU.map((id) => <button key={id} type="button" onClick={() => setSel([...new Set([...sel, ...pune.filter((p) => p.vino_id === id).map((p) => p.id)])])} className="rounded-lg bg-panel px-2.5 h-8 text-[13px] font-semibold flex items-center gap-1.5"><Dot c={vino(id)?.boja || "#999"} size={10} />+ {vinoIme(vino(id))}</button>)}
        {sel.length > 0 && <button type="button" onClick={() => setSel([])} className="rounded-lg px-2.5 h-8 text-[13px] font-semibold text-wine">{tr("Poništi odabir")}</button>}
      </div>
      <div className="flex flex-wrap gap-1.5 mb-1 max-h-48 overflow-y-auto">
        {pune.map((p) => <button key={p.id} type="button" role="checkbox" aria-checked={sel.includes(p.id)} onClick={() => setSel(sel.includes(p.id) ? sel.filter((x) => x !== p.id) : [...sel, p.id])} className={`rounded-xl border px-2.5 h-10 text-[14px] font-semibold ${sel.includes(p.id) ? "border-wine bg-wine/10 text-wine" : "border-stone-300 bg-white"}`}>{p.oznaka}</button>)}
      </div>
      <p className="text-[13px] text-mute mb-4">{odabrane.length ? `${mn(odabrane.length, ["posuda", "posude", "posuda"])} · ${L(litre)}` : tr("Ništa odabrano")}</p>
      <Field label={tr("Sredstvo")} htmlFor="ms">
        <Select id="ms" value={s1} onChange={(e) => setS1(e.target.value)}>
          {sr.map((x) => <option key={x.id}>{x.naziv}</option>)}
          <option value="__novo">{tr("+ Novo sredstvo")}</option>
        </Select>
      </Field>
      {s1 === "__novo" && <Field label={tr("Naziv sredstva")} htmlFor="msn"><Input id="msn" value={novo} onChange={(e) => setNovo(e.target.value)} /></Field>}
      <Field label={tr("Doza")} htmlFor="md"><NumInput id="md" value={doza} onChange={setDoza} unit="g/hL" /></Field>
      <DateField v={dat} set={setDat} />
      {dz != null && litre > 0 && <Summary>{tr("Ukupno")}{" "}<b>{num(Math.round((dz * litre) / 100 * 10) / 10)} g</b> u {mn(odabrane.length, ["posudu", "posude", "posuda"])}.</Summary>}
      {s.err && <Notice tone="error">{s.err}</Notice>}
      <Btn className="w-full" disabled={s.busy} onClick={save}>{s.busy ? tr("Spremam…") : tr("Spremi za sve")}</Btn>
    </Sheet>
  );
}

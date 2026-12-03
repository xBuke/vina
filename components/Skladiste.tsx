"use client";
import { tr } from "@/lib/i18n";
import { useEffect, useMemo, useState } from "react";
import { sb } from "@/lib/supabase";
import { materijalStanje, serijeStanje, useStore } from "@/lib/store";
import { eur, valuta, fd, fmtIme, fmtL, ls, lsSet, mn, num, parseNum, today, vinoIme } from "@/lib/format";
import type { Materijal, Serija } from "@/lib/types";
import { Btn, Dot, Field, Input, Notice, NumInput, Select, Seg, Sheet, Summary, Textarea } from "./ui";
import { FormatPicker, VinoPicker, emptyVino, resolveVino } from "./pickers";
import Icon from "./Icon";

/* ---------- pomoćno ---------- */

export function starost(od: string | null | undefined, do_ = today()) {
  if (!od) return "";
  const a = new Date(od), b = new Date(do_);
  let m = (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth());
  if (b.getDate() < a.getDate()) m--;
  if (m < 1) { const d = Math.max(0, Math.round((b.getTime() - a.getTime()) / 864e5)); return mn(d, ["dan", "dana", "dana"]); }
  const g = Math.floor(m / 12), r = m % 12;
  return [g ? `${g} god.` : "", r ? `${r} mj.` : ""].filter(Boolean).join(" ");
}

const VRSTE: [Materijal["vrsta"], string][] = [["boca", "Boce"], ["cep", "Čepovi"], ["kapica", "Kapice"], ["etiketa", "Etikete"], ["karton", "Kartoni"], ["ostalo", "Ostalo"]];
const VRSTA_IME = Object.fromEntries(VRSTE) as Record<string, string>;
const RAZLOG: Record<string, string> = { nabava: tr("Nabava"), punjenje: tr("Punjenje boca"), otpis: tr("Otpis"), ispravak: tr("Ispravak (inventura)"), pocetno: tr("Početno stanje"), ponistenje: tr("Poništenje") };

export function serijaInfo(data: ReturnType<typeof useStore>["data"]) {
  const st = serijeStanje(data);
  return data.serije.map((s) => ({ s, ...(st.get(s.id) || { odl: 0, prod: 0 }) }));
}

/** Je li za materijal ikad upisano stvarno stanje (nabava, inventura)? */
export function upisanoStanje(data: ReturnType<typeof useStore>["data"]) {
  const s = new Set<string>();
  data.materijalKretanja.forEach((k) => { if (!k.obrisano && (k.razlog === "nabava" || k.razlog === "ispravak" || k.razlog === "pocetno")) s.add(k.materijal_id); });
  return s;
}

/* ---------- glavni pogled ---------- */

export default function SkladisteView() {
  const [tab, setTab] = useState<"odl" | "amb">(() => (ls("skl-tab", "odl") === "amb" ? "amb" : "odl"));
  useEffect(() => lsSet("skl-tab", tab), [tab]);
  return (
    <div>
      <div role="tablist" aria-label={tr("Skladište")} className="flex gap-1 rounded-xl bg-stone-200/70 p-1 mb-4 w-fit">
        {([["odl", "Boce i odležavanje"], ["amb", "Ambalaža"]] as const).map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`shrink-0 px-4 h-10 rounded-lg text-[15px] font-semibold whitespace-nowrap ${tab === k ? "bg-white shadow-sm" : "text-mute"}`}>{l}</button>
        ))}
      </div>
      {tab === "odl" ? <Odlezavanje /> : <Ambalaza />}
    </div>
  );
}

function Odlezavanje() {
  const { data, open, vino } = useStore();
  const sve = serijaInfo(data);
  const danas = today();
  const odl = sve.filter((x) => x.odl > 0).sort((a, b) => (a.s.izlazak || "9999").localeCompare(b.s.izlazak || "9999"));
  const spremne = odl.filter((x) => x.s.izlazak && x.s.izlazak <= danas);
  const uProd = sve.filter((x) => x.prod > 0 && x.s.datum_punjenja).sort((a, b) => (a.s.datum_punjenja || "").localeCompare(b.s.datum_punjenja || ""));
  const ukOdl = odl.reduce((s, x) => s + x.odl, 0);
  const ukL = odl.reduce((s, x) => s + x.odl * Number(x.s.format), 0);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="flex flex-wrap gap-x-5 gap-y-1 flex-1 basis-full sm:basis-auto text-[15px] whitespace-nowrap">
          <span><b className="font-cond text-[22px]">{num(ukOdl, 0)}</b> <span className="text-mute">{tr("boca odležava")}</span></span>
          <span><b className="font-cond text-[22px]">{num(ukL, 0)}</b> <span className="text-mute">L</span></span>
          {spremne.length > 0 && <span><b className="font-cond text-[22px] text-emerald-800">{spremne.length}</b> <span className="text-mute">{tr("spremno za prodaju")}</span></span>}
        </div>
        <Btn onClick={() => open({ kind: "boce-unos" })}><Icon n="plus" size={18} />{tr("Unesi postojeće boce")}</Btn>
      </div>

      {odl.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-white p-8 text-center mb-6">
          <div className="w-12 h-12 rounded-2xl bg-panel grid place-items-center mx-auto mb-3"><Icon n="boca" size={24} /></div>
          <h2 className="text-[18px] font-bold mb-1">{tr("Nema boca na odležavanju")}</h2>
          <p className="text-mute max-w-md mx-auto">{tr("Boce koje već imaš u podrumu unesi tipkom „Unesi postojeće boce”. Kod novog punjenja iz tanka odaberi „Odležavaju” pa ih aplikacija drži odvojeno od prodaje dok ne budu spremne.")}</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-3 mb-6">
          {odl.map(({ s, odl: n }) => {
            const v = vino(s.vino_id);
            const pocetak = s.datum_punjenja ? new Date(s.datum_punjenja).getTime() : null;
            const kraj = s.izlazak ? new Date(s.izlazak).getTime() : null;
            const pct = pocetak && kraj && kraj > pocetak ? Math.min(100, Math.max(0, ((Date.now() - pocetak) / (kraj - pocetak)) * 100)) : null;
            const sprem = s.izlazak && s.izlazak <= danas;
            return (
              <button key={s.id} onClick={() => open({ kind: "serija", id: s.id })} className="text-left rounded-2xl border border-line bg-white p-4 hover:border-stone-300 hover:shadow-sm">
                <div className="flex items-center gap-2 mb-1">
                  <Dot c={v?.boja || "#999"} size={14} />
                  <b className="text-[16.5px] flex-1 truncate">{vinoIme(v)}</b>
                  {sprem && <span className="text-[12px] rounded-md bg-emerald-100 text-emerald-900 px-1.5 py-0.5 font-semibold">{tr("spremno")}</span>}
                </div>
                <div className="flex items-baseline gap-1.5 mb-2"><span className="font-cond font-bold text-[26px] tabular">{num(n, 0)}</span><span className="text-mute">× {fmtIme(Number(s.format))}</span></div>
                <div className="text-[13.5px] text-mute space-y-0.5">
                  {s.datum_punjenja && <div>{tr("Punjeno")}{" "}{fd(s.datum_punjenja)} · odležava <b className="text-ink">{starost(s.datum_punjenja)}</b></div>}
                  {s.izlazak && <div>{sprem ? tr("Planirani izlazak bio je") : tr("Izlazi")} {fd(s.izlazak)}{!sprem ? ` (još ${starost(danas, s.izlazak)})` : ""}</div>}
                  {s.mjesto && <div className="flex items-center gap-1"><Icon n="karta" size={13} />{s.mjesto}</div>}
                </div>
                {pct != null && <div className="mt-2.5 h-2 rounded-full bg-stone-100 overflow-hidden" aria-label={`${Math.round(pct)} % vremena odležavanja`}><div className={`h-full rounded-full ${sprem ? "bg-emerald-600" : "bg-wine"}`} style={{ width: `${pct}%` }} /></div>}
              </button>
            );
          })}
        </div>
      )}

      {uProd.length > 0 && (
        <>
          <h2 className="text-lg font-bold mb-2">{tr("U prodaji, po datumu punjenja")}</h2>
          <div className="rounded-2xl border border-line bg-white overflow-hidden mb-4">
            {uProd.map(({ s, prod }) => (
              <button key={s.id} onClick={() => open({ kind: "serija", id: s.id })} className="w-full text-left flex items-center gap-3 px-4 py-2.5 border-b border-line last:border-b-0 hover:bg-stone-50">
                <Dot c={vino(s.vino_id)?.boja || "#999"} size={12} />
                <span className="flex-1 min-w-0 truncate"><b>{vinoIme(vino(s.vino_id))}</b> <span className="text-mute">· {fmtIme(Number(s.format))}{s.mjesto ? ` · ${s.mjesto}` : ""}</span></span>
                <span className="text-[13.5px] text-mute hidden sm:inline">{tr("punjeno")}{" "}{fd(s.datum_punjenja)}, {starost(s.datum_punjenja)}</span>
                <span className="font-cond font-bold tabular text-[17px] w-16 text-right">{num(prod, 0)}</span>
              </button>
            ))}
          </div>
        </>
      )}
      <p className="text-[13.5px] text-mute">{tr("Boce na odležavanju se ne vide u Prodaji dok ih ne pustiš. U izjavi o zalihama za AGRONET broje se sve boce, i one na odležavanju.")}</p>
    </div>
  );
}

const OSNOVNO = [
  { naziv: tr("Boca 0,75 L"), vrsta: "boca", format: 0.75, boca_po_komadu: 1, min_zaliha: 1000 },
  { naziv: "Čep", vrsta: "cep", format: null, boca_po_komadu: 1, min_zaliha: 1000 },
  { naziv: tr("Kapica"), vrsta: "kapica", format: null, boca_po_komadu: 1, min_zaliha: 1000 },
  { naziv: tr("Etiketa prednja"), vrsta: "etiketa", format: null, boca_po_komadu: 1, min_zaliha: 1000 },
  { naziv: tr("Kontraetiketa"), vrsta: "etiketa", format: null, boca_po_komadu: 1, min_zaliha: 1000 },
  { naziv: tr("Karton 6 × 0,75 L"), vrsta: "karton", format: 0.75, boca_po_komadu: 6, min_zaliha: 100 },
];

function Ambalaza() {
  const { data, open, reload, setToast } = useStore();
  const dodajOsnovno = async () => {
    const { error } = await sb.from("podrum_materijal").insert(OSNOVNO.map((m) => ({ ...m, vinarija_id: data.vinarija.id })));
    if (error) return setToast({ text: tr("Ne mogu dodati ambalažu."), error: true });
    await reload(); setToast({ text: tr("Dodano. Sad upiši koliko čega imaš (Inventura) ili nabavu.") });
  };
  const st = materijalStanje(data);
  const up = upisanoStanje(data);
  const akt = data.materijal.filter((m) => m.aktivan);
  const nisko = akt.filter((m) => up.has(m.id) && m.min_zaliha != null && (st.get(m.id) || 0) < Number(m.min_zaliha));
  const bez = akt.filter((m) => !up.has(m.id));
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <p className="flex-1 text-[14.5px] text-mute min-w-[240px]">{tr("Boce, čepovi, kapice, etikete i kartoni. Kod punjenja iz tanka se sami skidaju sa zalihe, a nabavu upisuješ ovdje.")}</p>
        <Btn kind="ghost" className="!min-h-11" onClick={() => open({ kind: "materijal" })}><Icon n="plus" size={18} />{tr("Nova vrsta")}</Btn>
        <Btn className="!min-h-11" onClick={() => open({ kind: "nabava" })}><Icon n="kamion" size={18} />{tr("Nabava")}</Btn>
      </div>
      {nisko.length > 0 && <Notice tone="warn"><b>{tr("Pri kraju:")}</b> {nisko.map((m) => m.naziv).join(", ")}{tr(". Vrijeme za narudžbu.")}</Notice>}
      {bez.length > 0 && <Notice>{tr("Za")}{" "}{bez.length === akt.length ? "ambalažu" : mn(bez.length, ["stavku", "stavke", "stavki"])} još nije upisano stanje. Otvori stavku i upiši koliko imaš (Inventura) ili upiši nabavu.</Notice>}
      {!akt.length && (
        <div className="rounded-2xl border border-dashed border-line bg-white p-6 text-center">
          <p className="text-mute mb-3">{tr("Još nema ambalaže. Dodaj uobičajeni popis jednim klikom pa ga prilagodi, ili dodaj vrstu po vrstu.")}</p>
          <Btn onClick={dodajOsnovno}>{tr("Dodaj uobičajenu ambalažu")}</Btn>
        </div>
      )}
      <div className="space-y-4">
        {VRSTE.map(([vr, ime]) => {
          const lista = akt.filter((m) => m.vrsta === vr);
          if (!lista.length) return null;
          return (
            <div key={vr} className="rounded-2xl border border-line bg-white overflow-hidden">
              <div className="px-4 pt-3 pb-1.5 text-[13px] font-semibold uppercase tracking-wider text-mute">{ime}</div>
              {lista.map((m) => {
                const n = st.get(m.id) || 0;
                const min = m.min_zaliha != null ? Number(m.min_zaliha) : null;
                const ima = up.has(m.id);
                const malo = ima && min != null && n < min;
                const pct = min ? Math.min(100, (n / (min * 3)) * 100) : null;
                return (
                  <button key={m.id} onClick={() => open({ kind: "materijal", id: m.id })} className="w-full text-left flex items-center gap-3 px-4 py-3 border-t border-line hover:bg-stone-50">
                    <span className="flex-1 min-w-0">
                      <b className="block truncate">{m.naziv}</b>
                      <span className="text-[13px] text-mute">{m.boca_po_komadu > 1 ? `${num(m.boca_po_komadu, 0)} boca po komadu · ` : ""}{min != null ? `najmanje ${num(min, 0)}` : "bez minimalne zalihe"}</span>
                      {pct != null && ima && <span className="block mt-1.5 h-1.5 w-full max-w-[220px] rounded-full bg-stone-100 overflow-hidden"><span className={`block h-full rounded-full ${malo ? "bg-red-600" : "bg-emerald-600"}`} style={{ width: `${pct}%` }} /></span>}
                    </span>
                    {ima ? <span className={`font-cond font-bold text-[22px] tabular ${n < 0 || malo ? "text-red-700" : ""}`}>{num(n, 0)}</span> : <span className="text-[13.5px] text-mute text-right">{tr("stanje nije upisano")}{n ? <><br />{tr("potrošeno")}{" "}{num(-n, 0)}</> : null}</span>}
                    <span className="text-mute text-[13px] w-8">{ima ? "kom" : ""}</span>
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- unos postojećih boca ---------- */

export function UnosBocaSheet({ onClose }: { onClose: () => void }) {
  const { data, op } = useStore();
  const [v, setV] = useState(emptyVino());
  const [fmt, setFmt] = useState(0.75);
  const [n, setN] = useState("");
  const [faza, setFaza] = useState<"odlezavanje" | "prodaja">("odlezavanje");
  const [dp, setDp] = useState("");
  const [iz, setIz] = useState("");
  const [mj, setMj] = useState("");
  const [nap, setNap] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const bo = Math.round(parseNum(n) || 0);
  const save = async () => {
    setErr(null);
    if (bo <= 0) return setErr("Upiši koliko boca imaš.");
    if (!dp) return setErr("Upiši datum punjenja (može i otprilike, npr. 1. dan mjeseca).");
    setBusy(true);
    const r = await resolveVino(v, data.vinarija.id, data.vina.length);
    if (!r.id) { setBusy(false); return setErr(r.err || tr("Odaberi vino.")); }
    const { data: s, error } = await sb.from("podrum_serije").insert({ vinarija_id: data.vinarija.id, vino_id: r.id, format: fmt, datum_punjenja: dp, izlazak: faza === "odlezavanje" ? iz || null : null, mjesto: mj.trim() || null, napomena: nap.trim() || null }).select("id").single();
    if (error) { setBusy(false); return setErr("Ne mogu spremiti seriju boca."); }
    const vn = data.vina.find((x) => x.id === r.id);
    const id = await op({ vrsta: "unos_boca", opis: `Unos postojećih boca: ${num(bo)} × ${fmtL(fmt)} ${vn ? vinoIme(vn) : ""} (punjeno ${fd(dp)}${faza === "odlezavanje" ? ", odležava" : ""})`, datum: today(), vino: r.id, boce: [{ vino: r.id, kolicina: bo, format: fmt, faza, serija: s.id }] });
    setBusy(false);
    if (id) onClose();
  };
  const plus = (mj: number) => { const d = new Date(dp || today()); d.setMonth(d.getMonth() + mj); setIz(d.toISOString().slice(0, 10)); };
  return (
    <Sheet open onClose={onClose} title={tr("Unesi postojeće boce")}>
      <p className="text-mute mb-4">{tr("Za vina koja su već u bocama, napunjena prije nego što si počeo koristiti aplikaciju.")}</p>
      <VinoPicker value={v} onChange={setV} />
      <FormatPicker value={fmt} onChange={setFmt} />
      <Field label={tr("Koliko boca?")} htmlFor="ubn"><NumInput id="ubn" value={n} onChange={setN} unit="boca" /></Field>
      <Field label={tr("Kad su napunjene?")} htmlFor="ubd" help={tr("Iz toga se računa koliko vino odležava.")}><Input id="ubd" type="date" value={dp} max={today()} onChange={(e) => setDp(e.target.value)} /></Field>
      <Field label={tr("Gdje su sad?")}><Seg value={faza} onChange={(x) => setFaza(x as any)} options={[["odlezavanje", "Odležavaju"], ["prodaja", "Već u prodaji"]]} /></Field>
      {faza === "odlezavanje" && (
        <Field label={tr("Planirani izlazak u prodaju (nije obavezno)")} htmlFor="ubi">
          <div className="flex flex-wrap gap-1.5 mb-2">{[[6, "+6 mj."], [12, "+1 god."], [24, "+2 god."], [36, "+3 god."]].map(([m, l]) => <button key={m} type="button" onClick={() => plus(m as number)} className="rounded-lg bg-stone-100 px-3 h-9 font-semibold text-[14px]">{l}</button>)}</div>
          <Input id="ubi" type="date" value={iz} onChange={(e) => setIz(e.target.value)} />
        </Field>
      )}
      <Field label={tr("Mjesto u podrumu (nije obavezno)")} htmlFor="ubm"><Input id="ubm" value={mj} onChange={(e) => setMj(e.target.value)} placeholder={tr("npr. Arhivska soba, polica 3")} /></Field>
      <Field label={tr("Napomena (nije obavezno)")} htmlFor="ubno"><Textarea id="ubno" value={nap} onChange={(e) => setNap(e.target.value)} rows={2} /></Field>
      {bo > 0 && <Summary><b>{num(bo)} × {fmtL(fmt)}</b> = {num(bo * fmt, 1)} L{dp ? `, odležava ${starost(dp)}` : ""}. {faza === "odlezavanje" ? tr("Ne vide se u Prodaji dok ih ne pustiš.") : tr("Odmah su na zalihi za prodaju.")}</Summary>}
      {err && <Notice tone="error">{err}</Notice>}
      <Btn className="w-full" disabled={busy} onClick={save}>{busy ? tr("Spremam…") : tr("Spremi boce")}</Btn>
    </Sheet>
  );
}

/* ---------- serija ---------- */

export function SerijaSheet({ id, onClose }: { id: string; onClose: () => void }) {
  const { data, vino, op, save } = useStore();
  const s = data.serije.find((x) => x.id === id);
  const st = serijeStanje(data).get(id) || { odl: 0, prod: 0 };
  const [n, setN] = useState(String(st.odl || ""));
  const [ured, setUred] = useState(false);
  const [f, setF] = useState({ mjesto: s?.mjesto || "", izlazak: s?.izlazak || "", napomena: s?.napomena || "", datum: s?.datum_punjenja || "" });
  const [err, setErr] = useState<string | null>(null);
  if (!s) return null;
  const v = vino(s.vino_id);
  const kol = Math.round(parseNum(n) || 0);
  const pusti = async () => {
    setErr(null);
    if (kol <= 0) return setErr("Upiši koliko boca puštaš u prodaju.");
    if (kol > st.odl) return setErr(`Na odležavanju je samo ${num(st.odl)} boca.`);
    const r = await op({ vrsta: "iz_odlezavanja", opis: `Pušteno u prodaju: ${num(kol)} × ${fmtL(Number(s.format))} ${vinoIme(v)} (odležavalo ${starost(s.datum_punjenja)})`, datum: today(), vino: s.vino_id, boce: [
      { vino: s.vino_id, kolicina: -kol, format: Number(s.format), faza: "odlezavanje", serija: s.id },
      { vino: s.vino_id, kolicina: kol, format: Number(s.format), faza: "prodaja", serija: s.id },
    ] });
    if (r) onClose();
  };
  const spremi = async () => {
    const r = await save("podrum_serije", { mjesto: f.mjesto.trim() || null, izlazak: f.izlazak || null, napomena: f.napomena.trim() || null, datum_punjenja: f.datum || null }, s.id, "Spremljeno.");
    if (r) setUred(false);
  };
  const ops = data.boce.filter((b) => b.serija_id === s.id).map((b) => data.operacije.find((o) => o.id === b.operacija_id)).filter((o, i, a) => o && a.indexOf(o) === i);
  return (
    <Sheet open onClose={onClose} title={<span className="flex items-center gap-2"><Dot c={v?.boja || "#999"} size={14} />{vinoIme(v)} · {fmtIme(Number(s.format))}</span>}>
      <div className="grid grid-cols-2 gap-2 mb-4">
        <div className="rounded-2xl bg-panel px-4 py-3"><div className="font-cond font-bold text-[28px] leading-none tabular">{num(st.odl, 0)}</div><div className="text-mute text-sm mt-1">{tr("odležava")}</div></div>
        <div className="rounded-2xl bg-panel px-4 py-3"><div className="font-cond font-bold text-[28px] leading-none tabular">{num(st.prod, 0)}</div><div className="text-mute text-sm mt-1">{tr("u prodaji")}</div></div>
      </div>
      {!ured ? (
        <dl className="rounded-2xl border border-line px-4 py-1 mb-4">
          {([["Punjeno", s.datum_punjenja ? `${fd(s.datum_punjenja)} (${starost(s.datum_punjenja)})` : null], ["Planirani izlazak", s.izlazak ? fd(s.izlazak) : null], ["Mjesto", s.mjesto], ["Napomena", s.napomena]] as [string, any][]).filter(([, x]) => x).map(([l, x]) => (
            <div key={l} className="grid grid-cols-[130px_1fr] gap-3 py-2 border-b border-line last:border-b-0"><dt className="text-mute text-[14px]">{l}</dt><dd className="text-[15px]">{x}</dd></div>
          ))}
          <div className="py-2"><button className="underline text-[14px] font-semibold" onClick={() => setUred(true)}>{tr("Uredi datum, mjesto i izlazak")}</button></div>
        </dl>
      ) : (
        <div className="rounded-2xl border border-line p-3 mb-4">
          <Field label={tr("Datum punjenja")} htmlFor="sd"><Input id="sd" type="date" value={f.datum} max={today()} onChange={(e) => setF({ ...f, datum: e.target.value })} /></Field>
          <Field label={tr("Planirani izlazak")} htmlFor="si"><Input id="si" type="date" value={f.izlazak} onChange={(e) => setF({ ...f, izlazak: e.target.value })} /></Field>
          <Field label={tr("Mjesto")} htmlFor="sm"><Input id="sm" value={f.mjesto} onChange={(e) => setF({ ...f, mjesto: e.target.value })} /></Field>
          <Field label={tr("Napomena")} htmlFor="sn"><Textarea id="sn" rows={2} value={f.napomena} onChange={(e) => setF({ ...f, napomena: e.target.value })} /></Field>
          <div className="flex gap-2"><Btn kind="ghost" className="flex-1" onClick={() => setUred(false)}>{tr("Odustani")}</Btn><Btn className="flex-1" onClick={spremi}>{tr("Spremi")}</Btn></div>
        </div>
      )}
      {st.odl > 0 && (
        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 mb-4">
          <div className="font-bold text-emerald-950 mb-2">{tr("Pusti u prodaju")}</div>
          <Field label={tr("Koliko boca?")} htmlFor="pn"><NumInput id="pn" value={n} onChange={setN} unit="boca" /></Field>
          {err && <Notice tone="error">{err}</Notice>}
          <Btn className="w-full" onClick={pusti}>{kol > 0 ? `Pusti ${num(kol)} boca u prodaju` : tr("Pusti u prodaju")}</Btn>
        </div>
      )}
      {ops.length > 0 && (
        <>
          <div className="font-bold mb-1">{tr("Povijest")}</div>
          <ul className="text-[14px]">
            {ops.map((o) => <li key={o!.id} className={`py-1.5 border-b border-line ${o!.ponistena_s ? "line-through text-mute" : ""}`}>{fd(o!.datum)} · {o!.opis}</li>)}
          </ul>
        </>
      )}
    </Sheet>
  );
}

/* ---------- ambalaža ---------- */

export function MaterijalSheet({ id, onClose }: { id?: string; onClose: () => void }) {
  const { data, save, open } = useStore();
  const m = id ? data.materijal.find((x) => x.id === id) : undefined;
  const stanje = m ? materijalStanje(data).get(m.id) || 0 : 0;
  const [ured, setUred] = useState(!m);
  const [f, setF] = useState({ naziv: m?.naziv || "", vrsta: m?.vrsta || "boca", format: m?.format != null ? Number(m.format) : 0.75, bpk: String(m?.boca_po_komadu || (m?.vrsta === "karton" ? 6 : 1)), min: m?.min_zaliha != null ? String(m.min_zaliha) : "", nap: m?.napomena || "" });
  const [inv, setInv] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const kretanja = m ? data.materijalKretanja.filter((k) => k.materijal_id === m.id && !k.obrisano).slice(0, 30) : [];
  const spremi = async () => {
    setErr(null);
    if (!f.naziv.trim()) return setErr("Upiši naziv, npr. „Boca 0,75 L bordo”.");
    const row = { naziv: f.naziv.trim(), vrsta: f.vrsta, format: f.vrsta === "boca" || f.vrsta === "karton" ? f.format : null, boca_po_komadu: f.vrsta === "karton" ? Math.max(1, parseNum(f.bpk) || 6) : 1, min_zaliha: f.min ? parseNum(f.min) : null, napomena: f.nap.trim() || null };
    const r = await save("podrum_materijal", row, m?.id, m ? tr("Spremljeno.") : tr("Dodano. Upiši nabavu ili trenutno stanje."));
    if (r) { if (m) setUred(false); else open({ kind: "materijal", id: r.id }); }
  };
  const ispravi = async () => {
    const x = parseNum(inv);
    if (x == null || !m) return;
    const raz = x - stanje;
    if (!raz) return setInv("");
    const r = await save("podrum_materijal_kretanja", { materijal_id: m.id, kolicina: raz, razlog: "ispravak", datum: today(), napomena: `Prebrojano: ${num(x, 0)}` }, undefined, `Stanje je sad ${num(x, 0)}.`);
    if (r) setInv("");
  };
  const obrisi = async (kid: string) => { await save("podrum_materijal_kretanja", { obrisano: true }, kid, "Obrisano."); };
  return (
    <Sheet open onClose={onClose} title={m ? m.naziv : tr("Nova ambalaža")}>
      {m && !ured && (
        <>
          <div className="rounded-2xl bg-panel px-4 py-3 mb-4 flex items-end gap-3">
            {upisanoStanje(data).has(m.id) ? <div className="flex-1"><div className={`font-cond font-bold text-[32px] leading-none tabular ${stanje < 0 ? "text-red-700" : ""}`}>{num(stanje, 0)}</div><div className="text-mute text-sm mt-1">{tr("na zalihi")}{m.min_zaliha != null ? ` · najmanje ${num(Number(m.min_zaliha), 0)}` : ""}</div></div> : <div className="flex-1 text-[14.5px]"><b>{tr("Stanje nije upisano.")}</b><div className="text-mute text-[13.5px]">{tr("Upiši inventuru ispod ili nabavu.")}</div></div>}
            <Btn className="!min-h-11" onClick={() => open({ kind: "nabava", materijal: m.id })}><Icon n="kamion" size={18} />{tr("Nabava")}</Btn>
          </div>
          <div className="rounded-2xl border border-line p-3 mb-4">
            <div className="font-bold mb-1">{tr("Inventura")}</div>
            <p className="text-[13.5px] text-mute mb-2">{tr("Prebroji koliko stvarno imaš. Razlika se upiše kao ispravak.")}</p>
            <div className="flex gap-2"><div className="flex-1"><NumInput id="inv" value={inv} onChange={setInv} unit="kom" placeholder={num(stanje, 0)} /></div><Btn kind="ghost" onClick={ispravi} disabled={!inv}>{tr("Ispravi")}</Btn></div>
          </div>
          <div className="flex items-center mb-1"><b className="flex-1">{tr("Kretanje")}</b><button className="underline text-[14px]" onClick={() => setUred(true)}>{tr("Uredi vrstu")}</button></div>
          {kretanja.length ? (
            <ul className="text-[14px] mb-2">
              {kretanja.map((k) => (
                <li key={k.id} className="flex items-center gap-2 py-2 border-b border-line">
                  <span className="text-mute w-[74px] shrink-0">{fd(k.datum).replace(/ \d{4}\.$/, "")}</span>
                  <span className="flex-1 min-w-0 truncate">{RAZLOG[k.razlog] || k.razlog}{k.dobavljac ? ` · ${k.dobavljac}` : ""}{k.cijena ? ` · ${eur(Number(k.cijena))}/kom` : ""}{k.napomena ? ` · ${k.napomena}` : ""}</span>
                  <span className={`font-semibold tabular ${k.kolicina < 0 ? "text-red-700" : "text-emerald-800"}`}>{k.kolicina > 0 ? "+" : ""}{num(k.kolicina, 0)}</span>
                  {!k.operacija_id && <button aria-label={tr("Obriši upis")} onClick={() => obrisi(k.id)} className="text-mute hover:text-red-700 px-1"><Icon n="x" size={15} /></button>}
                </li>
              ))}
            </ul>
          ) : <p className="text-mute text-[14px] mb-3">{tr("Još nema upisa.")}</p>}
          <p className="text-[12.5px] text-mute">{tr("Skidanje kod punjenja poništava se zajedno s punjenjem u Dnevniku.")}</p>
        </>
      )}
      {ured && (
        <>
          <Field label={tr("Naziv")} htmlFor="mn"><Input id="mn" value={f.naziv} onChange={(e) => setF({ ...f, naziv: e.target.value })} placeholder={tr("npr. Boca 0,75 L bordo, Čep prirodni 45 mm")} /></Field>
          <Field label={tr("Vrsta")}><Select value={f.vrsta} onChange={(e) => setF({ ...f, vrsta: e.target.value as any })}>{VRSTE.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select></Field>
          {(f.vrsta === "boca" || f.vrsta === "karton") && <FormatPicker value={f.format} onChange={(x) => setF({ ...f, format: x })} />}
          {f.vrsta === "karton" && <Field label={tr("Koliko boca stane u karton?")} htmlFor="mb"><NumInput id="mb" value={f.bpk} onChange={(x) => setF({ ...f, bpk: x })} unit="boca" /></Field>}
          <Field label={tr("Najmanja zaliha (nije obavezno)")} help={tr("Kad padne ispod, javi se upozorenje na Pregledu.")} htmlFor="mmin"><NumInput id="mmin" value={f.min} onChange={(x) => setF({ ...f, min: x })} unit="kom" /></Field>
          <Field label={tr("Napomena")} htmlFor="mnap"><Input id="mnap" value={f.nap} onChange={(e) => setF({ ...f, nap: e.target.value })} placeholder={tr("dobavljač, šifra artikla…")} /></Field>
          {err && <Notice tone="error">{err}</Notice>}
          <div className="flex gap-2">
            {m && <Btn kind="ghost" className="flex-1" onClick={() => setUred(false)}>{tr("Odustani")}</Btn>}
            <Btn className="flex-1" onClick={spremi}>{m ? tr("Spremi") : tr("Dodaj")}</Btn>
          </div>
          {m && <button className="w-full mt-4 text-[14px] text-mute underline" onClick={async () => { await save("podrum_materijal", { aktivan: false }, m.id, "Maknuto s popisa."); onClose(); }}>{tr("Više ne koristim, makni s popisa")}</button>}
        </>
      )}
    </Sheet>
  );
}

export function NabavaSheet({ materijal, onClose }: { materijal?: string; onClose: () => void }) {
  const { data, reload, setToast } = useStore();
  const akt = data.materijal.filter((m) => m.aktivan);
  const [stavke, setStavke] = useState<{ id: string; n: string; c: string }[]>(() => [{ id: materijal || akt[0]?.id || "", n: "", c: "" }]);
  const [dob, setDob] = useState("");
  const [dat, setDat] = useState(today());
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const dobavljaci = [...new Set(data.materijalKretanja.map((k) => k.dobavljac).filter(Boolean))] as string[];
  const ok = stavke.filter((s) => s.id && (parseNum(s.n) || 0) > 0);
  const spremi = async () => {
    setErr(null);
    if (!ok.length) return setErr("Upiši barem jednu stavku s količinom.");
    setBusy(true);
    const { error } = await sb.from("podrum_materijal_kretanja").insert(ok.map((s) => ({ vinarija_id: data.vinarija.id, materijal_id: s.id, kolicina: parseNum(s.n), cijena: parseNum(s.c), razlog: "nabava", datum: dat, dobavljac: dob.trim() || null })));
    setBusy(false);
    if (error) return setErr("Ne mogu spremiti nabavu.");
    await reload();
    setToast({ text: `Nabava upisana: ${mn(ok.length, ["stavka", "stavke", "stavki"])}.` });
    onClose();
  };
  if (!akt.length) return <Sheet open onClose={onClose} title={tr("Nabava ambalaže")}><Notice>Prvo dodaj vrste ambalaže (Skladište → Ambalaža → Nova vrsta).</Notice></Sheet>;
  return (
    <Sheet open onClose={onClose} title={tr("Nabava ambalaže")}>
      <Field label={tr("Dobavljač (nije obavezno)")} htmlFor="nd"><Input id="nd" list="nd-l" value={dob} onChange={(e) => setDob(e.target.value)} /><datalist id="nd-l">{dobavljaci.map((d) => <option key={d} value={d} />)}</datalist></Field>
      <Field label={tr("Datum")} htmlFor="ndt"><Input id="ndt" type="date" value={dat} max={today()} onChange={(e) => setDat(e.target.value)} /></Field>
      <div className="space-y-2 mb-3">
        {stavke.map((s, i) => (
          <div key={i} className="rounded-xl border border-line p-2.5">
            <Select aria-label={tr("Što")} value={s.id} onChange={(e) => setStavke(stavke.map((x, j) => (j === i ? { ...x, id: e.target.value } : x)))}>{akt.map((m) => <option key={m.id} value={m.id}>{m.naziv}</option>)}</Select>
            <div className="grid grid-cols-2 gap-2 mt-2">
              <NumInput id={`nn${i}`} value={s.n} onChange={(x) => setStavke(stavke.map((y, j) => (j === i ? { ...y, n: x } : y)))} unit="kom" placeholder={tr("količina")} />
              <NumInput id={`nc${i}`} value={s.c} onChange={(x) => setStavke(stavke.map((y, j) => (j === i ? { ...y, c: x } : y)))} unit={valuta() + "/kom"} placeholder={tr("cijena")} />
            </div>
          </div>
        ))}
        <button className="underline text-[14px] font-semibold" onClick={() => setStavke([...stavke, { id: akt.find((m) => !stavke.some((s) => s.id === m.id))?.id || akt[0].id, n: "", c: "" }])}>{tr("+ Još jedna stavka")}</button>
      </div>
      {ok.some((s) => parseNum(s.c)) && <Summary>{tr("Ukupno")}{" "}{eur(ok.reduce((x, s) => x + (parseNum(s.n) || 0) * (parseNum(s.c) || 0), 0))}</Summary>}
      {err && <Notice tone="error">{err}</Notice>}
      <Btn className="w-full" disabled={busy} onClick={spremi}>{busy ? tr("Spremam…") : tr("Spremi nabavu")}</Btn>
    </Sheet>
  );
}

/* ---------- odabir ambalaže kod punjenja ---------- */

export type AmbStavka = { materijal: string; kolicina: number };

export function useAmbalaza(fmt: number, boca: number) {
  const { data } = useStore();
  const st = materijalStanje(data);
  const up = upisanoStanje(data);
  const akt = data.materijal.filter((m) => m.aktivan);
  const kljuc = `amb:${fmt}`;
  const zadano = useMemo(() => {
    const spremljeno = ls(kljuc, "");
    if (spremljeno) return new Set(spremljeno.split(",").filter((id) => akt.some((m) => m.id === id)));
    const s = new Set<string>();
    const prvi = (f: (m: Materijal) => boolean) => { const x = akt.find(f); if (x) s.add(x.id); };
    prvi((m) => m.vrsta === "boca" && Number(m.format) === fmt);
    prvi((m) => m.vrsta === "cep");
    prvi((m) => m.vrsta === "kapica");
    akt.filter((m) => m.vrsta === "etiketa").forEach((m) => s.add(m.id));
    prvi((m) => m.vrsta === "karton" && (m.format == null || Number(m.format) === fmt));
    return s;
  }, [kljuc, akt.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const [odabrano, setOdabrano] = useState<Set<string>>(zadano);
  useEffect(() => setOdabrano(zadano), [zadano]);
  const kol = (m: Materijal) => Math.ceil(boca / Math.max(1, Number(m.boca_po_komadu) || 1));
  const relevantno = akt.filter((m) => !((m.vrsta === "boca" || m.vrsta === "karton") && m.format != null && Number(m.format) !== fmt));
  const stavke: AmbStavka[] = boca > 0 ? relevantno.filter((m) => odabrano.has(m.id)).map((m) => ({ materijal: m.id, kolicina: -kol(m) })) : [];
  const zapamti = () => lsSet(kljuc, [...odabrano].join(","));
  const ui = !akt.length ? null : (
    <details className="rounded-2xl border border-line mb-4 group">
      <summary className="list-none cursor-pointer px-4 py-3 flex items-center gap-2">
        <Icon n="boca" size={18} />
        <span className="flex-1"><b>{tr("Ambalaža")}</b> <span className="text-mute text-[14px]">{stavke.length ? `skida se ${stavke.length} ${stavke.length === 1 ? "stavka" : "stavke"}` : "ništa se ne skida"}</span></span>
        <span aria-hidden className="text-mute text-[20px] leading-none transition group-open:rotate-90">›</span>
      </summary>
      <div className="px-4 pb-3">
        {relevantno.map((m) => {
          const ima = st.get(m.id) || 0;
          const treba = kol(m);
          const on = odabrano.has(m.id);
          return (
            <label key={m.id} className="flex items-center gap-3 py-2 border-t border-line cursor-pointer">
              <input type="checkbox" className="w-5 h-5 accent-[var(--color-wine,#7d1631)]" checked={on} onChange={() => { const s = new Set(odabrano); if (on) s.delete(m.id); else s.add(m.id); setOdabrano(s); }} />
              <span className="flex-1 min-w-0"><span className="block truncate">{m.naziv}</span>{up.has(m.id) ? <span className={`text-[12.5px] ${on && boca > 0 && ima < treba ? "text-red-700" : "text-mute"}`}>{tr("na zalihi")}{" "}{num(ima, 0)}{on && boca > 0 && ima < treba ? ", nema dovoljno" : ""}</span> : <span className="text-[12.5px] text-mute">{tr("stanje još nije upisano")}</span>}</span>
              {on && boca > 0 && <span className="font-semibold tabular text-[14.5px]">−{num(treba, 0)}</span>}
            </label>
          );
        })}
        <p className="text-[12.5px] text-mute mt-1">{tr("Izbor se pamti za ovaj format boce.")}</p>
      </div>
    </details>
  );
  return { stavke, ui, zapamti, fali: stavke.filter((s) => up.has(s.materijal) && (st.get(s.materijal) || 0) < -s.kolicina).length };
}

export type { Serija };

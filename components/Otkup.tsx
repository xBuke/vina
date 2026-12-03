"use client";
import { tr } from "@/lib/i18n";
import { useState } from "react";
import { mojeIme, useStore } from "@/lib/store";
import { eur, valuta, fd, mn, num, parseNum, today } from "@/lib/format";
import { dugovanja } from "@/lib/upozorenja";
import type { Dobavljac } from "@/lib/types";
import { Btn, Field, Input, Notice, NumInput, Select, Sheet, Textarea } from "./ui";
import Icon from "./Icon";

/** Pregled dobavljača: koliko su dovezli, koliko vrijedi, koliko je plaćeno. */
export function OtkupTab({ god }: { god: string }) {
  const { data, open } = useStore();
  const dug = dugovanja(data);
  const kup = data.berba.filter((b) => !b.obrisano && b.porijeklo === "kupljeno" && (b.datum || b.created_at).startsWith(god));
  const bezVeze = kup.filter((b) => !b.dobavljac_id);
  const rows = data.dobavljaci.filter((d) => d.aktivan).map((d) => {
    const ov = kup.filter((b) => b.dobavljac_id === d.id);
    const kg = ov.reduce((s, b) => s + Number(b.kg), 0);
    const iznos = ov.reduce((s, b) => s + Number(b.kg) * Number(b.cijena_kg || 0), 0);
    const r = dug.get(d.id);
    return { d, kg, iznos, n: ov.length, saldo: r ? r.iznos - r.placeno : 0 };
  }).sort((a, b) => b.kg - a.kg);
  const ukKg = rows.reduce((s, r) => s + r.kg, 0), ukIz = rows.reduce((s, r) => s + r.iznos, 0), ukDug = rows.reduce((s, r) => s + Math.max(0, r.saldo), 0);
  return (
    <div>
      <div className="grid grid-cols-3 gap-2 mb-4">
        {[[`${num(ukKg, 0)} kg`, `kupljeno ${god}.`], [eur(ukIz), "vrijednost otkupa"], [eur(ukDug), "još za platiti"]].map(([a, b]) => (
          <div key={b} className="rounded-2xl bg-panel px-3 py-2"><div className="font-cond font-bold text-[24px] tabular leading-none">{a}</div><div className="text-[13px] text-mute mt-1">{b}</div></div>
        ))}
      </div>
      <div className="flex justify-end mb-3"><Btn kind="ghost" className="!min-h-11" onClick={() => open({ kind: "dobavljac" })}><Icon n="plus" size={18} />{tr("Novi dobavljač")}</Btn></div>
      <ul className="rounded-2xl border border-line bg-white divide-y divide-line">
        {rows.map(({ d, kg, iznos, n, saldo }) => (
          <li key={d.id}>
            <button onClick={() => open({ kind: "dobavljac", id: d.id })} className="w-full text-left px-4 py-3 hover:bg-stone-50 grid grid-cols-[1fr_auto] gap-3 items-center">
              <span className="min-w-0"><b className="block text-[16px] truncate">{d.naziv}</b><span className="text-[13.5px] text-mute">{n ? `${mn(n, ["dovoz", "dovoza", "dovoza"])} · ${num(kg, 0)} kg · ${eur(iznos)}` : `nema dovoza ${god}.`}</span></span>
              <span className={`text-right text-[14px] font-semibold ${saldo > 0.5 ? "text-amber-800" : "text-emerald-700"}`}>{saldo > 0.5 ? `duguje se ${eur(saldo)}` : n ? "plaćeno" : ""}</span>
            </button>
          </li>
        ))}
        {!rows.length && <li className="p-6 text-center text-mute">{tr("Još nema dobavljača. Dodaju se sami kad upišeš kupljeno grožđe, ili tipkom gore.")}</li>}
      </ul>
      {bezVeze.length > 0 && <p className="text-[13px] text-mute mt-2">{mn(bezVeze.length, ["dovoz kupljenog grožđa nije", "dovoza kupljenog grožđa nisu", "dovoza kupljenog grožđa nije"])} povezan s dobavljačem (upisano samo ime: {[...new Set(bezVeze.map((b) => b.dobavljac || "?"))].slice(0, 4).join(", ")}). Otvori dovoz i spremi ga ponovo da se poveže.</p>}
    </div>
  );
}

export function DobavljacSheet({ id }: { id?: string }) {
  const { data, save, close, userId } = useStore();
  const d = id ? data.dobavljaci.find((x) => x.id === id) : undefined;
  const [ured, setUred] = useState(!d);
  const [f, setF] = useState({ naziv: d?.naziv || "", oib: d?.oib || "", adresa: d?.adresa || "", iban: d?.iban || "", telefon: d?.telefon || "", napomena: d?.napomena || "" });
  const [isp, setIsp] = useState({ iznos: "", datum: today(), napomena: "" });
  const [err, setErr] = useState<string | null>(null);
  const godine = [...new Set(data.berba.filter((b) => b.dobavljac_id === id && !b.obrisano).map((b) => (b.datum || b.created_at).slice(0, 4)))].sort().reverse();
  const [god, setGod] = useState(godine[0] || String(new Date().getFullYear()));
  const dovozi = data.berba.filter((b) => !b.obrisano && b.dobavljac_id === id && (b.datum || b.created_at).startsWith(god)).sort((a, b) => (a.datum || "").localeCompare(b.datum || ""));
  const isplate = data.isplate.filter((i) => !i.obrisano && i.dobavljac_id === id);
  const r = id ? dugovanja(data).get(id) : undefined;
  const saldo = r ? r.iznos - r.placeno : 0;

  const spremi = async () => {
    if (!f.naziv.trim()) return setErr("Upiši ime ili naziv.");
    const row = { naziv: f.naziv.trim(), oib: f.oib.trim() || null, adresa: f.adresa.trim() || null, iban: f.iban.replace(/\s/g, "").toUpperCase() || null, telefon: f.telefon.trim() || null, napomena: f.napomena.trim() || null };
    const res = await save("podrum_dobavljaci", row, d?.id, "Dobavljač spremljen.");
    if (res) { if (!d) close(); else setUred(false); }
  };
  const isplati = async () => {
    const iznos = parseNum(isp.iznos);
    if (!iznos || iznos <= 0) return setErr("Upiši iznos isplate.");
    const res = await save("podrum_isplate", { dobavljac_id: id, iznos, datum: isp.datum, napomena: isp.napomena.trim() || null, ime: mojeIme(data, userId) }, undefined, `Isplata ${eur(iznos)} upisana.`);
    if (res) setIsp({ iznos: "", datum: today(), napomena: "" });
  };

  const potvrda = () => {
    if (!d) return;
    const w = window.open("", "_blank");
    if (!w) return;
    const kg = dovozi.reduce((s, b) => s + Number(b.kg), 0), iz = dovozi.reduce((s, b) => s + Number(b.kg) * Number(b.cijena_kg || 0), 0);
    w.document.write(`<!doctype html><html lang="hr"><head><meta charset="utf-8"><title>Otkupni list ${d.naziv} ${god}</title><style>body{font:13px/1.45 Arial,sans-serif;margin:32px;color:#111;max-width:800px}h1{font-size:20px;margin:0}table{border-collapse:collapse;width:100%;margin:14px 0}th,td{border:1px solid #999;padding:5px 7px;text-align:left}th{background:#eee}td.r,th.r{text-align:right}.g{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin:16px 0}.box{border:1px solid #bbb;padding:10px;border-radius:6px}.pot{margin-top:48px;display:grid;grid-template-columns:1fr 1fr;gap:40px}.pot div{border-top:1px solid #333;padding-top:4px;text-align:center}@media print{button{display:none}}</style></head><body>
<button onclick="print()" style="float:right;padding:8px 14px">Ispiši</button>
<h1>Otkupni list za grožđe, berba ${god}.</h1>
<div class="g"><div class="box"><b>Kupac</b><br>${data.vinarija.naziv}</div><div class="box"><b>Prodavatelj (dobavljač)</b><br>${d.naziv}${d.oib ? `<br>OIB: ${d.oib}` : ""}${d.adresa ? `<br>${d.adresa}` : ""}${d.iban ? `<br>IBAN: ${d.iban}` : ""}</div></div>
<table><thead><tr><th>Datum</th><th>Sorta</th><th class="r">Količina (kg)</th><th class="r">Šećer (°Babo)</th><th class="r">Cijena (${valuta()}/kg)</th><th class="r">Iznos (${valuta()})</th></tr></thead><tbody>
${dovozi.map((b) => `<tr><td>${fd(b.datum)}</td><td>${b.sorta || ""}</td><td class="r">${num(Number(b.kg), 0)}</td><td class="r">${b.babo != null ? num(Number(b.babo)) : ""}</td><td class="r">${b.cijena_kg != null ? num(Number(b.cijena_kg), 2) : ""}</td><td class="r">${num(Number(b.kg) * Number(b.cijena_kg || 0), 2)}</td></tr>`).join("")}
<tr><th colspan="2">Ukupno</th><th class="r">${num(kg, 0)}</th><th></th><th></th><th class="r">${num(iz, 2)}</th></tr></tbody></table>
${isplate.length ? `<p><b>Isplaćeno:</b> ${isplate.map((i) => `${fd(i.datum)} ${eur(Number(i.iznos))}`).join(", ")}</p>` : ""}
<p><b>Preostalo za isplatu:</b> ${eur(Math.max(0, saldo))}</p>
<div class="pot"><div>Prodavatelj</div><div>Kupac</div></div>
<p style="margin-top:24px;color:#666;font-size:11px">Izrađeno ${new Date().toLocaleString("hr-HR")} u aplikaciji Podrum.</p></body></html>`);
    w.document.close();
  };

  return (
    <Sheet open onClose={close} title={d ? d.naziv : tr("Novi dobavljač")}>
      {ured ? (
        <>
          <Field label={tr("Ime i prezime ili naziv OPG-a")} htmlFor="dn"><Input id="dn" value={f.naziv} onChange={(e) => setF({ ...f, naziv: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={tr("OIB")} htmlFor="do"><Input id="do" inputMode="numeric" value={f.oib} onChange={(e) => setF({ ...f, oib: e.target.value })} /></Field>
            <Field label={tr("Telefon")} htmlFor="dt"><Input id="dt" type="tel" value={f.telefon} onChange={(e) => setF({ ...f, telefon: e.target.value })} /></Field>
          </div>
          <Field label={tr("Adresa")} htmlFor="da"><Input id="da" value={f.adresa} onChange={(e) => setF({ ...f, adresa: e.target.value })} /></Field>
          <Field label={tr("IBAN (za isplatu)")} htmlFor="di"><Input id="di" value={f.iban} onChange={(e) => setF({ ...f, iban: e.target.value })} placeholder={tr("HR…")} /></Field>
          <Field label={tr("Napomena")} htmlFor="dnp"><Textarea id="dnp" value={f.napomena} onChange={(e) => setF({ ...f, napomena: e.target.value })} /></Field>
          {err && <Notice tone="error">{err}</Notice>}
          <Btn className="w-full mb-2" onClick={spremi}>{tr("Spremi")}</Btn>
          {d && <Btn kind="ghost" className="w-full" onClick={() => setUred(false)}>{tr("Odustani")}</Btn>}
        </>
      ) : d && (
        <>
          <div className="grid grid-cols-3 gap-2 mb-4">
            <div className="rounded-xl bg-panel px-3 py-2"><div className="font-cond font-bold text-[22px] tabular">{num(r?.kg || 0, 0)}</div><div className="text-[12px] text-mute">{tr("kg ukupno")}</div></div>
            <div className="rounded-xl bg-panel px-3 py-2"><div className="font-cond font-bold text-[22px] tabular">{eur(r?.iznos || 0)}</div><div className="text-[12px] text-mute">{tr("vrijednost")}</div></div>
            <div className={`rounded-xl px-3 py-2 ${saldo > 0.5 ? "bg-amber-50" : "bg-emerald-50"}`}><div className="font-cond font-bold text-[22px] tabular">{eur(Math.max(0, saldo))}</div><div className="text-[12px] text-mute">{tr("za platiti")}</div></div>
          </div>
          <div className="text-[14.5px] text-mute mb-4">{[d.oib && `OIB ${d.oib}`, d.telefon, d.adresa, d.iban].filter(Boolean).join(" · ") || tr("Nema upisanih podataka.")} <button onClick={() => setUred(true)} className="text-wine font-semibold underline underline-offset-2">{tr("Uredi")}</button></div>
          <div className="flex items-center gap-2 mb-2">
            <b className="flex-1">{tr("Dovozi")}</b>
            {godine.length > 1 && <Select value={god} onChange={(e) => setGod(e.target.value)} className="!w-auto !min-h-10">{godine.map((g) => <option key={g}>{g}</option>)}</Select>}
            <Btn kind="ghost" className="!min-h-10 !px-3 !text-[15px]" onClick={potvrda} disabled={!dovozi.length}><Icon n="ispis" size={17} />{tr("Otkupni list")}</Btn>
          </div>
          <ul className="rounded-xl border border-line divide-y divide-line mb-4 text-[14.5px]">
            {dovozi.map((b) => <li key={b.id} className="px-3 py-2 flex gap-2"><span className="flex-1">{fd(b.datum)} · {b.sorta}{b.babo != null ? ` · ${num(Number(b.babo))}°` : ""}</span><span className="tabular">{num(Number(b.kg), 0)} kg × {b.cijena_kg != null ? eur(Number(b.cijena_kg)) : "?"}</span></li>)}
            {!dovozi.length && <li className="px-3 py-2 text-mute">{tr("Nema dovoza")}{" "}{god}.</li>}
          </ul>
          <b className="block mb-2">{tr("Isplate")}</b>
          <ul className="rounded-xl border border-line divide-y divide-line mb-3 text-[14.5px]">
            {isplate.map((i) => <li key={i.id} className="px-3 py-2 flex gap-2"><span className="flex-1">{fd(i.datum)}{i.napomena ? ` · ${i.napomena}` : ""} <span className="text-mute">· {i.ime}</span></span><b className="tabular">{eur(Number(i.iznos))}</b><button onClick={() => save("podrum_isplate", { obrisano: true }, i.id, "Isplata obrisana (ostaje u Dnevniku).")} aria-label={tr("Obriši isplatu")} className="text-mute hover:text-red-700"><Icon n="x" size={16} /></button></li>)}
            {!isplate.length && <li className="px-3 py-2 text-mute">{tr("Još nema isplata.")}</li>}
          </ul>
          <div className="rounded-xl bg-panel p-3">
            <div className="font-semibold mb-2">{tr("Upiši isplatu")}</div>
            <div className="grid grid-cols-2 gap-2 mb-2">
              <NumInput value={isp.iznos} onChange={(v) => setIsp({ ...isp, iznos: v })} unit={valuta()} placeholder={saldo > 0 ? num(saldo, 2) : ""} />
              <Input type="date" value={isp.datum} onChange={(e) => setIsp({ ...isp, datum: e.target.value })} aria-label={tr("Datum isplate")} />
            </div>
            <Input value={isp.napomena} onChange={(e) => setIsp({ ...isp, napomena: e.target.value })} placeholder={tr("napomena, npr. predujam")} aria-label={tr("Napomena isplate")} className="mb-2" />
            {err && <Notice tone="error">{err}</Notice>}
            <Btn className="w-full !min-h-11" onClick={isplati}>{tr("Spremi isplatu")}</Btn>
          </div>
          <Btn kind="ghost" className="w-full mt-3" onClick={async () => { await save("podrum_dobavljaci", { aktivan: false }, d.id, "Dobavljač je arhiviran."); close(); }}>{tr("Arhiviraj dobavljača")}</Btn>
        </>
      )}
    </Sheet>
  );
}

/** Pronađi ili stvori dobavljača po imenu. */
export async function dobavljacPoImenu(ime: string, data: { dobavljaci: Dobavljac[]; vinarija: { id: string } }, sbClient: any): Promise<string | null> {
  const n = ime.trim();
  if (!n) return null;
  const d = data.dobavljaci.find((x) => x.naziv.trim().toLowerCase() === n.toLowerCase());
  if (d) return d.id;
  const { data: r, error } = await sbClient.from("podrum_dobavljaci").insert({ vinarija_id: data.vinarija.id, naziv: n }).select().single();
  return error ? null : r.id;
}

"use client";
import { tr } from "@/lib/i18n";
import { useState } from "react";
import { sb } from "@/lib/supabase";
import { bocaOdlezavanje, bocaZalihaFmt, useStore } from "@/lib/store";
import { eur, valuta, fd, fmtIme, fmtL, num, parseNum, today, vinoIme } from "@/lib/format";
import { Btn, Dot, Field, Input, Notice, NumInput, Select, Sheet, Summary } from "./ui";
import { FormatPicker, KupacPicker, resolveKupac } from "./pickers";
import UndoBtn from "./UndoBtn";

export default function ProdajaView() {
  const { data, vino, open } = useStore();
  const [kupci, setKupci] = useState(false);
  const [filt, setFilt] = useState("");
  const zf = bocaZalihaFmt(data);
  const pv = new Map<string, [number, number][]>();
  zf.forEach((n, k) => { if (n <= 0) return; const [id, f] = k.split("|"); pv.set(id, [...(pv.get(id) || []), [Number(f), n]]); });
  const stock = [...pv.entries()].map(([id, f]) => ({ v: vino(id)!, f: f.sort((a, b) => (a[0] === 0.75 ? -1 : b[0] === 0.75 ? 1 : a[0] - b[0])), ukupno: f.reduce((x, y) => x + y[1], 0) }))
    .filter((x) => x.v).sort((a, b) => vinoIme(a.v).localeCompare(vinoIme(b.v), "hr"));
  const undone = new Set(data.operacije.filter((o) => o.ponistena_s).map((o) => o.id));
  const sales = data.prodaje.filter((p) => !undone.has(p.operacija_id) && (!filt || p.kupac === filt));
  const year = String(new Date().getFullYear());
  const month = today().slice(0, 7);
  const sum = (a: typeof sales) => a.reduce((s, p) => s + p.kolicina * p.cijena, 0);
  const arhIme = (opId: string) => {
    const k = data.arhivaKretanja.find((x) => x.operacija_id === opId);
    const a = k && data.arhiva.find((x) => x.id === k.arhiva_id);
    return a ? `${a.naziv}${a.godiste ? " " + a.godiste : ""} (${fmtL(a.format)}) · iz arhive` : "";
  };
  const kupciNazivi = [...new Set(data.prodaje.map((p) => p.kupac))].sort((a, b) => a.localeCompare(b, "hr"));

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="flex-1" />
        <Btn kind="ghost" onClick={() => setKupci(true)}>{tr("Kupci")}</Btn>
      </div>
      <div className="grid grid-cols-2 gap-3 mb-6">
        <div className="rounded-2xl bg-panel px-4 py-3"><div className="font-cond font-bold text-[30px] leading-none tabular">{eur(sum(sales.filter((s) => s.datum.startsWith(month))))}</div><div className="text-mute text-sm mt-1">{tr("ovaj mjesec")}</div></div>
        <div className="rounded-2xl bg-panel px-4 py-3"><div className="font-cond font-bold text-[30px] leading-none tabular">{eur(sum(sales.filter((s) => s.datum.startsWith(year))))}</div><div className="text-mute text-sm mt-1">{tr("ova godina")}</div></div>
      </div>

      <h2 className="text-xl font-bold mb-1">{tr("Boce na zalihi")}</h2>
      {stock.length > 0 && <p className="text-mute text-[15px] mb-2">{tr("Ukupno")}{" "}{num(stock.reduce((x, r) => x + r.ukupno, 0), 0)}{" "}{tr("boca. Dio boca možeš prebaciti u arhivu.")}</p>}
      {bocaOdlezavanje(data) > 0 && <p className="text-[15px] mb-2 rounded-xl bg-panel px-3 py-2">{tr("Još")}{" "}<b>{num(bocaOdlezavanje(data), 0)}{" "}{tr("boca")}</b>{" "}{tr("odležava i nije u prodaji. Vidi ih u")}{" "}<a href="#skladiste" className="underline font-semibold">{tr("Skladištu")}</a>.</p>}
      {stock.length ? (
        <div className="grid md:grid-cols-2 gap-2 mb-6">
          {stock.map(({ v, f }) => (
            <div key={v.id} className="rounded-2xl border border-line p-3">
              <div className="flex items-center gap-2 mb-2"><Dot c={v.boja} size={16} /><span className="font-bold text-[17px]">{vinoIme(v)}</span></div>
              {f.map(([fm, n]) => (
                <div key={fm} className="flex items-center gap-2 py-1.5 border-t border-line">
                  <div className="flex-1 min-w-0"><span className="font-cond font-bold text-[20px] tabular">{num(n, 0)}</span> <span className="text-mute text-[15px]">× {fmtIme(fm)}</span></div>
                  <Btn kind="ghost" className="shrink-0 !min-h-10 !px-3 !text-[15px]" onClick={() => open({ kind: "arhiva-nova", vino: v.id, format: fm })}>{tr("U arhivu")}</Btn>
                  <Btn className="shrink-0 !min-h-10 !px-3 !text-[15px]" onClick={() => open({ kind: "prodaja-boca", vino: v.id, format: fm })}>{tr("Prodaj")}</Btn>
                </div>
              ))}
            </div>
          ))}
        </div>
      ) : <Notice>Još nema boca na zalihi. Boce se dodaju kad u Podrumu otvoriš tank i odabereš „Napuni boce”, a boce koje već imaš upišeš u Skladištu („Unesi postojeće boce”).</Notice>}

      <div className="flex flex-wrap items-center gap-3 mb-2">
        <h2 className="text-xl font-bold flex-1">{tr("Izlazi")}</h2>
        {kupciNazivi.length > 1 && <Select value={filt} onChange={(e) => setFilt(e.target.value)} className="!w-auto" aria-label={tr("Kupac")}><option value="">{tr("Svi kupci")}</option>{kupciNazivi.map((k) => <option key={k}>{k}</option>)}</Select>}
      </div>
      {sales.length ? (
        <div className="overflow-x-auto">
          <table className="w-full text-[15px]">
            <thead><tr className="text-left text-sm text-mute"><th className="py-2 pr-2">{tr("Datum")}</th><th className="pr-2">{tr("Kupac i vino")}</th><th className="text-right pr-2">{tr("Količina")}</th><th className="text-right">{tr("Iznos")}</th></tr></thead>
            <tbody>
              {sales.map((s) => {
                const o = data.operacije.find((x) => x.id === s.operacija_id);
                return (
                  <tr key={s.id} className="border-t border-line align-top">
                    <td className="py-2.5 pr-2 whitespace-nowrap">{fd(s.datum)}</td>
                    <td className="py-2.5 pr-2"><div className="font-semibold">{s.kupac}</div><div className="text-sm text-mute">{arhIme(s.operacija_id) || vinoIme(vino(s.vino_id))} · {o?.ime || ""} {o?.user_id && <UndoBtn opId={s.operacija_id} className="ml-1" />}</div></td>
                    <td className="py-2.5 pr-2 text-right tabular whitespace-nowrap">{num(s.kolicina)} {s.jedinica === "L" ? "L" : "boca"}<div className="text-sm text-mute">{eur(s.cijena)}/{s.jedinica === "L" ? "L" : "boca"}</div></td>
                    <td className="py-2.5 text-right tabular font-semibold whitespace-nowrap">{eur(s.kolicina * s.cijena)}</td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot><tr className="border-t-2 border-ink"><td colSpan={3} className="py-2 font-bold">{tr("Ukupno")}{filt ? `: ${filt}` : ""}</td><td className="py-2 text-right font-bold tabular whitespace-nowrap">{eur(sum(sales))}</td></tr></tfoot>
          </table>
        </div>
      ) : <p className="text-mute">{tr("Još nema prodaja. Rinfuza se prodaje iz kartice tanka, boce ovdje.")}</p>}
      {kupci && <Kupci onClose={() => setKupci(false)} />}
    </div>
  );
}

export function ProdajBoce({ vinoId, format, onClose }: { vinoId: string; format?: number; onClose: () => void }) {
  const { data, vino, op, reload } = useStore();
  const v = vino(vinoId)!;
  const zf = bocaZalihaFmt(data);
  const dostupno = new Map<number, number>();
  zf.forEach((n, k) => { const [id, f] = k.split("|"); if (id === vinoId && n > 0) dostupno.set(Number(f), n); });
  const [fmt, setFmt] = useState<number>(format ?? (dostupno.has(0.75) ? 0.75 : [...dostupno.keys()][0] ?? 0.75));
  const stock = dostupno.get(fmt) || 0;
  const [k, setK] = useState({ id: "", novi: "" });
  const [n, setN] = useState("");
  const [c, setC] = useState("");
  const [dat, setDat] = useState(today());
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const kom = Math.round(parseNum(n) || 0), cij = parseNum(c);
  const save = async () => {
    setErr(null);
    if (kom <= 0) return setErr("Upiši broj boca.");
    if (kom > stock) return setErr(`Na zalihi je samo ${num(stock, 0)} boca od ${fmtL(fmt)}.`);
    if (cij == null) return setErr("Upiši cijenu po boci.");
    setBusy(true);
    const kr = await resolveKupac(k, data.vinarija.id, data.kupci);
    if (kr.err) { setBusy(false); return setErr(kr.err); }
    if (k.id === "__novi") await reload();
    const id = await op({
      vrsta: "prodaja_boca", opis: `Prodaja ${num(kom, 0)} boca ${fmtL(fmt)} ${vinoIme(v)}, ${kr.naziv}, ${eur(cij)}/boca`, datum: dat, vino: v.id,
      boce: [{ vino: v.id, kolicina: -kom, format: fmt }], prodaja: { kupac_id: kr.id, kupac: kr.naziv, vino: v.id, kolicina: kom, jedinica: "boca", cijena: cij },
    });
    setBusy(false);
    if (id) onClose();
  };
  return (
    <Sheet open onClose={onClose} title={<span className="inline-flex items-center gap-2"><Dot c={v.boja} />{" "}{tr("Prodaj")}{" "}{vinoIme(v)}</span>}>
      {dostupno.size > 1 || !dostupno.has(0.75) ? <FormatPicker value={fmt} onChange={setFmt} dostupno={dostupno} /> : null}
      <p className="text-mute mb-4">{tr("Na zalihi:")}{" "}{num(stock, 0)} boca od {fmtL(fmt)}.</p>
      <KupacPicker value={k} onChange={setK} />
      <div className="grid grid-cols-2 gap-3">
        <Field label={tr("Broj boca")} htmlFor="n"><NumInput id="n" value={n} onChange={setN} unit="boca" /></Field>
        <Field label={tr("Cijena po boci")} htmlFor="c"><NumInput id="c" value={c} onChange={setC} unit={valuta()} /></Field>
      </div>
      <Field label={tr("Datum")} htmlFor="d"><Input id="d" type="date" value={dat} max={today()} onChange={(e) => setDat(e.target.value)} /></Field>
      {kom > 0 && cij != null && <Summary><b>{num(kom, 0)}{" "}{tr("boca")}</b> za <b>{eur(kom * cij)}</b>{tr(". Na zalihi ostaje")}{" "}{num(stock - kom, 0)}{" "}{tr("boca.")}</Summary>}
      {err && <Notice tone="error">{err}</Notice>}
      <Btn className="w-full" disabled={busy} onClick={save}>{busy ? tr("Spremam…") : tr("Spremi prodaju")}</Btn>
    </Sheet>
  );
}

function Kupci({ onClose }: { onClose: () => void }) {
  const { data, reload, setToast } = useStore();
  const [naziv, setNaziv] = useState("");
  const [tel, setTel] = useState("");
  const add = async () => {
    if (!naziv.trim()) return;
    const { error } = await sb.from("podrum_kupci").insert({ vinarija_id: data.vinarija.id, naziv: naziv.trim(), telefon: tel.trim() || null });
    if (error) return setToast({ text: tr("Ne mogu spremiti kupca."), error: true });
    setNaziv(""); setTel(""); await reload();
  };
  const hide = async (id: string) => { await sb.from("podrum_kupci").update({ aktivan: false }).eq("id", id); await reload(); };
  const k = data.kupci.filter((x) => x.aktivan);
  return (
    <Sheet open onClose={onClose} title={tr("Stalni kupci")}>
      <p className="text-mute mb-4">{tr("Kupci s ovog popisa nude se kod svake prodaje, pa ih ne treba tipkati.")}</p>
      <div className="grid grid-cols-[1fr_auto] gap-2 mb-2"><Input value={naziv} onChange={(e) => setNaziv(e.target.value)} placeholder={tr("Ime kupca")} aria-label={tr("Ime kupca")} /><Btn onClick={add}>{tr("Dodaj")}</Btn></div>
      <Input value={tel} onChange={(e) => setTel(e.target.value)} placeholder={tr("Telefon (nije obavezno)")} aria-label={tr("Telefon")} className="mb-4" />
      <ul className="divide-y divide-line">
        {k.map((x) => <li key={x.id} className="py-2.5 flex items-center gap-2"><div className="flex-1"><div className="font-semibold">{x.naziv}</div>{x.telefon && <div className="text-sm text-mute">{x.telefon}</div>}</div><button onClick={() => hide(x.id)} className="underline text-mute text-sm">{tr("Makni")}</button></li>)}
        {!k.length && <li className="py-2 text-mute">{tr("Još nema kupaca.")}</li>}
      </ul>
    </Sheet>
  );
}

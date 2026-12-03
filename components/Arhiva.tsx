"use client";
import { tr } from "@/lib/i18n";
import { useState } from "react";
import { sb } from "@/lib/supabase";
import { arhivaStanje, bocaZalihaFmt, useStore } from "@/lib/store";
import { eur, valuta, fd, fmtIme, fmtL, kadaTekst, ls, lsSet, mn, num, OP_BOJA, OP_TIP, parseNum, prije, RAZLOG, RAZLOZI_IZLAZA, today, vinoIme } from "@/lib/format";
import type { Arhiva } from "@/lib/types";
import { Btn, Dot, Field, Harmonika, Input, Notice, NumInput, Seg, Sheet, Summary, Textarea, useOtvoreno } from "./ui";
import { FormatPicker, KupacPicker, resolveKupac } from "./pickers";
import UndoBtn from "./UndoBtn";

type Slaganje = "vino" | "godiste" | "mjesto";
const imeStavke = (a: Arhiva) => (a.godiste ? `${a.naziv} ${a.godiste}` : a.naziv);

function useArhiva() {
  const { data } = useStore();
  const stanje = arhivaStanje(data);
  const ocjene = new Map<string, { ocjena: number; datum: string }>();
  const ponistene = new Set(data.operacije.filter((o) => o.ponistena_s).map((o) => o.id));
  data.arhivaKretanja.forEach((k) => {
    if (k.ocjena == null || ponistene.has(k.operacija_id)) return;
    const o = data.operacije.find((x) => x.id === k.operacija_id);
    const d = o?.datum || "";
    const prev = ocjene.get(k.arhiva_id);
    if (!prev || d >= prev.datum) ocjene.set(k.arhiva_id, { ocjena: k.ocjena, datum: d });
  });
  return { stanje, ocjene };
}

function DateField({ v, set }: { v: string; set: (s: string) => void }) {
  return <Field label={tr("Datum")} htmlFor="dt"><Input id="dt" type="date" value={v} max={today()} onChange={(e) => set(e.target.value)} /></Field>;
}

export default function ArhivaView() {
  const { data, open, vino } = useStore();
  const { stanje, ocjene } = useArhiva();
  const [q, setQ] = useState("");
  const [sl, setSl] = useState<Slaganje>(() => ls("podrum-arhiva-slozi", "vino") as Slaganje);
  const [prazne, setPrazne] = useState(false);
  const [otv, setOtv] = useState<Record<string, boolean>>({});

  const sve = data.arhiva.filter((a) => a.aktivna);
  const qq = q.trim().toLowerCase();
  const rows = sve
    .map((a) => ({ a, n: stanje.get(a.id) || 0 }))
    .filter((r) => (prazne || r.n > 0) && (!qq || imeStavke(r.a).toLowerCase().includes(qq) || (r.a.mjesto || "").toLowerCase().includes(qq)));
  const ukupno = sve.reduce((s, a) => s + Math.max(0, stanje.get(a.id) || 0), 0);
  const vrijednost = sve.reduce((s, a) => s + Math.max(0, stanje.get(a.id) || 0) * (a.cijena || 0), 0);
  const godine = sve.filter((a) => (stanje.get(a.id) || 0) > 0 && a.godiste).map((a) => a.godiste!);
  const praznih = sve.filter((a) => !(stanje.get(a.id) || 0)).length;

  const kljuc = (a: Arhiva) => (sl === "vino" ? a.naziv : sl === "godiste" ? (a.godiste ? String(a.godiste) : tr("Bez godišta")) : a.mjesto?.trim() || tr("Bez mjesta"));
  const g = new Map<string, typeof rows>();
  rows.forEach((r) => g.set(kljuc(r.a), [...(g.get(kljuc(r.a)) || []), r]));
  const keys = [...g.keys()].sort((x, y) =>
    sl === "godiste" ? (Number(y) || 0) - (Number(x) || 0) : x.startsWith("Bez") ? 1 : y.startsWith("Bez") ? -1 : x.localeCompare(y, "hr", { numeric: true }));
  keys.forEach((k) => g.get(k)!.sort((x, y) => (sl === "vino" ? (y.a.godiste || 0) - (x.a.godiste || 0) : imeStavke(x.a).localeCompare(imeStavke(y.a), "hr")) || x.a.format - y.a.format));
  const sveOtv = keys.length > 0 && keys.every((k) => otv[sl + k] ?? (keys.length <= 3 || !!qq));

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3 mb-1">
        <div className="flex-1" />
        <Btn onClick={() => open({ kind: "arhiva-nova" })}>{tr("+ Dodaj u arhivu")}</Btn>
      </div>
      <p className="text-mute mb-4">{tr("Boce koje čuvate. Možeš ih prebaciti iz zalihe nakon punjenja ili upisati stara godišta koja već stoje u arhivi.")}</p>

      {sve.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-3 mb-4">
          {[
            [num(ukupno, 0), "boca u arhivi"],
            [String(sve.length - praznih), "vina i godišta"],
            [godine.length ? String(Math.min(...godine)) : "–", "najstarije godište"],
            [vrijednost ? eur(vrijednost) : "–", "vrijednost (po upisanim cijenama)"],
          ].map(([a, b]) => (
            <div key={b} className="rounded-2xl bg-panel px-3 py-2 md:px-4 md:py-3">
              <div className="font-cond font-bold text-[24px] md:text-[30px] leading-none tabular whitespace-nowrap">{a}</div>
              <div className="text-mute text-[13px] md:text-sm mt-1 leading-tight">{b}</div>
            </div>
          ))}
        </div>
      )}

      {sve.length > 0 ? (
        <>
          <div className="relative mb-3">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr("Traži vino, godište ili mjesto")} aria-label={tr("Traži u arhivi")}
              className="w-full rounded-xl border border-stone-300 px-4 min-h-12 text-[17px] focus:outline-2 focus:outline-wine" />
            {q && <button onClick={() => setQ("")} aria-label={tr("Očisti")} className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full hover:bg-stone-100 text-xl">×</button>}
          </div>
          <div className="text-[15px] font-semibold mb-1.5">{tr("Složi po")}</div>
          <div role="radiogroup" aria-label={tr("Složi arhivu po")} className="flex rounded-xl bg-stone-200/70 p-1 mb-2">
            {([["vino", "Vinu"], ["godiste", "Godištu"], ["mjesto", "Mjestu"]] as [Slaganje, string][]).map(([k, t]) => (
              <button key={k} role="radio" aria-checked={sl === k} onClick={() => { setSl(k); lsSet("podrum-arhiva-slozi", k); }}
                className={`flex-1 h-10 rounded-lg text-[15px] font-semibold ${sl === k ? "bg-white shadow-sm" : "text-mute"}`}>{t}</button>
            ))}
          </div>
          <div className="flex items-center gap-3 mb-2 min-h-10">
            {praznih > 0 && (
              <label className="inline-flex items-center gap-2 text-[15px]"><input type="checkbox" checked={prazne} onChange={(e) => setPrazne(e.target.checked)} className="w-5 h-5 accent-[#7a1f35]" /> Prikaži i potrošene ({praznih})</label>
            )}
            {keys.length > 1 && (
              <button onClick={() => setOtv(Object.fromEntries(keys.map((k) => [sl + k, !sveOtv])))} className="ml-auto text-[15px] font-semibold text-wine underline underline-offset-2">{sveOtv ? tr("Zatvori sve") : tr("Otvori sve")}</button>
            )}
          </div>
          {keys.map((k) => {
            const list = g.get(k)!;
            const o = otv[sl + k] ?? (keys.length <= 3 || !!qq);
            const n = list.reduce((s, r) => s + Math.max(0, r.n), 0);
            return (
              <Harmonika key={sl + k} open={o} onToggle={() => setOtv({ ...otv, [sl + k]: !o })}
                className="rounded-2xl border border-line bg-panel mb-2 overflow-hidden" headClass="px-4 py-3"
                naslov={k} meta={mn(list.length, ["stavka", "stavke", "stavki"])}
                desno={<span className="font-cond font-bold text-[19px]">{num(n, 0)}{" "}{tr("boca")}</span>}
                ispod={!o ? <span className="text-[13px] text-mute block truncate">{list.map((r) => (sl === "vino" ? r.a.godiste || "?" : imeStavke(r.a))).join(" · ")}</span> : undefined}>
                <div className="border-t border-line bg-white">
                  {list.map(({ a, n: kom }) => {
                    const v = vino(a.vino_id);
                    const oc = ocjene.get(a.id);
                    return (
                      <button key={a.id} onClick={() => open({ kind: "arhiva", id: a.id })}
                        className={`w-full text-left grid grid-cols-[1fr_auto] gap-x-3 items-center px-4 py-3 border-b border-line last:border-b-0 hover:bg-stone-50 ${kom <= 0 ? "opacity-60" : ""}`}>
                        <span className="min-w-0">
                          <span className="flex items-center gap-2 font-semibold text-[16px]">
                            {v && <Dot c={v.boja} size={11} />}
                            <span className="leading-tight">{sl === "vino" ? (a.godiste ? `Godište ${a.godiste}` : tr("Bez godišta")) : imeStavke(a)}</span>
                          </span>
                          <span className="block text-[13px] text-mute mt-0.5">
                            {[a.format !== 0.75 ? fmtIme(a.format) : "", sl !== "mjesto" ? a.mjesto || "" : "", oc ? `ocjena ${num(oc.ocjena)}` : "", a.cijena ? `${eur(a.cijena)}/boca` : ""].filter(Boolean).join(" · ") || "0,75 L"}
                          </span>
                        </span>
                        <span className="text-right">
                          <span className="font-cond font-bold text-[22px] tabular leading-none">{num(kom, 0)}</span>
                          <span className="block text-[13px] text-mute">{kom === 1 ? "boca" : kom >= 2 && kom <= 4 ? "boce" : "boca"}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </Harmonika>
            );
          })}
          {!keys.length && <p className="text-mute text-center py-8">{tr("Ništa ne odgovara pretrazi.")}</p>}
        </>
      ) : (
        <div className="rounded-2xl border border-dashed border-stone-300 p-6 text-center">
          <p className="text-lg font-semibold mb-1">{tr("Arhiva je prazna")}</p>
          <p className="text-mute mb-4">Dodaj prva arhivska vina. Mjesto (regal, polica, kutija…) upisuješ kako ti odgovara, a arhivu možeš složiti po vinu, godištu ili mjestu.</p>
          <Btn onClick={() => open({ kind: "arhiva-nova" })}>{tr("+ Dodaj u arhivu")}</Btn>
        </div>
      )}
    </div>
  );
}

/** Popis mjesta i naziva koje je vinarija već upisala, za brže tipkanje. */
function Prijedlozi({ id, values }: { id: string; values: string[] }) {
  return <datalist id={id}>{[...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b, "hr")).map((x) => <option key={x} value={x} />)}</datalist>;
}

export function ArhivaNova({ vino: vinoPre, format: fmtPre, onClose }: { vino?: string; format?: number; onClose: () => void }) {
  const { data, vino, op, reload } = useStore();
  const zf = bocaZalihaFmt(data);
  const izZalihe = [...zf.entries()].filter(([, n]) => n > 0).map(([k, n]) => { const [id, f] = k.split("|"); return { v: vino(id)!, f: Number(f), n }; }).filter((x) => x.v);
  const [nacin, setNacin] = useState<"zaliha" | "rucno">(vinoPre || izZalihe.length ? "zaliha" : "rucno");
  const [odabir, setOdabir] = useState(vinoPre ? `${vinoPre}|${fmtPre ?? 0.75}` : izZalihe[0] ? `${izZalihe[0].v.id}|${izZalihe[0].f}` : "");
  const [naziv, setNaziv] = useState("");
  const [god, setGod] = useState("");
  const [fmt, setFmt] = useState(0.75);
  const [n, setN] = useState("");
  const [mjesto, setMjesto] = useState("");
  const [cijena, setCijena] = useState("");
  const [nap, setNap] = useState("");
  const [dat, setDat] = useState(today());
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const kom = Math.round(parseNum(n) || 0);
  const sel = izZalihe.find((x) => `${x.v.id}|${x.f}` === odabir);
  const mjesta = data.arhiva.map((a) => a.mjesto || "");

  const save = async () => {
    setErr(null);
    if (kom <= 0) return setErr("Upiši koliko boca ide u arhivu.");
    let vinoId: string | null = null, ime = "", godiste: number | null = null, f = fmt;
    if (nacin === "zaliha") {
      if (!sel) return setErr("Odaberi vino sa zalihe.");
      if (kom > sel.n) return setErr(`Na zalihi je samo ${num(sel.n, 0)} boca od ${fmtL(sel.f)}.`);
      vinoId = sel.v.id; ime = sel.v.naziv; godiste = sel.v.godiste; f = sel.f;
    } else {
      ime = naziv.trim();
      if (!ime) return setErr("Upiši naziv vina.");
      godiste = god.trim() ? Math.round(parseNum(god) || 0) || null : null;
      vinoId = data.vina.find((v) => v.naziv.toLowerCase() === ime.toLowerCase() && (v.godiste ?? null) === godiste)?.id || null;
    }
    setBusy(true);
    const mj = mjesto.trim() || null;
    const cij = parseNum(cijena);
    let stavka = data.arhiva.find((a) => a.aktivna && a.naziv.toLowerCase() === ime.toLowerCase() && (a.godiste ?? null) === godiste && Number(a.format) === f && (a.mjesto || null) === mj);
    let nova = false;
    if (!stavka) {
      const { data: row, error } = await sb.from("podrum_arhiva").insert({
        vinarija_id: data.vinarija.id, vino_id: vinoId, naziv: ime, godiste, format: f, mjesto: mj, cijena: cij, napomena: nap.trim() || null,
      }).select().single();
      if (error || !row) { setBusy(false); return setErr("Ne mogu spremiti stavku arhive."); }
      stavka = row as Arhiva; nova = true;
    }
    const opis = `Arhiva: + ${num(kom, 0)} boca ${fmtL(f)} ${ime}${godiste ? " " + godiste : ""}${mj ? `, ${mj}` : ""}${nacin === "zaliha" ? " (iz zalihe)" : ""}`;
    const id = await op({
      vrsta: "arhiva_ulaz", opis, datum: dat, vino: vinoId,
      arhiva: [{ stavka: stavka.id, kolicina: kom, razlog: nacin === "zaliha" ? "iz_zalihe" : "upis" }],
      boce: nacin === "zaliha" && vinoId ? [{ vino: vinoId, kolicina: -kom, format: f }] : [],
    });
    if (!id && nova) { await sb.from("podrum_arhiva").update({ aktivna: false }).eq("id", stavka.id); await reload(); }
    setBusy(false);
    if (id) onClose();
  };

  return (
    <Sheet open onClose={onClose} title={tr("Dodaj u arhivu")}>
      <Seg value={nacin} onChange={setNacin} options={[["zaliha", "Iz zalihe boca"], ["rucno", "Stara godišta"]]} />
      {nacin === "zaliha" ? (
        izZalihe.length ? (
          <>
            <p className="text-mute mb-3">{tr("Boce se miču sa zalihe za prodaju i idu u arhivu.")}</p>
            <div className="font-semibold mb-1.5">{tr("Koje vino?")}</div>
            <div className="grid gap-2 mb-4" role="radiogroup">
              {izZalihe.map(({ v, f, n: kn }) => {
                const k = `${v.id}|${f}`;
                return (
                  <button key={k} role="radio" aria-checked={odabir === k} onClick={() => setOdabir(k)}
                    className={`flex items-center gap-3 rounded-xl border px-3 min-h-12 text-left ${odabir === k ? "border-wine bg-wine/10 ring-1 ring-wine" : "border-line bg-white"}`}>
                    <Dot c={v.boja} /> <span className="font-semibold flex-1">{vinoIme(v)} <span className="font-normal text-mute">· {fmtL(f)}</span></span>
                    <span className="text-mute tabular text-[15px]">{num(kn, 0)}{" "}{tr("na zalihi")}</span>
                  </button>
                );
              })}
            </div>
          </>
        ) : <Notice>{tr("Na zalihi nema boca. Prvo napuni boce iz tanka, ili odaberi „Stara godišta” za ručni upis.")}</Notice>
      ) : (
        <>
          <p className="text-mute mb-3">{tr("Za vina koja već stoje u arhivi. Upiši ih jednom, a dalje se samo bilježi što izlazi.")}</p>
          <div className="grid grid-cols-[1fr_110px] gap-3">
            <Field label={tr("Naziv vina")} htmlFor="an"><Input id="an" list="arh-nazivi" value={naziv} onChange={(e) => setNaziv(e.target.value)} placeholder={tr("npr. Plavac Mali")} /></Field>
            <Field label={tr("Godište")} htmlFor="ag"><NumInput id="ag" value={god} onChange={setGod} placeholder="2015" /></Field>
          </div>
          <Prijedlozi id="arh-nazivi" values={[...data.vina.map((v) => v.naziv), ...data.arhiva.map((a) => a.naziv)]} />
          <FormatPicker value={fmt} onChange={setFmt} />
        </>
      )}
      <Field label={tr("Broj boca")} htmlFor="ak"><NumInput id="ak" value={n} onChange={setN} unit="boca" /></Field>
      <Field label={tr("Mjesto (nije obavezno)")} help={tr("Kako god vi to zovete: regal, polica, kutija… Isto mjesto se kasnije nudi samo.")} htmlFor="am">
        <Input id="am" list="arh-mjesta" value={mjesto} onChange={(e) => setMjesto(e.target.value)} placeholder={tr("npr. Regal A, polica 3")} />
      </Field>
      <Prijedlozi id="arh-mjesta" values={mjesta} />
      <Field label={tr("Vrijednost po boci (nije obavezno)")} htmlFor="ac"><NumInput id="ac" value={cijena} onChange={setCijena} unit={valuta()} /></Field>
      {nacin === "rucno" && <Field label={tr("Napomena (nije obavezno)")} htmlFor="anp"><Input id="anp" value={nap} onChange={(e) => setNap(e.target.value)} placeholder={tr("npr. nagrađeno zlatom 2018.")} /></Field>}
      <DateField v={dat} set={setDat} />
      {kom > 0 && (nacin === "rucno" ? naziv.trim() : sel) && (
        <Summary>{tr("U arhivu ide")}{" "}<b>{num(kom, 0)}{" "}{tr("boca")}</b> {nacin === "zaliha" && sel ? `${vinoIme(sel.v)} (${fmtL(sel.f)})` : `${naziv.trim()} ${god} (${fmtL(fmt)})`}{mjesto.trim() ? `, ${mjesto.trim()}` : ""}.</Summary>
      )}
      {err && <Notice tone="error">{err}</Notice>}
      <Btn className="w-full" disabled={busy} onClick={save}>{busy ? tr("Spremam…") : tr("Spremi u arhivu")}</Btn>
    </Sheet>
  );
}

export function ArhivaSheet({ id }: { id: string }) {
  const { data, vino, close, open } = useStore();
  const { stanje, ocjene } = useArhiva();
  const [akcija, setAkcija] = useState<string | undefined>();
  const [povOtv, setPovOtv] = useOtvoreno("podrum-arhiva-povijest", true);
  const a = data.arhiva.find((x) => x.id === id);
  if (!a) return null;
  const n = stanje.get(a.id) || 0;
  const v = vino(a.vino_id);
  const oc = ocjene.get(a.id);
  const kr = data.arhivaKretanja.filter((k) => k.arhiva_id === a.id).map((k) => ({ k, o: data.operacije.find((o) => o.id === k.operacija_id) }))
    .sort((x, y) => (y.o?.datum || "").localeCompare(x.o?.datum || "") || (y.o?.kada || "").localeCompare(x.o?.kada || ""));
  const kusanja = kr.filter(({ k, o }) => (k.ocjena != null || (k.biljeska && k.razlog === "kusanje")) && !o?.ponistena_s);
  const gotovo = () => setAkcija(undefined);
  const title = akcija ? <button onClick={gotovo} className="text-left">‹ {imeStavke(a)}</button> : imeStavke(a);

  return (
    <Sheet open onClose={close} title={title}>
      {!akcija && (
        <>
          <div className="flex items-end gap-4 mb-3">
            <div>
              <div className="font-cond font-bold text-[44px] leading-none tabular">{num(n, 0)}</div>
              <div className="text-mute">{n === 1 ? "boca" : n >= 2 && n <= 4 ? "boce" : "boca"} od {fmtIme(a.format)}</div>
            </div>
            {a.cijena ? <div className="ml-auto text-right"><div className="font-cond font-bold text-[24px] tabular">{eur(n * a.cijena)}</div><div className="text-mute text-sm">{eur(a.cijena)}{tr("/boca")}</div></div> : null}
          </div>
          <dl className="rounded-2xl bg-panel px-4 py-1 mb-4">
            {([
              ["Mjesto", a.mjesto || <span className="text-mute">{tr("nije upisano")}</span>],
              ["Vino", v ? <button onClick={() => open({ kind: "vino", id: v.id })} className="inline-flex items-center gap-1.5 font-semibold underline underline-offset-2"><Dot c={v.boja} size={11} />{vinoIme(v)}</button> : <span className="text-mute">{tr("staro godište, upisano ručno")}</span>],
              ["Zadnja ocjena", oc ? <span><b>{num(oc.ocjena)}</b> <span className="text-mute">· {fd(oc.datum)} · {prije(oc.datum)}</span></span> : <span className="text-mute">{tr("još nije kušano")}</span>],
              ...(a.napomena ? [["Napomena", a.napomena] as [string, React.ReactNode]] : []),
            ] as [string, React.ReactNode][]).map(([l, x]) => (
              <div key={l} className="grid grid-cols-[110px_1fr] gap-x-3 py-2 border-b border-line last:border-b-0">
                <dt className="text-mute text-[14px] pt-0.5">{l}</dt><dd className="text-[15px] min-w-0">{x}</dd>
              </div>
            ))}
          </dl>

          <p className="font-bold text-lg mb-2">{tr("Što želiš napraviti?")}</p>
          <div className="grid grid-cols-2 gap-2 mb-4">
            {([
              ["izvadi", "Izvadi boce", "prodaja, poklon, natjecanje…", n > 0],
              ["kusanje", "Upiši kušanje", "ocjena i bilješke", true],
              ["dodaj", "Dodaj boce", "iz zalihe ili ručno", true],
              ["uredi", "Uredi", "mjesto, vrijednost, stanje", true],
            ] as [string, string, string, boolean][]).filter((x) => x[3]).map(([k, l, d], i) => (
              <button key={k} onClick={() => setAkcija(k)} className={`text-left rounded-2xl border px-3.5 py-2.5 min-h-14 ${i === 0 ? "bg-wine text-white border-wine" : "bg-white border-line hover:bg-stone-50"}`}>
                <div className="font-bold text-[16px] leading-tight">{l}</div>
                <div className={`text-[13px] leading-snug ${i === 0 ? "text-white/80" : "text-mute"}`}>{d}</div>
              </button>
            ))}
          </div>

          {kusanja.length > 0 && (
            <div className="rounded-2xl border border-line mb-3 px-4 py-3">
              <div className="font-bold text-[17px] mb-1">{tr("Kušanja")}</div>
              <ul className="divide-y divide-line">
                {kusanja.map(({ k, o }) => (
                  <li key={k.id} className="py-2">
                    <div className="flex items-baseline gap-2">{k.ocjena != null && <b className="font-cond text-[20px] tabular">{num(k.ocjena)}</b>}<span className="text-[13px] text-mute">{fd(o?.datum)} · {o?.ime || "?"}</span></div>
                    {k.biljeska && <p className="text-[15px] leading-snug">{k.biljeska}</p>}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="rounded-2xl border border-line mb-3">
            <Harmonika open={povOtv} onToggle={() => setPovOtv(!povOtv)} naslov={tr("Ulazi i izlazi")} meta={mn(kr.length, ["unos", "unosa", "unosa"])}>
              <ul className="divide-y divide-line px-4 pb-2">
                {kr.map(({ k, o }) => (
                  <li key={k.id} className={`py-2.5 ${o?.ponistena_s ? "opacity-50" : ""}`}>
                    <div className="flex items-center gap-2">
                      <span className={`rounded-md px-1.5 py-0.5 text-[12px] font-semibold ${OP_BOJA[o?.vrsta || ""] || "bg-stone-100 text-stone-800"}`}>{OP_TIP[o?.vrsta || ""] || RAZLOG[k.razlog] || k.razlog}</span>
                      <span className={`font-bold tabular ${k.kolicina > 0 ? "text-emerald-700" : k.kolicina < 0 ? "text-red-700" : "text-mute"} ${o?.ponistena_s ? "line-through" : ""}`}>{k.kolicina > 0 ? "+" : ""}{num(k.kolicina, 0)}</span>
                      <span className="text-[14px]">{RAZLOG[k.razlog] || k.razlog}</span>
                      <span className="ml-auto text-[13px] text-mute">{fd(o?.datum)}</span>
                    </div>
                    {o && <div className="text-[13px] text-mute mt-0.5 flex items-center gap-2 flex-wrap">{o.ime || "?"} · upisano {kadaTekst(o.kada)}{o.ponistena_s && " · poništeno"}
                      {!o.ponistena_s && o.user_id && o.vrsta !== "ponistenje" && <UndoBtn opId={o.id} className="ml-auto" />}</div>}
                  </li>
                ))}
                {!kr.length && <li className="py-2 text-mute">{tr("Još ništa.")}</li>}
              </ul>
            </Harmonika>
          </div>
        </>
      )}
      {akcija === "izvadi" && <Izvadi a={a} n={n} done={gotovo} />}
      {akcija === "kusanje" && <Kusanje a={a} n={n} done={gotovo} />}
      {akcija === "dodaj" && <DodajBoce a={a} done={gotovo} />}
      {akcija === "uredi" && <UrediArhivu a={a} n={n} done={gotovo} />}
    </Sheet>
  );
}

function Izvadi({ a, n, done }: { a: Arhiva; n: number; done: () => void }) {
  const { data, op, reload } = useStore();
  const [kom, setKom] = useState("1");
  const [razlog, setRazlog] = useState("prodaja");
  const [k, setK] = useState({ id: "", novi: "" });
  const [cijena, setCijena] = useState(a.cijena ? String(a.cijena).replace(".", ",") : "");
  const [bilj, setBilj] = useState("");
  const [dat, setDat] = useState(today());
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const b = Math.round(parseNum(kom) || 0), cij = parseNum(cijena);
  const save = async () => {
    setErr(null);
    if (b <= 0) return setErr("Upiši broj boca.");
    if (b > n) return setErr(`U arhivi je ${num(n, 0)} boca.`);
    let prodaja = null; let kome = "";
    if (razlog === "prodaja") {
      if (cij == null) return setErr("Upiši cijenu po boci.");
      setBusy(true);
      const kr = await resolveKupac(k, data.vinarija.id, data.kupci);
      if (kr.err) { setBusy(false); return setErr(kr.err); }
      if (k.id === "__novi") await reload();
      prodaja = { kupac_id: kr.id, kupac: kr.naziv, vino: a.vino_id, kolicina: b, jedinica: "boca" as const, cijena: cij };
      kome = `, ${kr.naziv}, ${eur(cij)}/boca`;
    }
    setBusy(true);
    const id = await op({
      vrsta: "arhiva_izlaz", datum: dat, vino: a.vino_id,
      opis: `Arhiva: − ${num(b, 0)} boca ${fmtL(a.format)} ${imeStavke(a)} (${(RAZLOG[razlog] || razlog).toLowerCase()}${kome}${bilj.trim() ? `, ${bilj.trim()}` : ""})`,
      arhiva: [{ stavka: a.id, kolicina: -b, razlog, biljeska: bilj.trim() || null }], prodaja,
    });
    setBusy(false);
    if (id) done();
  };
  return (
    <div>
      <h3 className="text-xl font-bold mb-1">{tr("Izvadi iz arhive")}</h3>
      <p className="text-mute mb-4">{imeStavke(a)}, u arhivi {num(n, 0)}{" "}{tr("boca.")}</p>
      <div className="font-semibold mb-1.5">{tr("Zašto?")}</div>
      <div className="grid grid-cols-3 gap-2 mb-4" role="radiogroup">
        {RAZLOZI_IZLAZA.map(([r, l]) => (
          <button key={r} role="radio" aria-checked={razlog === r} onClick={() => setRazlog(r)}
            className={`min-h-12 rounded-xl border px-2 font-semibold text-[15px] ${razlog === r ? "border-wine bg-wine/10 text-wine" : "border-stone-300 bg-white"}`}>{l}</button>
        ))}
      </div>
      <Field label={tr("Broj boca")} htmlFor="ik"><NumInput id="ik" value={kom} onChange={setKom} unit="boca" /></Field>
      {razlog === "prodaja" && (
        <>
          <KupacPicker value={k} onChange={setK} />
          <Field label={tr("Cijena po boci")} htmlFor="ic"><NumInput id="ic" value={cijena} onChange={setCijena} unit={valuta()} /></Field>
        </>
      )}
      <Field label={razlog === "prodaja" ? tr("Napomena (nije obavezno)") : tr("Kome ili zašto (nije obavezno)")} htmlFor="ib">
        <Input id="ib" value={bilj} onChange={(e) => setBilj(e.target.value)} placeholder={razlog === "natjecanje" ? "npr. Decanter 2027." : razlog === "poklon" ? "npr. gosti iz Zagreba" : ""} />
      </Field>
      <DateField v={dat} set={setDat} />
      {b > 0 && <Summary>{tr("Iz arhive izlazi")}{" "}<b>{num(b, 0)}{" "}{tr("boca")}</b>{razlog === "prodaja" && cij != null ? <> za <b>{eur(b * cij)}</b>{tr(". Prodaja se vidi i u Prodaji")}</> : ""}. Ostaje {num(Math.max(0, n - b), 0)}.</Summary>}
      {err && <Notice tone="error">{err}</Notice>}
      <Btn className="w-full" disabled={busy} onClick={save}>{busy ? tr("Spremam…") : tr("Spremi izlaz")}</Btn>
    </div>
  );
}

function Kusanje({ a, n, done }: { a: Arhiva; n: number; done: () => void }) {
  const { op } = useStore();
  const [otv, setOtv] = useState(n > 0 ? "1" : "0");
  const [ocjena, setOcjena] = useState("");
  const [bilj, setBilj] = useState("");
  const [dat, setDat] = useState(today());
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const b = Math.max(0, Math.round(parseNum(otv) || 0)), oc = parseNum(ocjena);
  const save = async () => {
    setErr(null);
    if (oc == null && !bilj.trim()) return setErr("Upiši ocjenu ili bilješku kušanja.");
    if (oc != null && (oc < 0 || oc > 100)) return setErr("Ocjena ide od 0 do 100.");
    if (b > n) return setErr(`U arhivi je ${num(n, 0)} boca.`);
    setBusy(true);
    const id = await op({
      vrsta: "arhiva_kusanje", datum: dat, vino: a.vino_id,
      opis: `Kušanje: ${imeStavke(a)}${oc != null ? `, ocjena ${num(oc)}` : ""}${b ? `, otvoreno ${num(b, 0)} boca` : ""}`,
      arhiva: [{ stavka: a.id, kolicina: -b, razlog: "kusanje", ocjena: oc, biljeska: bilj.trim() || null }],
    });
    setBusy(false);
    if (id) done();
  };
  return (
    <div>
      <h3 className="text-xl font-bold mb-1">{tr("Kušanje:")}{" "}{imeStavke(a)}</h3>
      <p className="text-mute mb-4">{tr("Zapiši kako se vino razvija. Ako je otvorena boca iz arhive, ona se skida sa stanja.")}</p>
      <div className="grid grid-cols-2 gap-3">
        <Field label={tr("Ocjena (0–100)")} htmlFor="ko"><NumInput id="ko" value={ocjena} onChange={setOcjena} placeholder={tr("npr. 91")} /></Field>
        <Field label={tr("Otvoreno boca")} htmlFor="kb"><NumInput id="kb" value={otv} onChange={setOtv} unit="boca" /></Field>
      </div>
      <Field label={tr("Bilješke kušanja")} htmlFor="kbi"><Textarea id="kbi" value={bilj} onChange={(e) => setBilj(e.target.value)} placeholder={tr("Boja, miris, okus, koliko još može stajati…")} /></Field>
      <DateField v={dat} set={setDat} />
      {err && <Notice tone="error">{err}</Notice>}
      <Btn className="w-full" disabled={busy} onClick={save}>{busy ? tr("Spremam…") : tr("Spremi kušanje")}</Btn>
    </div>
  );
}

function DodajBoce({ a, done }: { a: Arhiva; done: () => void }) {
  const { data, op } = useStore();
  const naZalihi = a.vino_id ? bocaZalihaFmt(data).get(`${a.vino_id}|${Number(a.format)}`) || 0 : 0;
  const [nacin, setNacin] = useState<"zaliha" | "rucno">(naZalihi > 0 ? "zaliha" : "rucno");
  const [kom, setKom] = useState("");
  const [dat, setDat] = useState(today());
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const b = Math.round(parseNum(kom) || 0);
  const save = async () => {
    setErr(null);
    if (b <= 0) return setErr("Upiši broj boca.");
    if (nacin === "zaliha" && b > naZalihi) return setErr(`Na zalihi je ${num(naZalihi, 0)} boca.`);
    setBusy(true);
    const id = await op({
      vrsta: "arhiva_ulaz", datum: dat, vino: a.vino_id,
      opis: `Arhiva: + ${num(b, 0)} boca ${fmtL(a.format)} ${imeStavke(a)}${nacin === "zaliha" ? " (iz zalihe)" : ""}`,
      arhiva: [{ stavka: a.id, kolicina: b, razlog: nacin === "zaliha" ? "iz_zalihe" : "upis" }],
      boce: nacin === "zaliha" && a.vino_id ? [{ vino: a.vino_id, kolicina: -b, format: Number(a.format) }] : [],
    });
    setBusy(false);
    if (id) done();
  };
  return (
    <div>
      <h3 className="text-xl font-bold mb-3">{tr("Dodaj boce:")}{" "}{imeStavke(a)}</h3>
      {naZalihi > 0 && <Seg value={nacin} onChange={setNacin} options={[["zaliha", `Iz zalihe (${num(naZalihi, 0)})`], ["rucno", "Ručni upis"]]} />}
      <Field label={tr("Broj boca")} htmlFor="db"><NumInput id="db" value={kom} onChange={setKom} unit="boca" autoFocus /></Field>
      <DateField v={dat} set={setDat} />
      {err && <Notice tone="error">{err}</Notice>}
      <Btn className="w-full" disabled={busy} onClick={save}>{busy ? tr("Spremam…") : tr("Dodaj u arhivu")}</Btn>
    </div>
  );
}

function UrediArhivu({ a, n, done }: { a: Arhiva; n: number; done: () => void }) {
  const { data, op, reload, setToast, close } = useStore();
  const [f, setF] = useState({ naziv: a.naziv, god: a.godiste ? String(a.godiste) : "", mjesto: a.mjesto || "", cijena: a.cijena != null ? String(a.cijena).replace(".", ",") : "", nap: a.napomena || "" });
  const [stvarno, setStvarno] = useState("");
  const [busy, setBusy] = useState(false);
  const spremi = async () => {
    if (!f.naziv.trim()) return setToast({ text: tr("Naziv ne smije biti prazan."), error: true });
    setBusy(true);
    const { error } = await sb.from("podrum_arhiva").update({
      naziv: f.naziv.trim(), godiste: f.god.trim() ? Math.round(parseNum(f.god) || 0) || null : null, mjesto: f.mjesto.trim() || null,
      cijena: parseNum(f.cijena), napomena: f.nap.trim() || null,
    }).eq("id", a.id);
    const st = stvarno.trim() === "" ? null : Math.round(parseNum(stvarno) ?? -1);
    if (!error && st != null && st >= 0 && st !== n) {
      await op({ vrsta: "arhiva_ispravak", opis: `Arhiva: ispravak stanja ${imeStavke(a)} s ${num(n, 0)} na ${num(st, 0)} boca`, vino: a.vino_id, arhiva: [{ stavka: a.id, kolicina: st - n, razlog: "ispravak" }] });
    } else await reload();
    setBusy(false);
    if (error) return setToast({ text: tr("Ne mogu spremiti."), error: true });
    if (st == null || st === n) setToast({ text: tr("Spremljeno.") });
    done();
  };
  const makni = async () => {
    await sb.from("podrum_arhiva").update({ aktivna: false }).eq("id", a.id);
    await reload(); setToast({ text: `${imeStavke(a)} maknuto iz arhive.` }); close();
  };
  return (
    <div>
      <h3 className="text-xl font-bold mb-3">{tr("Uredi:")}{" "}{imeStavke(a)}</h3>
      <div className="grid grid-cols-[1fr_110px] gap-3">
        <Field label={tr("Naziv vina")} htmlFor="un"><Input id="un" value={f.naziv} onChange={(e) => setF({ ...f, naziv: e.target.value })} /></Field>
        <Field label={tr("Godište")} htmlFor="ug"><NumInput id="ug" value={f.god} onChange={(x) => setF({ ...f, god: x })} /></Field>
      </div>
      <Field label={tr("Mjesto")} htmlFor="um"><Input id="um" list="arh-mjesta2" value={f.mjesto} onChange={(e) => setF({ ...f, mjesto: e.target.value })} placeholder={tr("npr. Regal A, polica 3")} /></Field>
      <Prijedlozi id="arh-mjesta2" values={data.arhiva.map((x) => x.mjesto || "")} />
      <Field label={tr("Vrijednost po boci")} htmlFor="uc"><NumInput id="uc" value={f.cijena} onChange={(x) => setF({ ...f, cijena: x })} unit={valuta()} /></Field>
      <Field label={tr("Napomena")} htmlFor="unp"><Input id="unp" value={f.nap} onChange={(e) => setF({ ...f, nap: e.target.value })} /></Field>
      <Field label={tr("Stvarni broj boca (samo ako se ne slaže)")} help={`Prema evidenciji ih je ${num(n, 0)}. Ispravak se zapisuje u dnevnik.`} htmlFor="us">
        <NumInput id="us" value={stvarno} onChange={setStvarno} unit="boca" placeholder={String(n)} />
      </Field>
      <Btn className="w-full mb-3" disabled={busy} onClick={spremi}>{busy ? tr("Spremam…") : tr("Spremi")}</Btn>
      {n <= 0 && <Btn kind="danger" className="w-full" onClick={makni}>Makni iz arhive (nema više boca)</Btn>}
    </div>
  );
}

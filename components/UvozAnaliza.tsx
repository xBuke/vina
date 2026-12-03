"use client";
import { tr } from "@/lib/i18n";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { ANALIZA_POLJA, fd, mn, num, posudaIme, today, vinoIme } from "@/lib/format";
import { citajTekst } from "@/lib/uvoz";
import { PARAMETRI, planAnaliza, POLJA_A, prepoznajAnalizu } from "@/lib/uvoz-analiza";
import { Btn, Field, Input, Notice, Select, Sheet, Textarea } from "./ui";
import Icon from "./Icon";

const slovo = (i: number) => (i < 26 ? String.fromCharCode(65 + i) : "A" + String.fromCharCode(65 + i - 26));
const NAZIV: Record<string, string> = { uzorak: "Uzorak (posuda ili vino)", datum: "Datum", ...Object.fromEntries(PARAMETRI.map(([k, l]) => [k, l])) };

/** Analize iz izvještaja laboratorija ili s uređaja: jedan redak = jedan uzorak. */
export function UvozAnalizaSheet() {
  const { data, close, op, setToast } = useStore();
  const [redovi, setRedovi] = useState<unknown[][] | null>(null);
  const [mapa, setMapa] = useState<Record<string, number>>({});
  const [tekst, setTekst] = useState("");
  const [lab, setLab] = useState("");
  const [dat, setDat] = useState(today());
  const [ciljevi, setCiljevi] = useState<Record<number, string>>({});
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const primi = (r: unknown[][]) => {
    const cisti = r.filter((x) => x.some((c) => String(c ?? "").trim() !== ""));
    if (cisti.length < 2) return setErr(tr("Treba redak s nazivima stupaca i barem jedan uzorak."));
    const m = prepoznajAnalizu(cisti[0]);
    if (!PARAMETRI.some(([k]) => m[k] != null)) return setErr(tr("U prvom retku ne prepoznajem nijedan parametar (alkohol, pH, kiseline, SO₂…). Provjeri da je prvi redak onaj s nazivima stupaca."));
    setErr(null); setMapa(m); setCiljevi({}); setRedovi(cisti);
  };
  const datoteka = async (f: File | undefined) => {
    if (!f) return;
    try {
      if (/\.(csv|txt|tsv)$/i.test(f.name)) return primi(citajTekst(await f.text()));
      const { readSheet } = await import("read-excel-file/browser");
      primi((await readSheet(f)) as unknown[][]);
    } catch { setErr(tr("Ne mogu pročitati datoteku. Podržani su .csv i .xlsx. Ako ne ide, označi tablicu, kopiraj je i zalijepi ispod.")); }
  };

  const stupci = redovi ? Math.max(...redovi.map((r) => r.length)) : 0;
  const plan = useMemo(() => (redovi ? planAnaliza(redovi.slice(1), mapa, data) : []), [redovi, mapa, data]);
  const cilj = (r: (typeof plan)[number]) => ciljevi[r.red] ?? r.cilj;
  const imaVrijednosti = (r: (typeof plan)[number]) => Object.keys(r.v).length + Object.keys(r.dodatno).length > 0;
  const zaUvoz = plan.filter((r) => cilj(r) && imaVrijednosti(r));
  const posude = data.posude.filter((p) => p.aktivna && p.vino_id && (p.litara || 0) > 0).sort((a, b) => a.oznaka.localeCompare(b.oznaka, "hr", { numeric: true }));
  const vina = data.vina.filter((v) => v.aktivno).sort((a, b) => (b.godiste || 0) - (a.godiste || 0) || a.naziv.localeCompare(b.naziv, "hr"));

  const uvezi = async () => {
    setErr(null);
    let ok = 0;
    for (const r of zaUvoz) {
      const c = cilj(r), p = c.startsWith("p:") ? data.posude.find((x) => x.id === c.slice(2)) : undefined;
      const v = data.vina.find((x) => x.id === (p ? p.vino_id : c.slice(2)));
      if (!v) continue;
      setBusy(`${ok + 1}/${zaUvoz.length}`);
      const dijelovi = ANALIZA_POLJA.filter(([k]) => r.v[k] != null).map(([k, l, u]) => `${l} ${num(r.v[k])}${u}`).join(", ");
      const id = await op({
        vrsta: "analiza", datum: r.datum || dat, vino: v.id,
        opis: `${p ? posudaIme(p) + ": " : ""}analiza ${vinoIme(v)} (${lab.trim() || "laboratorij"})${dijelovi ? ": " + dijelovi : ""}`,
        analiza: { izvor: "laboratorij", laboratorij: lab.trim() || null, posuda: p?.id || null, vino: v.id, napomena: r.uzorak ? `Uvoz iz datoteke, uzorak ${r.uzorak}` : "Uvoz iz datoteke", ...r.v, ...(Object.keys(r.dodatno).length ? { dodatno: r.dodatno } : {}) },
      });
      if (!id) { setBusy(null); return setErr(tr("Uvoz je stao na uzorku {0}. Prethodni su spremljeni; pogledaj poruku i ponovi za ostale.", r.uzorak || r.red)); }
      ok++;
    }
    setBusy(null); setToast({ text: tr("Uvezeno analiza: {0}.", ok) }); close();
  };

  return (
    <Sheet open onClose={close} wide title={tr("Analize iz datoteke")}>
      {!redovi ? (
        <>
          <p className="text-mute mb-4">{tr("Učitaj izvještaj laboratorija ili izvoz s uređaja. Svaki redak je jedan uzorak; aplikacija sama poveže uzorak s posudom ili vinom, a ti provjeriš prije spremanja.")}</p>
          <label className="block rounded-2xl border-2 border-dashed border-stone-300 p-5 text-center cursor-pointer hover:bg-stone-50 mb-3">
            <input type="file" accept=".csv,.xlsx,.txt,.tsv" className="sr-only" onChange={(e) => datoteka(e.target.files?.[0])} />
            <span className="inline-flex items-center gap-2 font-bold text-wine"><Icon n="izvoz" size={20} className="rotate-180" />{tr("Odaberi datoteku (.csv ili .xlsx)")}</span>
            <span className="block text-[13.5px] text-mute mt-1">{tr("Prvi redak moraju biti nazivi stupaca, npr. Uzorak, Alkohol, pH.")}</span>
          </label>
          <Field label={tr("Ili zalijepi tablicu")} htmlFor="ua"><Textarea id="ua" value={tekst} onChange={(e) => setTekst(e.target.value)} placeholder={"Uzorak\tAlkohol\tpH\tSO₂ slobodni\nT3\t12,9\t3,31\t23"} data-analiza-tekst /></Field>
          {err && <Notice tone="error">{err}</Notice>}
          <Btn className="w-full" disabled={!tekst.trim()} onClick={() => primi(citajTekst(tekst))}>{tr("Pročitaj zalijepljeno")}</Btn>
        </>
      ) : (
        <div data-analiza-plan>
          <div className="flex items-center gap-3 mb-3">
            <p className="flex-1 text-mute">{mn(plan.length, ["uzorak", "uzorka", "uzoraka"])}{" · "}{tr("prepoznato parametara: {0}", PARAMETRI.filter(([k]) => mapa[k] != null).length)}</p>
            <button onClick={() => { setRedovi(null); setErr(null); }} className="font-semibold text-wine underline underline-offset-2 min-h-10">{tr("Druga tablica")}</button>
          </div>
          <details className="rounded-2xl border border-line mb-4 group">
            <summary className="list-none cursor-pointer px-4 py-3 flex items-center gap-2"><span className="flex-1 min-w-0"><b className="block">{tr("Što je u kojem stupcu")}</b><span className="block text-mute text-[14px]">{PARAMETRI.filter(([k]) => mapa[k] != null).map(([, l]) => tr(l)).join(", ")}</span></span><span aria-hidden className="text-mute text-[20px] leading-none transition group-open:rotate-90">›</span></summary>
            <div className="px-4 pb-2 grid grid-cols-2 gap-x-3">
              {POLJA_A.map((p) => (
                <Field key={p} label={tr(NAZIV[p])} htmlFor={"am" + p}>
                  <Select id={"am" + p} value={mapa[p] ?? ""} onChange={(e) => { const n = { ...mapa }; if (e.target.value === "") delete n[p]; else n[p] = Number(e.target.value); setMapa(n); }}>
                    <option value="">{tr("nema u tablici")}</option>
                    {Array.from({ length: stupci }, (_, i) => <option key={i} value={i}>{slovo(i)}: {String(redovi[0][i] ?? "")}</option>)}
                  </Select>
                </Field>
              ))}
            </div>
          </details>
          <div className="grid grid-cols-2 gap-x-3">
            <Field label={tr("Laboratorij i broj izvještaja")} htmlFor="al"><Input id="al" value={lab} onChange={(e) => setLab(e.target.value)} placeholder={tr("nije obavezno")} /></Field>
            <Field label={mapa.datum == null ? tr("Datum analize") : tr("Datum ako ga redak nema")} htmlFor="ad"><Input id="ad" type="date" value={dat} onChange={(e) => setDat(e.target.value)} /></Field>
          </div>
          <h3 className="font-bold text-lg mb-2">{tr("Uzorci")}</h3>
          <ul className="rounded-2xl border border-line divide-y divide-line mb-3">
            {plan.map((r) => {
              const c = cilj(r), vr = [...ANALIZA_POLJA.filter(([k]) => r.v[k] != null).map(([k, l, u]) => `${l} ${num(r.v[k])}${u}`), ...PARAMETRI.filter(([k, , d]) => d && r.dodatno[k] != null).map(([k, l]) => `${tr(l)} ${num(r.dodatno[k], 4)}`)];
              return (
                <li key={r.red} className="px-3 py-2.5">
                  <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] gap-2 items-center">
                    <span className="min-w-0"><b className="block truncate">{r.uzorak || tr("redak {0}", r.red)}</b><span className="block text-[12.5px] text-mute">{fd(r.datum || dat)}</span></span>
                    <Select aria-label={tr("Kamo ide uzorak {0}", r.uzorak)} value={c} onChange={(e) => setCiljevi({ ...ciljevi, [r.red]: e.target.value })} className={`!min-h-11 !text-[15px] ${c ? "" : "!border-amber-500"}`}>
                      <option value="">{tr("preskoči")}</option>
                      <optgroup label={tr("Posude")}>{posude.map((p) => <option key={p.id} value={"p:" + p.id}>{posudaIme(p)} · {vinoIme(data.vina.find((v) => v.id === p.vino_id))}</option>)}</optgroup>
                      <optgroup label={tr("Vina (bez posude)")}>{vina.map((v) => <option key={v.id} value={"v:" + v.id}>{vinoIme(v)}</option>)}</optgroup>
                    </Select>
                  </div>
                  <div className="text-[13.5px] text-mute mt-1">{vr.length ? vr.join(" · ") : tr("nema vrijednosti u retku")}</div>
                </li>
              );
            })}
          </ul>
          {plan.some((r) => !cilj(r) && imaVrijednosti(r)) && <Notice tone="warn">{tr("Uzorci bez odabrane posude ili vina se preskaču. Odaberi im odredište ako ih želiš uvesti.")}</Notice>}
          {err && <Notice tone="error">{err}</Notice>}
          <Btn className="w-full" disabled={!!busy || !zaUvoz.length} onClick={uvezi}>{busy ? tr("Spremam {0}…", busy) : tr("Uvezi analize ({0})", zaUvoz.length)}</Btn>
          <p className="text-[13.5px] text-mute mt-2">{tr("Svaka analiza je zaseban unos u Dnevniku i može se poništiti.")}</p>
        </div>
      )}
    </Sheet>
  );
}

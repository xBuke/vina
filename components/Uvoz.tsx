"use client";
import { tr } from "@/lib/i18n";
import { useMemo, useState } from "react";
import { sb } from "@/lib/supabase";
import { useStore } from "@/lib/store";
import { BOJE, mn, num } from "@/lib/format";
import { citajTekst, imaZaglavlje, planUvoza, POLJA, prepoznaj, ZAGLAVLJE, type Polje } from "@/lib/uvoz";
import { Btn, Field, Notice, Select, Sheet, Textarea } from "./ui";
import Icon from "./Icon";

const slovo = (i: number) => (i < 26 ? String.fromCharCode(65 + i) : "A" + String.fromCharCode(65 + i - 26));

/** Vinar sam učita popis posuda, vina i stanja iz Excela. Prije spremanja vidi što će se dogoditi. */
export function UvozSheet() {
  const { data, close, reload, op, setToast } = useStore();
  const [redovi, setRedovi] = useState<unknown[][] | null>(null);
  const [zagl, setZagl] = useState(true);
  const [mapa, setMapa] = useState<Partial<Record<Polje, number>>>({});
  const [tekst, setTekst] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const primi = (r: unknown[][]) => {
    const cisti = r.filter((x) => x.some((c) => String(c ?? "").trim() !== ""));
    if (!cisti.length) return setErr(tr("U tablici nema podataka."));
    const z = imaZaglavlje(cisti);
    setErr(null); setZagl(z); setMapa(z ? prepoznaj(cisti[0]) : { oznaka: 0, litraza: 1 }); setRedovi(cisti);
  };
  const datoteka = async (f: File | undefined) => {
    if (!f) return;
    try {
      if (/\.(csv|txt|tsv)$/i.test(f.name)) return primi(citajTekst(await f.text()));
      const { readSheet } = await import("read-excel-file/browser");
      primi((await readSheet(f)) as unknown[][]);
    } catch { setErr(tr("Ne mogu pročitati datoteku. Podržani su .xlsx i .csv. Ako ne ide, označi tablicu u Excelu, kopiraj je i zalijepi ispod.")); }
  };
  const predlozak = async () => {
    const mod = await import("write-excel-file/browser");
    const red = (v: (string | number | null)[]) => v.map((x) => (x == null ? null : { value: x }));
    await (mod.default as any)([
      ZAGLAVLJE.map((h) => ({ value: h, fontWeight: "bold" as const })),
      red(["Inox hala", "T1", "tank", "inox", 5000, "Pošip", 2026, "bijelo", 4800]), red(["Inox hala", "T2", "tank", "inox", 3000, null, null, null, 0]),
      red(["Barrique podrum", "1", "bačva", "barrique", 225, "Plavac mali", 2025, "crno", 225]),
    ]).toFile("podrum-uvoz-predlozak.xlsx");
  };

  const podaci = redovi ? (zagl ? redovi.slice(1) : redovi) : [];
  const stupci = redovi ? Math.max(...redovi.map((r) => r.length)) : 0;
  const plan = useMemo(() => (redovi && mapa.oznaka != null ? planUvoza(podaci, mapa, data, zagl ? 2 : 1) : null), [redovi, mapa, zagl, data]); // eslint-disable-line react-hooks/exhaustive-deps
  const nove = plan?.redovi.filter((r) => !r.postojeca) || [], postojece = plan?.redovi.filter((r) => r.postojeca) || [];
  const novaVina = plan?.vina.filter((v) => !v.postojece) || [];
  const saStanjem = plan?.redovi.filter((r) => r.litara != null) || [];

  const uvezi = async () => {
    if (!plan || !plan.redovi.length) return;
    setBusy(true); setErr(null);
    const vid = data.vinarija.id, ne = (t: string) => { setBusy(false); setErr(t); };
    // 1) prostorije
    const sobe = new Map(data.prostorije.filter((x) => x.aktivna).map((x) => [x.naziv, x.id]));
    const trebaSoba = nove.some((r) => !r.prostorija) && !sobe.size ? [tr("Podrum")] : [];
    const noveSobe = [...plan.noveProstorije, ...trebaSoba];
    if (noveSobe.length) {
      const maks = Math.max(0, ...data.prostorije.map((r) => r.redoslijed));
      const { data: r, error } = await sb.from("podrum_prostorije").insert(noveSobe.map((naziv, i) => ({ vinarija_id: vid, naziv, redoslijed: maks + i + 1 }))).select("id,naziv");
      if (error) return ne(tr("Ne mogu spremiti prostorije. Ništa nije uvezeno."));
      (r || []).forEach((x: any) => sobe.set(x.naziv, x.id));
    }
    const prvaSoba = [...sobe.values()][0];
    // 2) vina
    const vinoId = new Map(plan.vina.filter((v) => v.postojece).map((v) => [v.kljuc, v.postojece!]));
    if (novaVina.length) {
      const { data: r, error } = await sb.from("podrum_vina").insert(novaVina.map((v, i) => ({ vinarija_id: vid, naziv: v.naziv, godiste: v.godiste, tip: v.tip, vrsta: "vino", boja: BOJE[(data.vina.length + i) % BOJE.length] }))).select("id,naziv,godiste");
      if (error) return ne(tr("Ne mogu spremiti vina. Prostorije su dodane, posude nisu."));
      novaVina.forEach((v) => { const x = (r || []).find((y: any) => y.naziv === v.naziv && (y.godiste ?? null) === (v.godiste ?? null)); if (x) vinoId.set(v.kljuc, x.id); });
    }
    // 3) nove posude
    const posudaId = new Map(postojece.map((r) => [r.red, r.postojeca!]));
    if (nove.length) {
      const maks = Math.max(0, ...data.posude.map((p) => p.redoslijed));
      const { data: r, error } = await sb.from("podrum_posude").insert(nove.map((x, i) => ({ vinarija_id: vid, prostorija_id: (x.prostorija && sobe.get(x.prostorija)) || prvaSoba, oznaka: x.oznaka, vrsta: x.vrsta, materijal: x.materijal, litraza: x.litraza, redoslijed: maks + i + 1 }))).select("id,oznaka,vrsta");
      if (error) return ne(tr("Ne mogu spremiti posude. Prostorije i vina su dodani, pa uvoz možeš ponoviti bez dupliranja."));
      nove.forEach((x) => { const y = (r || []).find((z: any) => z.oznaka === x.oznaka && z.vrsta === x.vrsta); if (y) posudaId.set(x.red, y.id); });
    }
    // 4) stanje: samo posude kojima se nešto mijenja
    const trenutno = new Map(data.posude.map((p) => [p.id, p]));
    const stavke = saStanjem.map((r) => ({ posuda: posudaId.get(r.red)!, vino: (r.litara || 0) > 0 && r.vino ? vinoId.get(r.vino) || null : null, litara: r.litara || 0 }))
      .filter((s) => { const p = trenutno.get(s.posuda); return s.posuda && (!p ? s.litara > 0 : Number(p.litara || 0) !== s.litara || (s.litara > 0 && p.vino_id !== s.vino)); });
    await reload();
    if (stavke.length) {
      const ukupno = stavke.reduce((s, x) => s + x.litara, 0);
      const id = await op({ vrsta: "pocetno_stanje", opis: `Uvoz iz tablice: stanje ${stavke.length} posuda, ukupno ${num(ukupno)} L`, stavke });
      if (!id) return ne(tr("Posude su dodane, ali stanje nije upisano. Pogledaj poruku i pokušaj ponovo: posude se neće duplirati."));
    } else setToast({ text: tr("Uvezeno posuda: {0}.", nove.length) });
    setBusy(false); close();
  };

  return (
    <Sheet open onClose={close} wide title={tr("Uvoz iz Excela")}>
      {!redovi ? (
        <>
          <p className="text-mute mb-4">{tr("Učitaj popis posuda s litražom, a ako želiš i što je sada u njima. Prije spremanja vidiš što će se dodati.")}</p>
          <label className="block rounded-2xl border-2 border-dashed border-stone-300 p-5 text-center cursor-pointer hover:bg-stone-50 mb-3">
            <input type="file" accept=".xlsx,.csv,.txt,.tsv" className="sr-only" onChange={(e) => datoteka(e.target.files?.[0])} data-uvoz-datoteka />
            <span className="inline-flex items-center gap-2 font-bold text-wine"><Icon n="izvoz" size={20} className="rotate-180" />{tr("Odaberi datoteku (.xlsx ili .csv)")}</span>
            <span className="block text-[13.5px] text-mute mt-1">{tr("Čita se prvi list. Datoteka ostaje na tvom uređaju dok ne potvrdiš uvoz.")}</span>
          </label>
          <Field label={tr("Ili zalijepi iz Excela")} help={tr("Označi tablicu u Excelu, kopiraj je i zalijepi ovdje.")} htmlFor="uz"><Textarea id="uz" value={tekst} onChange={(e) => setTekst(e.target.value)} placeholder={ZAGLAVLJE.slice(1, 6).join("\t")} data-uvoz-tekst /></Field>
          {err && <Notice tone="error">{err}</Notice>}
          <Btn className="w-full mb-3" disabled={!tekst.trim()} onClick={() => primi(citajTekst(tekst))}>{tr("Pročitaj zalijepljeno")}</Btn>
          <button onClick={predlozak} className="w-full min-h-11 font-semibold text-wine underline underline-offset-2">{tr("Preuzmi predložak s primjerom")}</button>
          <p className="text-[13.5px] text-mute mt-2">{tr("Stupci: {0}. Obavezna je samo oznaka posude; nova posuda treba i litražu.", ZAGLAVLJE.join(", "))}</p>
        </>
      ) : (
        <>
          <div className="flex items-center gap-3 mb-3">
            <p className="flex-1 text-mute">{mn(podaci.length, ["redak", "retka", "redaka"])}, {mn(stupci, ["stupac", "stupca", "stupaca"])}</p>
            <button onClick={() => { setRedovi(null); setErr(null); }} className="font-semibold text-wine underline underline-offset-2 min-h-10">{tr("Druga tablica")}</button>
          </div>
          <label className="flex items-center gap-2 mb-3"><input type="checkbox" className="w-5 h-5" checked={zagl} onChange={(e) => setZagl(e.target.checked)} />{tr("Prvi redak su nazivi stupaca")}</label>
          <h3 className="font-bold text-lg mb-2">{tr("Što je u kojem stupcu")}</h3>
          <div className="grid grid-cols-2 gap-x-3 mb-2">
            {POLJA.map(([p, l, obav]) => (
              <Field key={p} label={tr(l) + (obav ? " *" : "")} htmlFor={"m" + p}>
                <Select id={"m" + p} value={mapa[p] ?? ""} onChange={(e) => { const n = { ...mapa }; if (e.target.value === "") delete n[p]; else n[p] = Number(e.target.value); setMapa(n); }}>
                  <option value="">{tr("nema u tablici")}</option>
                  {Array.from({ length: stupci }, (_, i) => <option key={i} value={i}>{slovo(i)}{zagl && redovi[0][i] != null && String(redovi[0][i]).trim() ? `: ${String(redovi[0][i])}` : podaci[0]?.[i] != null ? `: ${String(podaci[0][i])}` : ""}</option>)}
                </Select>
              </Field>
            ))}
          </div>
          {mapa.oznaka == null && <Notice tone="warn">{tr("Odaberi stupac u kojem je oznaka posude.")}</Notice>}
          {plan && (
            <div data-uvoz-plan>
              <h3 className="font-bold text-lg mb-2">{tr("Što će se dogoditi")}</h3>
              <ul className="rounded-2xl bg-panel px-4 py-3 mb-3 space-y-1 text-[15.5px]">
                <li>{tr("Nove posude: {0}", nove.length)}{nove.length ? ` (${nove.slice(0, 6).map((r) => r.oznaka).join(", ")}${nove.length > 6 ? "…" : ""})` : ""}</li>
                {postojece.length > 0 && <li>{tr("Posude koje već postoje (ne dupliraju se): {0}", postojece.length)}</li>}
                {plan.noveProstorije.length > 0 && <li>{tr("Nove prostorije: {0}", plan.noveProstorije.join(", "))}</li>}
                {novaVina.length > 0 && <li>{tr("Nova vina: {0}", novaVina.map((v) => v.naziv + (v.godiste ? " " + v.godiste : "")).join(", "))}</li>}
                <li>{mapa.litara == null ? tr("Stanje se ne mijenja (nema stupca s litrama).") : tr("Stanje se upisuje za posuda: {0}, ukupno {1} L", saStanjem.length, num(saStanjem.reduce((s, r) => s + (r.litara || 0), 0)))}</li>
              </ul>
              {plan.greske.length > 0 && (
                <Notice tone="warn">
                  <b className="block mb-1">{tr("Preskače se redaka: {0}", plan.greske.length)}</b>
                  <ul className="list-disc pl-5">{plan.greske.slice(0, 8).map((g) => <li key={g.red}>{tr("redak {0}", g.red)}: {tr(g.tekst, ...g.a)}</li>)}{plan.greske.length > 8 && <li>…</li>}</ul>
                </Notice>
              )}
              {err && <Notice tone="error">{err}</Notice>}
              <Btn className="w-full" disabled={busy || !plan.redovi.length} onClick={uvezi}>{busy ? tr("Uvozim…") : tr("Uvezi ({0})", plan.redovi.length)}</Btn>
              <p className="text-[13.5px] text-mute mt-2">{tr("Upis stanja možeš poništiti u Dnevniku. Dodane posude ostaju i uređuju se u Postavkama.")}</p>
            </div>
          )}
        </>
      )}
    </Sheet>
  );
}

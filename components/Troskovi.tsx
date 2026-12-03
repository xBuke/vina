"use client";
import { tr } from "@/lib/i18n";
import { useMemo, useState } from "react";
import { imaDio, mojeIme, useStore } from "@/lib/store";
import { eur, fd, ls, lsSet, num, parseNum, today, valuta, vinoIme } from "@/lib/format";
import { obracun, prijedlogGrozdja, VRSTE_TROSKA, vrstaTroskaIme } from "@/lib/troskovi";
import type { Trosak, VrstaTroska } from "@/lib/types";
import { Btn, Dot, Field, Input, Notice, NumInput, Select, Seg, Sheet } from "./ui";
import Icon from "./Icon";

const BOCA = 0.75;
/** Veliki zbrojevi bez centi, da stanu na mobitel. */
const cijelo = (n: number) => `${num(Math.round(n), 0)} ${valuta()}`;

/** Pregled: što košta litra i boca svakog vina odabranog godišta. */
export default function Troskovi() {
  const { data, open, save } = useStore();
  const o = useMemo(() => obracun(data), [data]);
  const godista = useMemo(() => {
    const s = new Set<number>();
    data.vina.forEach((v) => { if (v.godiste != null && (o.vina.get(v.id)?.litara || 0) > 0) s.add(v.godiste); });
    data.troskovi.forEach((t) => { if (!t.obrisano && t.godiste != null) s.add(t.godiste); });
    return [...s].sort((a, b) => b - a);
  }, [data, o]);
  const [god, setGod] = useState<number>(godista[0] ?? new Date().getFullYear());
  const redovi = data.vina.filter((v) => v.godiste === god).map((v) => o.vina.get(v.id)!).filter((r) => r.litara > 0 || r.ukupno > 0).sort((a, b) => b.litara - a.litara);
  const opci = data.troskovi.filter((t) => !t.obrisano && !t.vino_id && t.godiste === god);
  const ukupno = redovi.reduce((s, r) => s + r.ukupno, 0), litara = redovi.reduce((s, r) => s + r.litara, 0);
  const bezGrozdja = redovi.filter((r) => r.litara > 0 && r.poVrsti.grozdje === 0);

  return (
    <div data-troskovi>
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <p className="flex-1 min-w-[16rem] text-mute max-w-[44rem]">{tr("Boca košta: trošak vina po litri × veličina boce + ambalaža. Opći troškovi godišta (rad, režije) dijele se na vina po litrama.")}</p>
        {godista.length > 1 && <Select aria-label={tr("Godište")} value={god} onChange={(e) => setGod(Number(e.target.value))} className="!w-auto">{godista.map((g) => <option key={g} value={g}>{g}</option>)}</Select>}
        <Btn onClick={() => open({ kind: "trosak", godiste: god })}><Icon n="plus" size={18} />{tr("Upiši trošak")}</Btn>
      </div>

      {!redovi.length && !opci.length ? (
        <div className="rounded-2xl border border-dashed border-stone-300 p-6 max-w-[40rem]">
          <b className="block text-[18px] mb-1">{tr("Još nema upisanih troškova.")}</b>
          <p className="text-mute mb-3">{tr("Upiši grožđe uz vino te rad i režije za godište. Ambalažu ne tipkaš: uzima se iz nabava i punjenja u Skladištu.")}</p>
          <Btn onClick={() => open({ kind: "trosak", godiste: god })}>{tr("Upiši prvi trošak")}</Btn>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-2 mb-5 max-w-[44rem]">
            {[[cijelo(ukupno), tr("troškovi godišta {0}", god)], [`${num(litara, 0)} L`, tr("vina tog godišta")], [litara > 0 && ukupno > 0 ? eur(ukupno / litara) : "–", tr("prosjek po litri")]].map(([a, b]) => (
              <div key={b} className="rounded-2xl bg-panel px-3 py-2"><div className="font-cond font-bold text-[21px] sm:text-[24px] tabular leading-none whitespace-nowrap">{a}</div><div className="text-[13px] text-mute mt-1">{b}</div></div>
            ))}
          </div>

          <ul className="rounded-2xl border border-line bg-white divide-y divide-line mb-2">
            {redovi.map((r) => (
              <li key={r.vino.id}>
                <button data-trosak-vino onClick={() => open({ kind: "trosak-vino", id: r.vino.id })} className="w-full text-left px-4 py-3 hover:bg-stone-50 grid grid-cols-[auto_1fr_auto] gap-x-3 items-center">
                  <Dot c={r.vino.boja} size={16} />
                  <span className="min-w-0">
                    <b className="block text-[16.5px] truncate">{vinoIme(r.vino)}</b>
                    <span className="block text-[13.5px] text-mute">{num(r.litara, 0)} L{r.poLitri != null ? ` · ${eur(r.poLitri)}/L` : ""}</span>
                    {r.prodajna != null && r.poBoci != null && <span className={`block text-[13.5px] font-semibold ${r.prodajna >= r.poBoci ? "text-emerald-700" : "text-red-700"}`}>{tr("prodaje se po {0}, razlika {1}", eur(r.prodajna), eur(r.prodajna - r.poBoci))}</span>}
                  </span>
                  <span className="text-right">
                    <span className="block font-cond font-bold text-[26px] leading-none tabular">{r.poBoci != null ? eur(r.poBoci) : "–"}</span>
                    <span className="block text-[12.5px] text-mute">{tr("boca 0,75 L")}</span>
                  </span>
                </button>
              </li>
            ))}
            {!redovi.length && <li className="p-5 text-mute">{tr("Nema vina godišta {0} u podrumu.", god)}</li>}
          </ul>
          {bezGrozdja.length > 0 && <p className="text-[13.5px] text-amber-800 mb-5">{tr("Bez upisanog grožđa: {0}. Trošak tih vina je zato prenizak.", bezGrozdja.map((r) => r.vino.naziv).join(", "))}</p>}

          <div className="flex items-center gap-3 mt-6 mb-2">
            <h2 className="font-bold text-[19px] flex-1">{tr("Opći troškovi godišta {0}", god)}</h2>
            <b className="tabular whitespace-nowrap">{cijelo(o.opciUkupno(god))}</b>
          </div>
          <ul className="rounded-2xl border border-line bg-white divide-y divide-line">
            {opci.map((t) => <RedTroska key={t.id} t={t} onOpen={() => open({ kind: "trosak", id: t.id })} onBrisi={() => save("podrum_troskovi", { obrisano: true }, t.id, tr("Trošak je obrisan (ostaje u Dnevniku)."))} />)}
            {!opci.length && <li className="p-4 text-mute">{tr("Još ništa. Ovdje idu rad, struja, voda, najam i amortizacija, sve što ne pripada jednom vinu.")}</li>}
          </ul>
        </>
      )}
    </div>
  );
}

function RedTroska({ t, onOpen, onBrisi }: { t: Trosak; onOpen: () => void; onBrisi: () => void }) {
  return (
    <li className="flex items-center">
      <button onClick={onOpen} className="flex-1 min-w-0 text-left px-4 py-2.5 hover:bg-stone-50 grid grid-cols-[1fr_auto] gap-3 items-center">
        <span className="min-w-0"><b className="block truncate">{t.opis || tr(vrstaTroskaIme(t.vrsta))}</b>
          <span className="block text-[13.5px] text-mute truncate">{tr(vrstaTroskaIme(t.vrsta))}{t.kolicina != null && t.cijena != null ? ` · ${num(t.kolicina)} ${t.jedinica || ""} × ${eur(t.cijena)}` : ""} · {fd(t.datum)}</span></span>
        <b className="tabular whitespace-nowrap">{eur(t.iznos)}</b>
      </button>
      <button onClick={onBrisi} aria-label={tr("Obriši trošak")} className="w-11 h-11 grid place-items-center text-mute hover:text-red-700"><Icon n="x" size={16} /></button>
    </li>
  );
}

/** Jedno vino: od čega se sastoji trošak litre i boce. */
export function TrosakVinoSheet({ id }: { id: string }) {
  const { data, open, close, save } = useStore();
  const o = useMemo(() => obracun(data), [data]);
  const r = o.vina.get(id);
  if (!r) return null;
  const v = r.vino;
  const pr = prijedlogGrozdja(data, v, (x) => o.vina.get(x)?.litara || 0);
  const vlastitaCijena = parseNum(ls("trosak-vlastito-kg", ""));
  const izvor = r.ambalazaIzvor === "punjenja" ? tr("iz punjenja ovog vina") : r.ambalazaIzvor === "prosjek" ? tr("prosjek svih punjenja") : r.ambalazaIzvor === "cjenik" ? tr("po nabavnim cijenama, komplet za bocu 0,75 L") : "";
  return (
    <Sheet open onClose={close} wide title={<span className="inline-flex items-center gap-2"><Dot c={v.boja} size={18} /> {vinoIme(v)}</span>}>
      <div className="flex flex-wrap gap-6 mb-4" data-trosak-sazetak>
        <div><div className="font-cond font-bold text-[40px] leading-none tabular">{r.poBoci != null ? eur(r.poBoci) : "–"}</div><div className="text-mute text-sm">{tr("boca 0,75 L")}</div></div>
        <div><div className="font-cond font-bold text-[40px] leading-none tabular">{r.poLitri != null ? eur(r.poLitri) : "–"}</div><div className="text-mute text-sm">{tr("litra vina")}</div></div>
      </div>
      {r.litara <= 0 && <Notice tone="warn">{tr("Ovog vina nema u posudama ni u bocama, pa se trošak nema na što podijeliti.")}</Notice>}

      {r.ukupno > 0 && r.litara > 0 && (
        <table className="w-full text-[15px] mb-2">
          <thead><tr className="text-left text-mute text-sm"><th className="py-1 font-semibold">{tr("Stavka")}</th><th className="py-1 font-semibold text-right hidden sm:table-cell">{tr("Ukupno")}</th><th className="py-1 font-semibold text-right">{tr("Po litri")}</th><th className="py-1 font-semibold text-right">{tr("Po boci")}</th></tr></thead>
          <tbody>
            {VRSTE_TROSKA.filter(([k]) => r.poVrsti[k] > 0).map(([k, l]) => (
              <tr key={k} className="border-t border-line"><td className="py-2">{tr(l)}</td><td className="py-2 text-right tabular whitespace-nowrap hidden sm:table-cell">{cijelo(r.poVrsti[k])}</td><td className="py-2 text-right tabular whitespace-nowrap">{eur(r.poVrsti[k] / r.litara)}</td><td className="py-2 text-right tabular whitespace-nowrap">{eur((r.poVrsti[k] / r.litara) * BOCA)}</td></tr>
            ))}
            {r.ambalaza != null && <tr className="border-t border-line"><td className="py-2">{tr("Ambalaža")}<span className="block text-[12.5px] text-mute">{izvor}</span></td><td className="hidden sm:table-cell" /><td /><td className="py-2 text-right tabular align-top whitespace-nowrap">{eur(r.ambalaza)}</td></tr>}
            <tr className="border-t-2 border-ink font-bold"><td className="py-2">{tr("Ukupno")}</td><td className="py-2 text-right tabular whitespace-nowrap hidden sm:table-cell">{cijelo(r.ukupno)}</td><td className="py-2 text-right tabular whitespace-nowrap">{eur(r.poLitri || 0)}</td><td className="py-2 text-right tabular whitespace-nowrap">{eur(r.poBoci || 0)}</td></tr>
          </tbody>
        </table>
      )}
      {r.litara > 0 && <p className="text-[13.5px] text-mute mb-4">{tr("Ukupni trošak vina je {0}, a računa se na {1} L: u posudama {2} L, napunjeno {3} L, prodano u rinfuzi {4} L.", cijelo(r.ukupno), num(r.litara, 0), num(r.uPosudama, 0), num(r.napunjenoL, 0), num(r.rinfuzaL, 0))}{r.udio > 0 ? " " + tr("Od općih troškova godišta na ovo vino otpada {0}.", cijelo(r.udio)) : ""}</p>}
      {r.ambalaza == null && <Notice>{tr("Ambalaža još nema cijenu. Upiši nabavu s cijenom u Skladištu i ovdje će se sama pojaviti.")}</Notice>}
      {r.prodajna != null && r.poBoci != null && <Notice tone={r.prodajna >= r.poBoci ? "ok" : "warn"}>{tr("Prosječna prodajna cijena boce je {0}. Razlika prema trošku: {1}.", eur(r.prodajna), eur(r.prodajna - r.poBoci))}</Notice>}

      {pr && (pr.kupljenoKg > 0 || pr.vlastitoKg > 0) && (
        <div className="rounded-2xl bg-panel p-4 mb-4" data-prijedlog-grozdja>
          <b className="block mb-1">{tr("Grožđe iz berbe {0}", v.godiste ?? "")}</b>
          <p className="text-[14.5px] text-mute mb-3">{tr("U berbi je upisana sorta {0}.", pr.sorta)}{pr.dijeliSe ? " " + tr("Dijeli se po litrama s drugim vinima iste sorte.") : ""}</p>
          <div className="flex flex-wrap gap-2">
            {pr.kupljenoKg > 0 && <Btn kind="ghost" className="!min-h-11" onClick={() => open({ kind: "trosak", vino: v.id, grozdje: { kg: pr.kupljenoKg, cijena: pr.kupljenoCijena, opis: tr("Kupljeno grožđe") } })}>{tr("Kupljeno: {0} kg", num(pr.kupljenoKg, 0))}</Btn>}
            {pr.vlastitoKg > 0 && <Btn kind="ghost" className="!min-h-11" onClick={() => open({ kind: "trosak", vino: v.id, grozdje: { kg: pr.vlastitoKg, cijena: vlastitaCijena, opis: tr("Vlastito grožđe"), vlastito: true } })}>{tr("Vlastito: {0} kg", num(pr.vlastitoKg, 0))}</Btn>}
          </div>
        </div>
      )}

      <h3 className="font-bold text-lg mb-2">{tr("Troškovi upisani uz ovo vino")}</h3>
      <ul className="rounded-2xl border border-line divide-y divide-line mb-4">
        {r.stavke.map((t) => <RedTroska key={t.id} t={t} onOpen={() => open({ kind: "trosak", id: t.id })} onBrisi={() => save("podrum_troskovi", { obrisano: true }, t.id, tr("Trošak je obrisan (ostaje u Dnevniku)."))} />)}
        {!r.stavke.length && <li className="p-4 text-mute">{tr("Još ništa. Najčešće je to grožđe, a kod barrique vina i bačve.")}</li>}
      </ul>
      <Btn className="w-full" onClick={() => open({ kind: "trosak", vino: v.id })}><Icon n="plus" size={18} />{tr("Trošak za ovo vino")}</Btn>
    </Sheet>
  );
}

/** Upis ili izmjena jednog troška. */
export function TrosakSheet({ id, vino, godiste, grozdje }: { id?: string; vino?: string; godiste?: number; grozdje?: { kg: number; cijena: number | null; opis: string; vlastito?: boolean } }) {
  const { data, save, open, close, userId } = useStore();
  const e = id ? data.troskovi.find((t) => t.id === id) : undefined;
  const br = (n: number | null | undefined) => (n == null ? "" : String(n).replace(".", ","));
  const [na, setNa] = useState<"vino" | "godiste">(e ? (e.vino_id ? "vino" : "godiste") : vino || grozdje ? "vino" : "godiste");
  const vina = data.vina.filter((v) => v.aktivno || v.id === e?.vino_id).sort((a, b) => (b.godiste || 0) - (a.godiste || 0) || a.naziv.localeCompare(b.naziv, "hr"));
  const [f, setF] = useState({
    vino: e?.vino_id || vino || vina[0]?.id || "", godiste: String(e?.godiste ?? godiste ?? new Date().getFullYear()),
    vrsta: (e?.vrsta || (grozdje ? "grozdje" : na === "vino" ? "grozdje" : "rad")) as VrstaTroska, opis: e?.opis || grozdje?.opis || "",
    kolicina: br(e?.kolicina ?? grozdje?.kg), cijena: br(e?.cijena ?? grozdje?.cijena), iznos: br(e?.iznos), datum: e?.datum || today(),
  });
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const mjera = f.vrsta === "grozdje" ? "kg" : f.vrsta === "rad" ? tr("sati") : null;
  const k = parseNum(f.kolicina), c = parseNum(f.cijena);
  const izracun = mjera && k != null && c != null ? Math.round(k * c * 100) / 100 : null;
  const iznos = izracun ?? parseNum(f.iznos);
  const natrag = () => { const v = na === "vino" ? f.vino : e?.vino_id; if (v) open({ kind: "trosak-vino", id: v }); else close(); };

  const spremi = async () => {
    if (na === "vino" && !f.vino) return setErr(tr("Odaberi vino."));
    const g = na === "vino" ? data.vina.find((v) => v.id === f.vino)?.godiste ?? null : Number(f.godiste);
    if (na === "godiste" && !(g && g > 1900 && g < 2200)) return setErr(tr("Upiši godište, npr. 2026."));
    if (iznos == null || iznos < 0) return setErr(mjera ? tr("Upiši količinu i cijenu ili samo iznos.") : tr("Upiši iznos."));
    setBusy(true);
    if (f.vrsta === "grozdje" && grozdje?.vlastito && c != null) lsSet("trosak-vlastito-kg", f.cijena);
    const r = await save("podrum_troskovi", {
      vino_id: na === "vino" ? f.vino : null, godiste: g, vrsta: f.vrsta, opis: f.opis.trim() || null,
      kolicina: izracun != null ? k : null, jedinica: izracun != null ? (f.vrsta === "grozdje" ? "kg" : "h") : null, cijena: izracun != null ? c : null,
      iznos, datum: f.datum || today(), ...(e ? {} : { ime: mojeIme(data, userId), user_id: userId }),
    }, e?.id, tr("Trošak je spremljen."));
    setBusy(false);
    if (r) natrag();
  };

  return (
    <Sheet open onClose={close} title={e ? tr("Izmijeni trošak") : tr("Upiši trošak")}>
      <Field label={tr("Na što se odnosi?")}>
        <Seg value={na} onChange={(x) => { setNa(x); if (!e && !grozdje) setF({ ...f, vrsta: x === "vino" ? "grozdje" : "rad" }); }} options={[["vino", "Jedno vino"], ["godiste", "Cijelo godište"]]} />
      </Field>
      {na === "vino" ? (
        <Field label={tr("Vino")} htmlFor="tv"><Select id="tv" value={f.vino} onChange={(x) => setF({ ...f, vino: x.target.value })}>{vina.map((v) => <option key={v.id} value={v.id}>{vinoIme(v)}</option>)}</Select></Field>
      ) : (
        <Field label={tr("Godište (berba)")} help={tr("Dijeli se na sva vina tog godišta, po litrama.")} htmlFor="tg"><Input id="tg" inputMode="numeric" value={f.godiste} onChange={(x) => setF({ ...f, godiste: x.target.value.replace(/\D/g, "").slice(0, 4) })} /></Field>
      )}
      <Field label={tr("Vrsta troška")} htmlFor="tvr"><Select id="tvr" value={f.vrsta} onChange={(x) => setF({ ...f, vrsta: x.target.value as VrstaTroska })}>{VRSTE_TROSKA.map(([kk, l]) => <option key={kk} value={kk}>{tr(l)}</option>)}</Select></Field>
      <Field label={tr("Opis")} htmlFor="to"><Input id="to" value={f.opis} onChange={(x) => setF({ ...f, opis: x.target.value })} placeholder={f.vrsta === "rad" ? tr("npr. rad u podrumu, berači") : f.vrsta === "rezije" ? tr("npr. struja i voda") : f.vrsta === "oprema" ? tr("npr. nove barrique bačve, udio") : ""} /></Field>
      {mjera && (
        <div className="grid grid-cols-2 gap-2">
          <Field label={f.vrsta === "grozdje" ? tr("Količina") : tr("Sati")} htmlFor="tk"><NumInput id="tk" value={f.kolicina} onChange={(x) => setF({ ...f, kolicina: x })} unit={mjera} /></Field>
          <Field label={f.vrsta === "grozdje" ? tr("Cijena po kg") : tr("Cijena sata")} htmlFor="tc"><NumInput id="tc" value={f.cijena} onChange={(x) => setF({ ...f, cijena: x })} unit={valuta()} /></Field>
        </div>
      )}
      {izracun != null ? (
        <div className="rounded-xl bg-wine/5 border border-wine/20 px-4 py-3 mb-4"><span className="text-mute">{tr("Iznos")}</span> <b className="tabular text-[18px]">{eur(izracun)}</b></div>
      ) : (
        <Field label={tr("Iznos")} help={mjera ? tr("Ako ne znaš količinu i cijenu, upiši samo ukupni iznos.") : undefined} htmlFor="ti"><NumInput id="ti" value={f.iznos} onChange={(x) => setF({ ...f, iznos: x })} unit={valuta()} /></Field>
      )}
      <Field label={tr("Datum")} htmlFor="td"><Input id="td" type="date" value={f.datum} onChange={(x) => setF({ ...f, datum: x.target.value })} /></Field>
      {err && <Notice tone="error">{err}</Notice>}
      <Btn className="w-full" disabled={busy} onClick={spremi}>{busy ? tr("Spremam…") : tr("Spremi trošak")}</Btn>
    </Sheet>
  );
}

/** Kratki sažetak na kartici vina. */
export function TrosakNaVinu({ id }: { id: string }) {
  const { data, open } = useStore();
  const r = useMemo(() => obracun(data).vina.get(id), [data, id]);
  if (!r || !imaDio("troskovi")) return null;
  return (
    <button onClick={() => open({ kind: "trosak-vino", id })} className="w-full text-left rounded-2xl border border-line px-4 py-3 mb-5 hover:bg-stone-50 flex items-center gap-3">
      <span className="flex-1 min-w-0"><b className="block">{tr("Trošak po boci")}</b>
        <span className="block text-[14px] text-mute">{r.poBoci != null ? tr("{0} po litri, od čega se sastoji vidi ovdje", eur(r.poLitri || 0)) : tr("Upiši grožđe i ostale troškove da vidiš koliko te košta boca.")}</span></span>
      {r.poBoci != null && <span className="font-cond font-bold text-[26px] tabular whitespace-nowrap">{eur(r.poBoci)}</span>}
      <Icon n="strelica" className="text-mute" />
    </button>
  );
}

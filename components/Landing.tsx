"use client";
import { PRAVNO_OBJAVLJENO } from "@/lib/tvrtka";
import { useEffect, useMemo, useState } from "react";
import { JEZICI, T, type Jezik } from "@/lib/jezici";
import { TRZISTA, trziste as profil, znakValute, type Trziste } from "@/lib/trzista";
import { PREDLOSCI, uPodatke } from "@/lib/predlosci";
import { num, vinoIme } from "@/lib/format";
import type { Posuda } from "@/lib/types";
import { PosudaCrtez, oblikPosude, razinaPosude } from "./Vessel";
import { PlanBacve, PlanTankovi, bacveSazetak } from "./PlanPodruma";
import { Kontakt } from "./Vodic";

type Props = {
  jezik: Jezik; setJezik: (j: Jezik) => void;
  trziste: Trziste; setTrziste: (t: Trziste) => void;
  /** tržište koje predlažemo prema signalu države; null ako nema prijedloga */
  prijedlog: Trziste | null; odbaciPrijedlog: () => void;
  /** nemamo ni poveznicu, ni raniji izbor, ni signal: ponudi brz ručni izbor */
  pitajDrzavu: boolean;
  onDemo: () => void; onPrijava: () => void;
  /** odabir plaćanja: prijava, naziv vinarije, pa Stripe za taj plan */
  onPlan: (plan: "mjesecno" | "godisnje") => void;
};

const W = "max-w-[1120px] mx-auto px-4 md:px-8";
const izbornik = "bg-white border border-line rounded-lg min-h-11 px-2 text-[15px] text-ink max-sm:flex-1 max-sm:min-w-0";

/** Nazivi pravnih stranica u podnožju. Sami dokumenti su zasad na hrvatskom. */
const PRAVNO: Record<string, [string, string]> = {
  hr: ["Uvjeti korištenja", "Pravila privatnosti"], en: ["Terms of use (Croatian)", "Privacy policy (Croatian)"], sl: ["Pogoji uporabe (v hrvaščini)", "Pravilnik o zasebnosti (v hrvaščini)"],
  sr: ["Uslovi korišćenja (na hrvatskom)", "Pravila privatnosti (na hrvatskom)"], mk: ["Услови за користење (на хрватски)", "Правила за приватност (на хрватски)"], sq: ["Kushtet e përdorimit (në kroatisht)", "Rregullat e privatësisë (në kroatisht)"],
};

export default function Landing({ jezik, setJezik, trziste, setTrziste, prijedlog, odbaciPrijedlog, pitajDrzavu, onDemo, onPrijava, onPlan }: Props) {
  const uzak = useUzak();
  const t = T[jezik];
  const tr = profil(trziste)!;
  const pr = PREDLOSCI[tr.predlozak];
  const d = useMemo(() => uPodatke(pr), [pr]);
  const vino = (id: string | null) => d.vina.find((v) => v.id === id);
  const po = (o: string) => d.posude.find((p) => p.oznaka === o);
  const [odabrana, setOdabrana] = useState<string | null>(null);
  const sel = d.posude.find((p) => p.id === odabrana) || po(pr.istaknuto[0])!;

  // dio stvarnog plana: prva prostorija, betonske posude, drvena posuda i prvi red bačava
  const tankovi = d.posude.filter((p) => p.vrsta === "tank");
  const max = Math.max(1000, ...tankovi.map((p) => p.litraza || 0));
  const izbor = ["T2", "T3", "B1", "J1", "V1", "T7"].map(po).filter((p): p is NonNullable<typeof p> => !!p && p.vrsta === "tank");
  const sveBacve = d.posude.filter((p) => p.vrsta === "bacva");
  const bacve = [...sveBacve.slice(0, 8), ...sveBacve.slice(-4)];

  const iz = po(pr.tijek.iz)!, u = po(pr.tijek.u)!;
  const boca = Math.floor((iz.litara || 0) / 0.75);
  const x = { iz: iz.oznaka, u: u.oznaka, l: num(iz.litara, 0), vino: vinoIme(vino(iz.vino_id)), boca: num(boca, 0) };
  const bojaTijeka = vino(iz.vino_id)?.boja || "#999";
  const koraci = [t.tijek.k1(x), t.tijek.k2(x), t.tijek.k3(x)];
  const gumb = "inline-flex items-center justify-center rounded-xl px-5 min-h-13 bg-wine text-white font-bold text-[17px] hover:bg-wine-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-wine";

  return (
    <main className="min-h-dvh bg-paper text-ink">
      <header className="border-b border-line bg-paper">
        <div className={`${W} py-2.5 sm:py-3 flex flex-wrap items-center gap-2`}>
          <img src="/icon.svg" alt="" className="w-9 h-9 rounded-xl" />
          <span className="font-bold text-xl tracking-tight mr-auto">Podrum</span>
          <button onClick={onPrijava} className="order-last min-h-11 px-3 rounded-lg font-semibold border border-ink/80 hover:bg-white whitespace-nowrap max-sm:order-none">{t.nav.prijava}</button>
          <span className="basis-full sm:hidden" />
          <label className="sr-only" htmlFor="trziste">{t.nav.drzava}</label>
          <select id="trziste" value={trziste} onChange={(e) => { setOdabrana(null); setTrziste(e.target.value as Trziste); }} className={izbornik}>
            {TRZISTA.map((m) => <option key={m.kod} value={m.kod}>{m.naziv}</option>)}
          </select>
          <label className="sr-only" htmlFor="jezik">{t.nav.jezik}</label>
          <select id="jezik" value={jezik} onChange={(e) => setJezik(e.target.value as Jezik)} className={izbornik}>
            {JEZICI.map((j) => <option key={j.kod} value={j.kod}>{j.naziv}</option>)}
          </select>
        </div>
      </header>

      {prijedlog && prijedlog !== trziste && (
        <div className="border-b border-line bg-white" role="status">
          <div className={`${W} py-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px]`}>
            <span>{t.prijedlog.pitanje(profil(prijedlog)!.naziv)}</span>
            <button onClick={() => { setOdabrana(null); setTrziste(prijedlog); }} className="font-semibold text-wine underline underline-offset-2 min-h-9">{t.prijedlog.da}</button>
            <button onClick={odbaciPrijedlog} className="text-mute underline underline-offset-2 min-h-9">{t.prijedlog.ne}</button>
          </div>
        </div>
      )}

      <section className={`${W} pt-6 md:pt-14 pb-10 md:pb-20 grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-5 lg:gap-12 items-start`}>
        <div className="lg:pt-6">
          <h1 className="text-[32px] sm:text-[36px] md:text-[52px] font-bold leading-[1.04] tracking-tight">{t.hero.naslov}</h1>
          <p className="text-mute text-[17px] md:text-xl mt-3 md:mt-4 max-w-[32rem]">{t.hero.podnaslov}</p>
          {pitajDrzavu && (
            <div className="mt-5">
              <p className="font-semibold mb-2">{t.prijedlog.odakle}</p>
              <div className="flex flex-wrap gap-1.5">
                {TRZISTA.map((m) => (
                  <button key={m.kod} onClick={() => { setOdabrana(null); setTrziste(m.kod); }} aria-pressed={m.kod === trziste}
                    className={`min-h-10 px-3 rounded-full border text-[15px] font-semibold ${m.kod === trziste ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink/50"}`}>{m.naziv}</button>
                ))}
              </div>
            </div>
          )}
          <div className="hidden lg:block mt-8">
            <button onClick={onDemo} className={gumb}>{t.hero.demo}</button>
            <p className="text-mute text-[15px] mt-3">{t.hero.sitno}</p>
            {t.appJezik && <p className="text-mute text-[14px] mt-1">{t.appJezik}</p>}
            <ul className="mt-8 border-t border-line max-w-[30rem]">
              {t.hero.cinjenice.map((c) => <li key={c} className="py-2.5 border-b border-line text-[15.5px]">{c}</li>)}
            </ul>
          </div>
        </div>

        <div data-plan className="rounded-2xl border border-line bg-white">
          <div className="px-4 md:px-5 pt-4 pb-3 flex flex-wrap items-baseline gap-x-3">
            <p className="font-semibold text-[15px] mr-auto">{t.hero.plan(pr.naziv, pr.mjesto)}</p>
            <p className="text-mute text-[14px]">{t.hero.dodirni}</p>
          </div>
          <div className="bg-panel border-y border-line">
            <div className="px-1.5 md:px-3 pt-3">
              <div className="border-b-[5px] border-line">
                <PlanTankovi tankovi={izbor} max={max} vino={vino} onOdaberi={(p) => setOdabrana(p.id)} odabrana={sel.id} t={t.plan} s={uzak ? 0.7 : 0.82} />
              </div>
            </div>
            <div className="px-2 md:px-3 py-3">
              <PlanBacve bacve={bacve} vino={vino} onOdaberi={(p) => setOdabrana(p.id)} odabrana={sel.id} t={t.plan} />
              <p className="px-1.5 pt-1 text-[13px] text-mute">{t.plan.bacva}: {bacveSazetak(sveBacve, t.plan)}</p>
            </div>
          </div>
          <Sazetak p={sel} jezik={jezik} vinoNaziv={vinoIme(vino(sel.vino_id))} boja={vino(sel.vino_id)?.boja || "#9a9a9a"} max={max} soba={d.prostorije.find((r) => r.id === sel.prostorija_id)?.naziv || ""} />
          <div className="lg:hidden px-3 pb-4 text-[14px] text-mute">
            <p>{t.hero.sitno}</p>
            {t.appJezik && <p className="mt-1">{t.appJezik}</p>}
          </div>
        </div>
      </section>

      <Ciklus t={t.ciklus} />

      <section>
        <div className={`${W} py-14 md:py-20`}>
          <h2 className="text-[28px] md:text-[36px] font-bold tracking-tight">{t.tijek.naslov}</h2>
          <p className="text-mute text-lg mt-2 max-w-[40rem]">{t.tijek.uvod}</p>
          <ol className="mt-8 grid md:grid-cols-3 gap-8 md:gap-6">
            {koraci.map(([n, o], i) => (
              <li key={n} className="md:border-l md:border-line md:pl-6 first:md:border-l-0 first:md:pl-0">
                <div className="h-[104px] flex items-end gap-3" aria-hidden>
                  {i === 0 && <><PosudaCrtez p={{ ...iz, litara: 0 }} boja={bojaTijeka} max={max} s={0.62} detalj={1} /><Strelica /><PosudaCrtez p={{ ...u, litara: iz.litara }} boja={bojaTijeka} max={max} s={0.62} detalj={1} /></>}
                  {i === 1 && <><PosudaCrtez p={{ ...u, litara: 0 }} boja={bojaTijeka} max={max} s={0.62} detalj={1} /><Strelica /><Boce boja={bojaTijeka} /></>}
                  {i === 2 && <div><div className="font-cond font-bold text-[56px] leading-none tabular">{x.boca}</div><div className="mt-1"><Boce boja={bojaTijeka} n={9} /></div></div>}
                </div>
                <h3 className="text-xl font-bold mt-4"><span className="text-wine tabular">{i + 1}.</span> {n}</h3>
                <p className="text-mute mt-1">{o}</p>
              </li>
            ))}
          </ol>
          <p className="mt-10 max-w-[44rem]">{t.tijek.nadogradnje}</p>
        </div>
      </section>

      <section className="bg-white border-y border-line">
        <div className={`${W} py-14 md:py-20 grid lg:grid-cols-2 gap-x-14 gap-y-12`}>
        <div>
          <h2 className="text-[26px] md:text-[30px] font-bold tracking-tight mb-5">{t.uvoz.naslov}</h2>
          <h3 className="text-lg font-bold">{t.uvoz.usluga[0]}</h3>
          <p className="text-mute mt-1 mb-5">{t.uvoz.usluga[1]}</p>
          <h3 className="text-lg font-bold">{t.uvoz.sam[0]}</h3>
          <p className="text-mute mt-1">{t.uvoz.sam[1]}</p>
        </div>
        <div data-trziste={trziste}>
          <h2 className="text-[26px] md:text-[30px] font-bold tracking-tight mb-5">{t.drzava.naslov(tr.naziv)}</h2>
          <ul className="space-y-3 text-[16.5px]">
            <li>{tr.predlozak === "zajednicki" ? t.drzava.zajednicki(pr.naziv) : t.drzava.puni(pr.naziv, pr.mjesto)}</li>
            <li>{tr.obrasci.izjaveHR ? t.drzava.izjave : t.drzava.pilot}</li>
            <li>{t.drzava.valuta(znakValute(tr.valutaZapisa))}</li>
          </ul>
        </div>
        </div>
      </section>

      <section>
        <div className={`${W} py-14 md:py-20 grid lg:grid-cols-2 gap-x-14 gap-y-12`}>
          <div>
            <h2 className="text-[28px] md:text-[36px] font-bold tracking-tight mb-5">{t.cijena.naslov}</h2>
            <div className="grid sm:grid-cols-2 gap-3 max-w-[34rem]">
              <div className="rounded-2xl border border-line p-4 flex flex-col">
                <div><span className="font-cond font-bold text-[52px] leading-none">{t.cijena.mj}</span><span className="text-mute ml-2">{t.cijena.mjPo}</span></div>
                <button onClick={() => onPlan("mjesecno")} data-plan-gumb="mjesecno" className="mt-4 inline-flex items-center justify-center rounded-xl px-4 min-h-12 border border-ink font-bold hover:bg-panel focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-wine">{t.cijena.kreniMj}</button>
              </div>
              <div className="rounded-2xl border-2 border-wine p-4 flex flex-col">
                <div><span className="font-cond font-bold text-[52px] leading-none text-wine">{t.cijena.god}</span><span className="text-mute ml-2">{t.cijena.godPo}</span></div>
                <button onClick={() => onPlan("godisnje")} data-plan-gumb="godisnje" className="mt-4 inline-flex items-center justify-center rounded-xl px-4 min-h-12 bg-wine text-white font-bold hover:bg-wine-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-wine">{t.cijena.kreniGod}</button>
              </div>
            </div>
            <p className="mt-4 max-w-[34rem]">{t.cijena.napomena} {t.cijena.kako}</p>
            <p className="text-mute mt-2 max-w-[34rem]">{t.cijena.odvojeno}</p>
            <button onClick={onDemo} className="mt-4 font-semibold text-wine underline underline-offset-2 min-h-11">{t.cijena.demo}</button>
          </div>
          <div>
            <h2 className="text-[28px] md:text-[36px] font-bold tracking-tight mb-3">{t.pitanja.naslov}</h2>
            <div className="divide-y divide-line border-y border-line">
              {t.pitanja.lista.map(([q, a]) => (
                <details key={q} className="group py-3.5">
                  <summary className="cursor-pointer list-none flex justify-between gap-4 font-semibold text-[17px] min-h-8">
                    {q}<span aria-hidden className="text-wine transition-transform group-open:rotate-45">+</span>
                  </summary>
                  <p className="text-mute mt-2">{a}</p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="bg-white border-t border-line"><div className={`${W} py-12 md:py-16`}>
        <h2 className="text-[26px] md:text-[30px] font-bold tracking-tight">{t.kontakt.naslov}</h2>
        <p className="text-mute text-lg mt-2 mb-4 max-w-[36rem]">{t.kontakt.tekst}</p>
        <Kontakt />
      </div></section>

      <div className="lg:hidden sticky bottom-0 z-20 border-t border-line bg-paper/95 backdrop-blur px-4 pt-2 pb-[max(8px,env(safe-area-inset-bottom))]">
        <button onClick={onDemo} className={`${gumb} w-full !min-h-12 !text-[16px]`}>{t.hero.demo}</button>
      </div>

      <footer className="border-t border-line">
        <div className={`${W} py-8 text-sm text-mute flex flex-wrap gap-x-4 gap-y-1`}>
          <span>{t.podnozje}</span>
          {PRAVNO_OBJAVLJENO && <><a className="underline" href="/uvjeti">{PRAVNO[jezik]?.[0] || PRAVNO.en[0]}</a><a className="underline" href="/privatnost">{PRAVNO[jezik]?.[1] || PRAVNO.en[1]}</a></>}
        </div>
      </footer>
    </main>
  );
}

/** Krug jedne berbe, od rezidbe do boce i natrag. Osam koraka na prstenu; odabrani korak kaže što se tada upisuje. */
function Ciklus({ t }: { t: { naslov: string; uvod: string; krug: [string, string, string][]; opet: string } }) {
  const [i, setI] = useState(0);
  const n = t.krug.length, R = 150, C = 190;
  const tocka = (k: number, r = R) => { const a = (k / n) * 2 * Math.PI - Math.PI / 2; return [C + r * Math.cos(a), C + r * Math.sin(a)] as const; };
  const luk = (k: number) => { const [x0, y0] = tocka(k), [x1, y1] = tocka(k + 1); return `M${x0} ${y0} A${R} ${R} 0 0 1 ${x1} ${y1}`; };
  return (
    <section className="bg-white border-y border-line" data-ciklus>
      <div className={`${W} py-14 md:py-20`}>
        <h2 className="text-[28px] md:text-[40px] font-bold tracking-tight leading-[1.08] max-w-[22ch]">{t.naslov}</h2>
        <p className="text-mute text-lg mt-3 max-w-[40rem]">{t.uvod}</p>
        <div className="mt-8 md:mt-10 grid lg:grid-cols-[380px_minmax(0,1fr)] gap-8 lg:gap-14 items-start">
          <div className="mx-auto w-full max-w-[300px] lg:max-w-none lg:sticky lg:top-6">
            <svg viewBox="0 0 380 380" className="w-full h-auto" role="img" aria-label={t.naslov}>
              <circle cx={C} cy={C} r={R} fill="none" stroke="#e7e1d9" strokeWidth="14" />
              {Array.from({ length: i + 1 }, (_, k) => <path key={k} d={luk(k)} fill="none" stroke="#7d1631" strokeWidth="14" strokeOpacity={k === i ? 1 : 0.28} />)}
              {t.krug.map(([naziv], k) => {
                const [x, y] = tocka(k), on = k === i;
                return (
                  <g key={naziv} onClick={() => setI(k)} className="cursor-pointer">
                    <circle cx={x} cy={y} r="26" fill="transparent" />
                    <circle cx={x} cy={y} r={on ? 19 : 15} fill={on ? "#7d1631" : "#fff"} stroke={on ? "#7d1631" : "#26231f"} strokeWidth="2" />
                    <text x={x} y={y + 5.5} textAnchor="middle" fontSize="15" fontWeight="700" fontFamily="Archivo, sans-serif" fill={on ? "#fff" : "#26231f"}>{k + 1}</text>
                  </g>
                );
              })}
              <text x={C} y={C - 8} textAnchor="middle" fontSize="13" fontFamily="Archivo, sans-serif" fill="#6b625a">{t.krug[i][1]}</text>
              <foreignObject x={C - 100} y={C - 2} width="200" height="70"><div className="text-center font-bold text-[21px] leading-tight">{t.krug[i][0]}</div></foreignObject>
            </svg>
          </div>
          <ol>
            {t.krug.map(([naziv, kada, tekst], k) => {
              const on = k === i;
              return (
                <li key={naziv} className="border-b border-line first:border-t">
                  <button onClick={() => setI(k)} aria-expanded={on} className="w-full text-left py-3 grid grid-cols-[2rem_1fr] gap-x-2 items-baseline focus-visible:outline-2 focus-visible:outline-wine">
                    <span className={`font-cond font-bold text-[22px] leading-none tabular ${on ? "text-wine" : "text-mute"}`}>{k + 1}</span>
                    <span className="flex flex-wrap items-baseline gap-x-3"><span className={`font-bold text-[18px] ${on ? "text-wine" : ""}`}>{naziv}</span><span className="text-mute text-[14.5px]">{kada}</span></span>
                    {on && <span className="col-start-2 mt-1.5 text-[16px] leading-relaxed max-w-[40rem]">{tekst}</span>}
                  </button>
                </li>
              );
            })}
            <li className="py-3 grid grid-cols-[2rem_1fr] gap-x-2 text-mute"><span aria-hidden className="text-[18px] leading-none">↻</span><button onClick={() => setI(0)} className="text-left underline underline-offset-2">{t.opet}</button></li>
          </ol>
        </div>
      </div>
    </section>
  );
}

/** Kratak sažetak odabrane posude: isti podaci koje u aplikaciji otvara kartica posude. */
function Sazetak({ p, jezik, vinoNaziv, boja, max, soba }: { p: Posuda; jezik: Jezik; vinoNaziv: string; boja: string; max: number; soba: string }) {
  const t = T[jezik];
  const r = razinaPosude(p);
  const ime = p.vrsta === "bacva" ? `${t.plan.bacva} ${p.oznaka}` : p.oznaka;
  const slobodno = p.litraza != null && p.litara != null ? Math.max(0, p.litraza - p.litara) : null;
  return (
    <div data-sazetak className="px-3 md:px-5 py-4 flex gap-3 md:gap-4 items-end" aria-live="polite">
      <div className="shrink-0 w-[84px] md:w-[96px] flex justify-center"><PosudaCrtez p={p} boja={boja} max={max} s={p.vrsta === "bacva" ? 1.7 : 1.15} detalj={2} /></div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <span className="font-cond font-bold text-[30px] leading-none">{ime}</span>
          <span className="text-mute text-[15px]">{t.plan.oblik[oblikPosude(p)]}{soba ? `, ${soba}` : ""}</span>
        </div>
        <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-[15.5px]">
          <dt className="text-mute">{t.sazetak.vino}</dt><dd className="font-semibold">{r.stanje === "prazno" ? "–" : vinoNaziv}</dd>
          <dt className="text-mute">{t.sazetak.kolicina}</dt>
          <dd className="font-semibold tabular">{r.stanje === "nepoznato" ? t.plan.nepoznato : r.stanje === "prazno" ? t.plan.prazno : `${num(p.litara, 0)} L${r.posto != null ? ` (${r.posto} %)` : ""}`}</dd>
          <dt className="text-mute">{t.sazetak.kapacitet}</dt><dd className="tabular">{p.litraza ? `${num(p.litraza, 0)} L` : "?"}{slobodno ? `, ${t.sazetak.slobodno.toLowerCase()} ${num(slobodno, 0)} L` : ""}</dd>
        </dl>
        {p.status !== "ok" && <p className="mt-1.5 inline-block rounded border border-ink/70 px-1.5 text-[14px] font-semibold">{t.plan.status[p.status]}</p>}
        <p className="text-mute text-[14px] mt-2">{t.sazetak.uDemu}</p>
      </div>
    </div>
  );
}

/** Uzak zaslon (mobitel): posude se crtaju malo manje da ih stane četiri u red. */
function useUzak() {
  const [u, setU] = useState(false);
  useEffect(() => { const m = window.matchMedia("(max-width: 520px)"); const f = () => setU(m.matches); f(); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, []);
  return u;
}

function Strelica() {
  return <svg width="28" height="14" viewBox="0 0 28 14" className="mb-6 text-mute shrink-0"><path d="M1 7h24M20 2l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}
function Boce({ boja, n = 5 }: { boja: string; n?: number }) {
  return (
    <svg width={n * 13} height="40" viewBox={`0 0 ${n * 13} 40`}>
      {Array.from({ length: n }, (_, i) => (
        <g key={i} transform={`translate(${i * 13} 0)`}>
          <path d="M4.2 1h2.6v9c0 2 2.7 3 2.7 6.5V37a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V16.5C1.5 13 4.2 12 4.2 10z" fill="#3d4a3a" stroke="#262f24" strokeWidth="1" />
          <rect x="1.9" y="21" width="7.2" height="9" fill="#f3efe8" /><rect x="1.9" y="27.4" width="7.2" height="1.6" fill={boja} />
        </g>
      ))}
    </svg>
  );
}

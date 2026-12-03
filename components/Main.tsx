"use client";
import { tr } from "@/lib/i18n";
import { useEffect, useState } from "react";
import { imaDio, useStore } from "@/lib/store";
import Podrum from "./Podrum";
import Vina from "./Vina";
import BerbaView from "./Berba";
import ProdajaView from "./Prodaja";
import Dnevnik from "./Dnevnik";
import Postavke from "./Postavke";
import Pomoc from "./Pomoc";
import Slozi from "./Slozi";
import Pregled from "./Pregled";
import Zadaci, { ZadatakSheet } from "./Zadaci";
import Vinograd, { ParcelaSheet, ZastitaSheet, AnalizaGrozdjaSheet } from "./Vinograd";
import Izvjestaji from "./Izvjestaji";
import Etikete, { EtiketaSheet } from "./Etikete";
import { DobavljacSheet } from "./Otkup";
import { MjerenjeSheet } from "./Mjerenja";
import { sb } from "@/lib/supabase";
import { PosudaSheet, GrupaSheet, NovaPosudaSheet, MasovnoSredstvo } from "./PosudaSheet";
import { VinoSheet } from "./Vina";
import { BerbaSheet } from "./Berba";
import { UnosSheet } from "./Unos";
import { ProdajBoce } from "./Prodaja";
import ArhivaView, { ArhivaNova, ArhivaSheet } from "./Arhiva";
import Icon from "./Icon";
import { IzjavaBerbaSheet } from "./IzjavaBerba";
import Vodic, { MAIL_LINK, WA_BROJ, WA_LINK, pokreniVodic } from "./Vodic";
import { trzisteVinarije } from "@/lib/vinarija-trziste";
import { predlozakPoId } from "@/lib/predlosci";
import { JEZICI, type Jezik } from "@/lib/jezici";
import Troskovi, { TrosakSheet, TrosakVinoSheet } from "./Troskovi";
import TrakaVeze from "./Veza";
import { UvozSheet } from "./Uvoz";
import { UvozAnalizaSheet } from "./UvozAnaliza";
import SkladisteView, { MaterijalSheet, NabavaSheet, SerijaSheet, UnosBocaSheet } from "./Skladiste";

type Item = { k: string; l: string; d: string };
const GRUPE: { g: string; items: Item[] }[] = [
  { g: "", items: [{ k: "pregled", l: tr("Pregled"), d: tr("Sve važno na jednom mjestu") }] },
  { g: tr("Proizvodnja"), items: [
    { k: "podrum", l: tr("Podrum"), d: tr("Tankovi, bačve i što je u njima") },
    { k: "vina", l: tr("Vina"), d: tr("Sva vina, analize i povijest") },
    { k: "vinograd", l: tr("Vinograd"), d: tr("Karta, prskanja, dozrijevanje") },
    { k: "berba", l: tr("Berba i otkup"), d: tr("Dovozi grožđa, dobavljači, obračun") },
  ] },
  { g: tr("Prodaja"), items: [
    { k: "prodaja", l: tr("Prodaja"), d: tr("Zaliha boca, izlazi, kupci") },
    { k: "skladiste", l: tr("Skladište"), d: tr("Boce na odležavanju i ambalaža") },
    { k: "troskovi", l: tr("Trošak po boci"), d: tr("Što te košta litra i boca svakog vina") },
    { k: "arhiva", l: tr("Arhiva"), d: tr("Arhivska vina i kušanja") },
    { k: "etikete", l: tr("E-etikete"), d: tr("QR sa sastojcima za boce") },
  ] },
  { g: "Rad", items: [
    { k: "zadaci", l: tr("Zadaci"), d: tr("Radni nalozi za podrum i vinograd") },
    { k: "izvjestaji", l: tr("Izvještaji"), d: tr("AGRONET izjave i izvoz u Excel") },
    { k: "dnevnik", l: tr("Dnevnik"), d: tr("Tko je što i kada upisao") },
  ] },
];
const DNO: Item[] = [
  { k: "postavke", l: tr("Postavke"), d: tr("Prostorije, posude, članovi") },
  { k: "pomoc", l: tr("Pomoć"), d: tr("Kratke upute") },
];
const nudiSe = (k: string) => k !== "troskovi" || imaDio("troskovi");
const SVE = [...GRUPE.flatMap((g) => g.items), ...DNO, { k: "slozi", l: tr("Složi podrum"), d: "" }, { k: "vise", l: tr("Više"), d: "" }];
const MOB = ["pregled", "podrum", "vinograd", "zadaci", "vise"];

export default function Main({ email, vinarije, onSwitch, onNew, onReload, jezik, setJezik, gost, onKupi, onIzlaz }: { jezik: Jezik; setJezik: (j: Jezik) => void; gost?: boolean; onKupi?: (plan: "mjesecno" | "godisnje") => void; onIzlaz?: () => void; email: string; vinarije: { id: string; naziv: string }[]; onSwitch: (id: string) => void; onNew: () => void; onReload: (id: string) => void }) {
  const { data, toast, setToast, undo, panel, close, open, userId } = useStore();
  const [view, setView] = useState<string>("pregled");

  useEffect(() => {
    const h = location.hash.replace("#", "");
    if (SVE.some((x) => x.k === h)) setView(h);
    const qr = h.match(/^p=([0-9a-f-]{36})$/);
    if (qr && data.posude.some((p) => p.id === qr[1])) { setView("podrum"); setTimeout(() => open({ kind: "posuda", id: qr[1] }), 0); }
    if (!data.posude.some((p) => p.aktivna)) setView("slozi");
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    try { if (location.hash !== "#" + view) history.pushState(null, "", "#" + view); } catch {}
    window.scrollTo(0, 0);
  }, [view]);
  useEffect(() => {
    const f = () => {
      const h = location.hash.replace("#", "");
      if (SVE.some((x) => x.k === h)) { close(); setView(h); return; }
      const qr = h.match(/^p=([0-9a-f-]{36})$/);
      if (qr) { setView("podrum"); setTimeout(() => open({ kind: "posuda", id: qr[1] }), 0); }
    };
    window.addEventListener("hashchange", f); window.addEventListener("popstate", f);
    return () => { window.removeEventListener("hashchange", f); window.removeEventListener("popstate", f); };
  }, [close, open]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), toast.error ? 9000 : 8000);
    return () => clearTimeout(t);
  }, [toast, setToast]);

  // nova verzija aplikacije: ponudi osvježavanje
  const [nova, setNova] = useState(false);
  useEffect(() => {
    let prva: string | null = null;
    const provjeri = async () => {
      try { const j = await (await fetch("/api/verzija", { cache: "no-store" })).json(); if (prva == null) prva = j.v; else if (j.v !== prva) setNova(true); } catch { /* */ }
    };
    provjeri();
    const t = setInterval(provjeri, 10 * 60e3);
    const f = () => document.visibilityState === "visible" && provjeri();
    document.addEventListener("visibilitychange", f);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", f); };
  }, []);

  const go = (v: string) => { close(); setToast(null); setView(v); };
  // koje tržište demo prikazuje i što je za njega dostupno, kratko i točno
  const tv = trzisteVinarije(data.vinarija), prDemo = predlozakPoId(data.vinarija.kopija_od);
  const demoOpis = !data.vinarija.kopija_od ? "" : prDemo?.kljuc === "zajednicki" && tv.profil.kod !== "hr" ? ` · ${tv.profil.naziv}: ${tr("zajednički primjer, lokalne evidencije su u pripremi")}`
    : tv.profil.obrasci.izjaveHR ? ` · ${tv.profil.naziv}` : ` · ${tv.profil.naziv}: ${tr("lokalne evidencije su u pripremi")}`;
  const v = data.vinarija;
  const ispocetka = async () => {
    const r = await sb.rpc("podrum_demo_ispocetka", { p_vinarija: v.id });
    if (r.error) return setToast({ text: r.error.message, error: true });
    onReload(r.data as string);
  };
  const otvoreni = data.zadaci.filter((z) => z.status === "otvoren" || z.status === "u_tijeku");
  const moji = otvoreni.filter((z) => !z.dodijeljeno || z.dodijeljeno === userId).length;
  const naslov = tr(SVE.find((x) => x.k === view)?.l || "");
  const isMore = !MOB.includes(view);

  const NavBtn = ({ it }: { it: Item }) => {
    const on = view === it.k;
    return (
      <button onClick={() => go(it.k)} aria-current={on ? "page" : undefined}
        className={`w-full flex items-center gap-3 rounded-xl px-3 h-10 text-[15px] font-semibold transition-colors ${on ? "bg-wine text-white shadow-sm" : "text-ink/80 hover:bg-stone-100"}`}>
        <Icon n={it.k} size={19} className={on ? "" : "text-mute"} />
        <span className="flex-1 text-left">{tr(it.l)}</span>
        {it.k === "zadaci" && moji > 0 && <span className={`min-w-6 h-6 px-1.5 rounded-full text-[12px] grid place-items-center ${on ? "bg-white/25" : "bg-wine/10 text-wine"}`}>{moji}</span>}
      </button>
    );
  };

  return (
    <div className="min-h-dvh md:flex">
      <a href="#sadrzaj" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:bg-ink focus:text-white focus:px-4 focus:py-2 focus:rounded-lg">{tr("Preskoči na sadržaj")}</a>

      <aside className="hidden md:flex md:flex-col w-[244px] shrink-0 h-dvh sticky top-0 border-r border-line bg-[#fbf9f6]" aria-label={tr("Glavni izbornik")}>
        <div className="flex items-center gap-2.5 px-4 h-16 border-b border-line">
          <img src="/icon.svg" alt="" className="w-9 h-9 rounded-xl" />
          <div className="min-w-0">
            <div className="text-[12px] uppercase tracking-wider text-mute font-semibold leading-none mb-1">{tr("Podrum")}</div>
            <div className="font-bold leading-tight truncate" title={v.naziv}>{v.naziv}</div>
          </div>
        </div>
        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-4">
          {GRUPE.map((g) => (
            <div key={g.g || "x"}>
              {g.g && <div className="px-3 mb-1 text-[12px] font-semibold text-mute">{tr(g.g)}</div>}
              <div className="space-y-0.5">{g.items.filter((it) => nudiSe(it.k)).map((it) => <NavBtn key={it.k} it={it} />)}</div>
            </div>
          ))}
        </nav>
        <div className="px-3 py-3 border-t border-line space-y-0.5">
          {DNO.map((it) => <NavBtn key={it.k} it={it} />)}
          <div className="px-3 pt-2 text-[12px] text-mute truncate" title={email}>{email}</div>
        </div>
      </aside>

      <div className="flex-1 min-w-0">
        <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-line">
          <div className="max-w-[1200px] mx-auto px-4 md:px-8 flex items-center gap-3 h-14 md:h-16">
            <img src="/icon.svg" alt="" className="w-8 h-8 rounded-lg md:hidden" />
            <div className="flex-1 min-w-0">
              <div className="md:hidden font-bold truncate leading-tight">{v.naziv}</div>
              <h1 className="hidden md:block text-[22px] font-bold leading-tight truncate">{naslov}</h1>
            </div>
            <select aria-label="Jezik / Language" value={jezik} onChange={(e) => setJezik(e.target.value as Jezik)} className="border border-line rounded-lg h-10 px-1.5 text-[14px] bg-white max-w-[7.5rem]">
              {JEZICI.map((j) => <option key={j.kod} value={j.kod}>{j.naziv}</option>)}
            </select>
            <button onClick={() => go("pomoc")} aria-label={tr("Pomoć")} className="md:hidden w-10 h-10 rounded-full border border-line grid place-items-center text-mute"><Icon n="pomoc" /></button>
            <button data-vodic="unos" onClick={() => open({ kind: "unos" })} className="hidden md:inline-flex items-center gap-2 rounded-xl bg-wine text-white px-4 h-10 font-semibold hover:bg-wine-dark shadow-sm">
              <Icon n="plus" size={18} /> {tr("Novi unos")}
            </button>
          </div>
        </header>

        <TrakaVeze />
        {nova && (
          <div className="bg-emerald-50 border-b border-emerald-200 px-4 md:px-8 py-2.5 flex flex-wrap items-center gap-2 text-[14.5px] text-emerald-950">
            <span className="flex-1">{tr("Stigla je nova verzija aplikacije.")}</span>
            <button className="rounded-lg bg-emerald-800 text-white px-3 h-9 font-semibold" onClick={() => location.reload()}>{tr("Osvježi")}</button>
          </div>
        )}
        {v.je_demo && v.kopija_od && (
          <div className="bg-amber-50 text-amber-950 border-b border-amber-200">
            <div className="max-w-[1200px] mx-auto px-4 md:px-8 py-2 text-[15px] md:flex md:items-center md:gap-4">
              <p className="md:flex-1"><b>{tr("Demo")}{demoOpis}.</b>{" "}{tr("Ovo je tvoja kopija primjera podruma. Slobodno isprobaj sve, promjene vidiš samo ti.")}{" "}<span className="block md:inline">{tr("Želiš svoje podatke? Pošalji nam ih na")}{" "}<a className="underline font-semibold" href={WA_LINK} target="_blank" rel="noopener">{tr("WhatsApp")}{" "}{WA_BROJ}</a> ili <a className="underline font-semibold" href={MAIL_LINK}>{tr("mail")}</a>{" "}{tr("i mi ćemo sve unijeti.")}</span></p>
              <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1 md:mt-0">
                <button onClick={pokreniVodic} className="underline font-semibold min-h-9">{tr("Vodič")}</button>
                <button onClick={ispocetka} className="underline font-semibold min-h-9">{tr("Vrati demo na početak")}</button>
                {!gost && <button onClick={onNew} className="underline font-semibold min-h-9">{tr("Napravi svoju vinariju")}</button>}
                {gost && <button onClick={onIzlaz} className="underline font-semibold min-h-9">{tr("Izađi iz dema")}</button>}
              </div>
            </div>
          </div>
        )}
        {gost && v.je_demo && v.kopija_od && (
          <div className="bg-white border-b border-line" data-kupi>
            <div className="max-w-[1200px] mx-auto px-4 md:px-8 py-2.5 flex flex-wrap items-center gap-x-3 gap-y-2 text-[15px]">
              <p className="mr-auto"><b>{tr("Želiš ovako voditi svoj podrum?")}</b>{" "}{tr("Otvori svoju vinariju: e-mail, naziv i plaćanje karticom.")}</p>
              <button onClick={() => onKupi?.("mjesecno")} className="rounded-lg border border-ink px-3 h-10 font-bold whitespace-nowrap">{tr("Mjesečno")} · 49 €</button>
              <button onClick={() => onKupi?.("godisnje")} className="rounded-lg bg-wine text-white px-3 h-10 font-bold whitespace-nowrap">{tr("Godišnje")} · 499 €</button>
            </div>
          </div>
        )}
        {v.je_demo && !v.kopija_od && (
          <div className="bg-sky-50 text-sky-950 border-b border-sky-200">
            <div className="max-w-[1200px] mx-auto px-4 md:px-8 py-2 text-[15px]"><b>{tr("Predložak demoa.")}</b>{" "}{tr("Ovo vidiš samo ti. Tko otvori tvoj demo link dobiva vlastitu kopiju ovog stanja. Link je u Postavkama.")}</div>
          </div>
        )}

        <main id="sadrzaj" className="max-w-[1200px] mx-auto px-4 md:px-8 pt-4 md:pt-6 pb-40 md:pb-12">
          {view !== "pregled" && <h1 className="md:hidden text-[28px] font-bold leading-tight mb-3">{naslov}</h1>}
          {view === "pregled" && <Pregled go={go} />}
          {view === "podrum" && <Podrum onDnevnik={() => go("dnevnik")} />}
          {view === "vina" && <Vina />}
          {view === "vinograd" && <Vinograd />}
          {view === "berba" && <BerbaView />}
          {view === "prodaja" && <ProdajaView />}
          {view === "arhiva" && <ArhivaView />}
          {view === "skladiste" && <SkladisteView />}
          {view === "troskovi" && <Troskovi />}
          {view === "etikete" && <Etikete />}
          {view === "zadaci" && <Zadaci />}
          {view === "izvjestaji" && <Izvjestaji />}
          {view === "dnevnik" && <Dnevnik />}
          {view === "postavke" && <Postavke email={email} vinarije={vinarije} onSwitch={onSwitch} onNew={onNew} onSlozi={() => go("slozi")} />}
          {view === "pomoc" && <Pomoc />}
          {view === "slozi" && <Slozi onDone={() => go("podrum")} />}
          {view === "vise" && (
            <div className="grid sm:grid-cols-2 gap-2">
              {[...GRUPE.flatMap((g) => g.items), ...DNO].filter((x) => !MOB.includes(x.k) && nudiSe(x.k)).map((it) => (
                <button key={it.k} onClick={() => go(it.k)} className="text-left rounded-2xl border border-line bg-white p-4 hover:bg-stone-50 flex items-center gap-3">
                  <span className="w-10 h-10 rounded-xl bg-wine/10 text-wine grid place-items-center"><Icon n={it.k} /></span>
                  <span className="flex-1 min-w-0"><span className="block font-bold text-[17px]">{tr(it.l)}</span><span className="block text-mute text-[14px]">{tr(it.d)}</span></span>
                  <Icon n="strelica" className="text-mute" />
                </button>
              ))}
              <button onClick={() => go("slozi")} className="text-left rounded-2xl border border-dashed border-stone-300 p-4 hover:bg-stone-50">
                <span className="block font-bold text-[17px]">{tr("Vodič: složi podrum")}</span><span className="block text-mute text-[14px]">{tr("Prostorije, tankovi, bačve i početno stanje, korak po korak.")}</span>
              </button>
            </div>
          )}
        </main>
      </div>

      {!panel && !toast && view !== "slozi" && (
        <button data-vodic="unos" onClick={() => open({ kind: "unos" })} className="md:hidden fixed z-30 right-4 bottom-20 rounded-full bg-wine text-white shadow-xl px-5 h-14 font-bold text-[17px] flex items-center gap-2 active:scale-95" aria-label={tr("Novi unos")}>
          <Icon n="plus" size={22} /> {tr("Novi unos")}
        </button>
      )}
      <nav aria-label={tr("Glavni izbornik")} className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-line grid grid-cols-5 pb-[env(safe-area-inset-bottom)]">
        {MOB.map((k) => {
          const it = SVE.find((x) => x.k === k)!;
          const on = k === "vise" ? isMore : view === k;
          return (
            <button key={k} onClick={() => go(k)} className={`relative flex flex-col items-center justify-center h-16 gap-0.5 text-[12.5px] font-semibold ${on ? "text-wine" : "text-mute"}`} aria-current={on ? "page" : undefined}>
              <Icon n={k} size={23} />
              {tr(it.l)}
              {k === "zadaci" && moji > 0 && <span className="absolute top-1.5 left-1/2 ml-2 min-w-5 h-5 px-1 rounded-full bg-wine text-white text-[11px] grid place-items-center">{moji}</span>}
            </button>
          );
        })}
      </nav>

      {toast && (
        <div className="fixed z-[70] left-1/2 -translate-x-1/2 md:translate-x-0 md:left-[268px] bottom-20 md:bottom-6 w-[min(520px,calc(100%-24px))]">
          <div role="status" className={`rounded-2xl shadow-2xl px-4 py-3 flex items-center gap-3 ${toast.error ? "bg-red-700 text-white" : "bg-ink text-white"}`}>
            <div className="flex-1 text-[15px]">{toast.text}</div>
            {toast.opId && <button className="shrink-0 rounded-lg bg-white/15 px-3 h-10 font-semibold" onClick={() => { const id = toast.opId!; setToast(null); undo(id); }}>{tr("Poništi")}</button>}
            <button aria-label={tr("Zatvori")} className="shrink-0 w-9 h-9 rounded-full hover:bg-white/10 grid place-items-center" onClick={() => setToast(null)}><Icon n="x" size={18} /></button>
          </div>
        </div>
      )}

      {panel?.kind === "posuda" && <PosudaSheet id={panel.id} action={panel.action} />}
      {panel?.kind === "grupa" && <GrupaSheet vinoId={panel.vino} />}
      {panel?.kind === "nova-posuda" && <NovaPosudaSheet />}
      {panel?.kind === "vino" && <VinoSheet id={panel.id} />}
      {panel?.kind === "berba" && <BerbaSheet id={panel.id} />}
      {panel?.kind === "unos" && <UnosSheet />}
      {panel?.kind === "arhiva" && <ArhivaSheet id={panel.id} />}
      {panel?.kind === "arhiva-nova" && <ArhivaNova vino={panel.vino} format={panel.format} onClose={close} />}
      {panel?.kind === "prodaja-boca" && <ProdajBoce vinoId={panel.vino} format={panel.format} onClose={close} />}
      {panel?.kind === "zadatak" && <ZadatakSheet key={panel.id || "novi" + (panel.rok || "")} id={panel.id} posuda={panel.posuda} parcela={panel.parcela} vino={panel.vino} rok={panel.rok} />}
      {panel?.kind === "parcela" && <ParcelaSheet id={panel.id} />}
      {panel?.kind === "zastita" && <ZastitaSheet id={panel.id} parcela={panel.parcela} />}
      {panel?.kind === "analiza-grozdja" && <AnalizaGrozdjaSheet parcela={panel.parcela} />}
      {panel?.kind === "dobavljac" && <DobavljacSheet id={panel.id} />}
      {panel?.kind === "mjerenje" && <MjerenjeSheet posuda={panel.posuda} />}
      {panel?.kind === "etiketa" && <EtiketaSheet id={panel.id} vino={panel.vino} />}
      {panel?.kind === "masovno-sredstvo" && <MasovnoSredstvo />}
      {panel?.kind === "boce-unos" && <UnosBocaSheet onClose={close} />}
      {panel?.kind === "izjava-berba" && <IzjavaBerbaSheet godina={panel.godina} onClose={close} />}
      <Vodic setView={setView} />
      {panel?.kind === "serija" && <SerijaSheet key={panel.id} id={panel.id} onClose={close} />}
      {panel?.kind === "materijal" && <MaterijalSheet key={panel.id || "novi"} id={panel.id} onClose={close} />}
      {panel?.kind === "trosak" && <TrosakSheet key={panel.id || "novi"} id={panel.id} vino={panel.vino} godiste={panel.godiste} grozdje={panel.grozdje} />}
      {panel?.kind === "uvoz" && <UvozSheet />}
      {panel?.kind === "uvoz-analiza" && <UvozAnalizaSheet />}
      {panel?.kind === "trosak-vino" && <TrosakVinoSheet id={panel.id} />}
      {panel?.kind === "nabava" && <NabavaSheet materijal={panel.materijal} onClose={close} />}
    </div>
  );
}

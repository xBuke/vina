"use client";
import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import Podrum from "./Podrum";
import Vina from "./Vina";
import BerbaView from "./Berba";
import ProdajaView from "./Prodaja";
import Dnevnik from "./Dnevnik";
import Postavke from "./Postavke";
import Pomoc from "./Pomoc";
import Slozi from "./Slozi";
import { sb } from "@/lib/supabase";
import { PosudaSheet, GrupaSheet, NovaPosudaSheet } from "./PosudaSheet";
import { VinoSheet } from "./Vina";
import { BerbaSheet } from "./Berba";
import { UnosSheet } from "./Unos";
import { ProdajBoce } from "./Prodaja";
import ArhivaView, { ArhivaNova, ArhivaSheet } from "./Arhiva";

const TABS = [
  ["podrum", "Podrum", "M4 20V9l8-5 8 5v11M9 20v-6h6v6"],
  ["vina", "Vina", "M8 3h8l-1 7a3 3 0 0 1-6 0zM12 13v7M8 21h8"],
  ["berba", "Berba", "M12 4c3 2 4 5 3 8M8 9a2.5 2.5 0 1 0 0 .1M12 13a2.5 2.5 0 1 0 0 .1M16 17a2.5 2.5 0 1 0 0 .1M9 17a2.5 2.5 0 1 0 0 .1"],
  ["prodaja", "Prodaja", "M4 7h16l-1.5 9h-13zM9 20a1 1 0 1 0 0 .1M16 20a1 1 0 1 0 0 .1M7 7l1-3h8l1 3"],
  ["vise", "Više", "M5 12h.01M12 12h.01M19 12h.01"],
] as const;

export default function Main({ email, vinarije, onSwitch, onNew, onReload }: { email: string; vinarije: { id: string; naziv: string }[]; onSwitch: (id: string) => void; onNew: () => void; onReload: (id: string) => void }) {
  const { data, toast, setToast, undo, panel, close, open } = useStore();
  const [view, setView] = useState<string>("podrum");
  const [helpSeen, setHelpSeen] = useState(true);

  useEffect(() => {
    try { setHelpSeen(localStorage.getItem("podrum-pomoc") === "1"); } catch {}
    const h = location.hash.replace("#", "");
    if (["podrum", "vina", "berba", "prodaja", "arhiva", "dnevnik", "postavke", "pomoc", "vise", "slozi"].includes(h)) setView(h);
    if (!data.posude.some((p) => p.aktivna)) setView("slozi");
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { try { history.replaceState(null, "", "#" + view); } catch {} window.scrollTo(0, 0); }, [view]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), toast.error ? 9000 : 8000);
    return () => clearTimeout(t);
  }, [toast, setToast]);

  const go = (v: string) => { close(); setToast(null); setView(v); };
  const isMore = ["vise", "arhiva", "dnevnik", "postavke", "pomoc", "slozi"].includes(view);
  const v = data.vinarija;
  const ispocetka = async () => {
    const r = await sb.rpc("podrum_demo_ispocetka", { p_vinarija: v.id });
    if (r.error) return setToast({ text: r.error.message, error: true });
    onReload(r.data as string);
  };

  return (
    <div className="min-h-dvh pb-40 md:pb-10">
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-line">
        <div className="max-w-[1240px] mx-auto px-4 flex items-center gap-3 h-14">
          <img src="/icon.svg" alt="" className="w-8 h-8 rounded-lg" />
          <div className="font-bold text-lg truncate flex-1">{data.vinarija.naziv}</div>
          <button onClick={() => go("pomoc")} aria-label="Pomoć" className="md:hidden w-10 h-10 rounded-full border border-line font-bold text-lg text-mute">?</button>
          <nav className="hidden md:flex gap-1">
            {[["podrum", "Podrum"], ["vina", "Vina"], ["berba", "Berba"], ["prodaja", "Prodaja"], ["arhiva", "Arhiva"], ["dnevnik", "Dnevnik"], ["postavke", "Postavke"], ["pomoc", "Pomoć"]].map(([k, l]) => (
              <button key={k} onClick={() => go(k)} className={`px-2.5 lg:px-3 h-10 rounded-lg font-semibold ${view === k ? "bg-wine/10 text-wine" : "text-mute hover:bg-stone-100"}`}>{l}</button>
            ))}
          </nav>
          <button onClick={() => open({ kind: "unos" })} className="hidden md:inline-flex items-center rounded-xl bg-wine text-white px-4 h-10 font-semibold hover:bg-wine-dark">+ Novi unos</button>
        </div>
      </header>

      {v.je_demo && v.kopija_od && (
        <div className="bg-amber-100 text-amber-950 border-b border-amber-200">
          <div className="max-w-[1240px] mx-auto px-4 py-2 text-[15px] md:flex md:items-center md:gap-4">
            <p className="md:flex-1"><b>Demo.</b> Ovo je tvoja kopija primjera podruma. Slobodno isprobaj sve, promjene vidiš samo ti.</p>
            <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1 md:mt-0">
              <button onClick={ispocetka} className="underline font-semibold min-h-9">Vrati demo na početak</button>
              <button onClick={onNew} className="underline font-semibold min-h-9">Napravi svoju vinariju</button>
            </div>
          </div>
        </div>
      )}
      {v.je_demo && !v.kopija_od && (
        <div className="bg-sky-50 text-sky-950 border-b border-sky-200">
          <div className="max-w-[1240px] mx-auto px-4 py-2 text-[15px]"><b>Predložak demoa.</b> Ovo vidiš samo ti. Tko otvori tvoj demo link dobiva vlastitu kopiju ovog stanja. Link je u Postavkama.</div>
        </div>
      )}
      <main className="max-w-[1240px] mx-auto px-4 pt-4">
        {!helpSeen && view === "podrum" && data.posude.some((p) => p.aktivna) && (
          <div className="rounded-2xl bg-wine text-white p-4 mb-4 flex gap-3 items-start">
            <div className="flex-1">
              <div className="font-bold text-lg">Kako se koristi</div>
              <p className="text-white/90">Za bilo koji upis dodirni <b>+ Novi unos</b>, ili dodirni tank ili bačvu na planu. Ako pogriješiš, svaki unos se može poništiti.</p>
            </div>
            <button className="shrink-0 rounded-lg bg-white/15 px-3 h-10 font-semibold" onClick={() => { setHelpSeen(true); try { localStorage.setItem("podrum-pomoc", "1"); } catch {} }}>Jasno</button>
          </div>
        )}
        {view === "podrum" && <Podrum onDnevnik={() => go("dnevnik")} />}
        {view === "vina" && <Vina />}
        {view === "berba" && <BerbaView />}
        {view === "prodaja" && <ProdajaView />}
        {view === "arhiva" && <ArhivaView />}
        {view === "dnevnik" && <Dnevnik />}
        {view === "postavke" && <Postavke email={email} vinarije={vinarije} onSwitch={onSwitch} onNew={onNew} onSlozi={() => go("slozi")} />}
        {view === "pomoc" && <Pomoc />}
        {view === "slozi" && <Slozi onDone={() => go("podrum")} />}
        {view === "vise" && (
          <div className="grid gap-3 max-w-md">
            {[["arhiva", "Arhiva", "Arhivska vina: koliko boca, gdje stoje, kušanja i izlazi."], ["slozi", "Složi podrum", "Vodič: prostorije, tankovi, bačve i početno stanje."], ["dnevnik", "Dnevnik", "Tko je što i kada upisao. Ovdje se unosi i poništavaju."], ["postavke", "Postavke", "Prostorije, tankovi, bačve, vina, kupci, članovi."], ["pomoc", "Pomoć", "Kratke upute za sve što aplikacija radi."]].map(([k, l, d]) => (
              <button key={k} onClick={() => go(k)} className="text-left rounded-2xl border border-line p-4 hover:bg-stone-50">
                <div className="font-bold text-lg">{l}</div><div className="text-mute">{d}</div>
              </button>
            ))}
          </div>
        )}
      </main>

      {!panel && !toast && view !== "slozi" && (
        <button onClick={() => open({ kind: "unos" })} className="md:hidden fixed z-30 right-4 bottom-20 rounded-full bg-wine text-white shadow-xl px-5 h-14 font-bold text-[17px] flex items-center gap-2 active:scale-95" aria-label="Novi unos">
          <span className="text-2xl leading-none">+</span> Novi unos
        </button>
      )}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-line grid grid-cols-5 pb-[env(safe-area-inset-bottom)]">
        {TABS.map(([k, l, d]) => {
          const on = k === "vise" ? isMore : view === k;
          return (
            <button key={k} onClick={() => go(k)} className={`flex flex-col items-center justify-center h-16 gap-0.5 text-[13px] font-semibold ${on ? "text-wine" : "text-mute"}`} aria-current={on ? "page" : undefined}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
              {l}
            </button>
          );
        })}
      </nav>

      {toast && (
        <div className="fixed z-50 left-1/2 -translate-x-1/2 bottom-20 md:bottom-6 w-[min(560px,calc(100%-24px))]">
          <div role="status" className={`rounded-2xl shadow-2xl px-4 py-3 flex items-center gap-3 ${toast.error ? "bg-red-700 text-white" : "bg-ink text-white"}`}>
            <div className="flex-1 text-[15px]">{toast.text}</div>
            {toast.opId && <button className="shrink-0 rounded-lg bg-white/15 px-3 h-10 font-semibold" onClick={() => { const id = toast.opId!; setToast(null); undo(id); }}>Poništi</button>}
            <button aria-label="Zatvori" className="shrink-0 w-9 h-9 rounded-full hover:bg-white/10 text-xl" onClick={() => setToast(null)}>×</button>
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
    </div>
  );
}

"use client";
import { tr, jezikApp } from "@/lib/i18n";
import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { ls, lsSet } from "@/lib/format";
import Icon from "./Icon";

export const KONTAKT_EMAIL = "marko@mangai.hr";
export const WA_BROJ = "092 355 7476";
const PORUKA = "Pozdrav! Zanima me Podrum, htio bih da nam unesete podatke.";
export const WA_LINK = `https://wa.me/385923557476?text=${encodeURIComponent(PORUKA)}`;
export const MAIL_LINK = `mailto:marko@mangai.hr?subject=${encodeURIComponent("Unos podataka u Podrum")}`;

/** WhatsApp i e-mail, jedan uz drugi. */
export function Kontakt({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex flex-wrap gap-2 ${className}`}>
      <a href={WA_LINK} target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 rounded-lg bg-[#25D366] text-white px-3 h-9 font-semibold text-[14.5px] no-underline">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.2 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.5-.3z"/></svg>
        WhatsApp {WA_BROJ}
      </a>
      <a href={MAIL_LINK} className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white text-ink px-3 h-9 font-semibold text-[14.5px] no-underline">{KONTAKT_EMAIL}</a>
    </span>
  );
}

type Korak = {
  view?: string;
  naslov: string;
  tekst: React.ReactNode;
  cilj?: () => Element | null;
  priprema?: (ctx: { open: ReturnType<typeof useStore>["open"]; close: () => void; data: ReturnType<typeof useStore>["data"] }) => void;
};

const vidljiv = (sel: string) => [...document.querySelectorAll(sel)].find((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; }) || null;

const koraci = (): Korak[] => [
  { naslov: tr("Dobrodošao u Podrum"), tekst: <>{tr("Ovo je tvoja kopija primjera vinarije sa stvarnim tankovima, bačvama i vinima. Probaj slobodno sve, ništa ne možeš pokvariti, a promjene vidiš samo ti. Za dvije minute proći ćemo sve glavne dijelove.")}</> },
  { view: "pregled", naslov: tr("Pregled"), tekst: <>{tr("Prvi ekran. Odmah vidiš koliko je vina u podrumu, boca na zalihi, berbu, prodaju i zadatke. Dodirni bilo koju brojku za detalje.")}</>, cilj: () => vidljiv("[data-vodic=kpi]") },
  { view: "pregled", naslov: tr("Treba pažnju"), tekst: <>{tr("Sve što traži reakciju na jednom mjestu: temperatura izvan granica, stare analize, rok karence, ambalaža pri kraju, boce spremne za prodaju. Dodirni stavku i otvara se točno ono što treba.")}</>, cilj: () => document.getElementById("paznja")?.closest("section") || null },
  { naslov: tr("Novi unos"), tekst: <>{tr("Prečac za sve radnje: pretakanje, punjenje boca, analiza, sredstvo, dovoz grožđa, prskanje, prodaja, zadatak. Na mobitelu je uvijek dolje desno.")}</>, cilj: () => vidljiv("[data-vodic=unos]") },
  { view: "podrum", naslov: tr("Podrum"), tekst: <>{tr("Prostorije s tankovima i bačvama, nacrtane prema veličini i obojane bojom vina. Gore je tražilica: upiši oznaku tanka ili ime vina.")}</>, cilj: () => document.getElementById("sadrzaj") },
  {
    view: "podrum", naslov: tr("Kartica posude"), tekst: <>{tr("Dodirom na tank otvara se ovakva kartica: koliko je vina, zadnja analiza, temperatura i gumbi za sve radnje. Prije svakog spremanja vidiš rečenicu što će se dogoditi, a sve se može poništiti.")}</>,
    priprema: ({ open, data }) => { const p = [...data.posude].filter((x) => x.aktivna && (x.litara || 0) > 0).sort((a, b) => (b.litara || 0) - (a.litara || 0))[0]; if (p) open({ kind: "posuda", id: p.id }); },
    cilj: () => document.querySelector("[role=dialog]"),
  },
  { view: "vina", naslov: tr("Vina"), tekst: <>{tr("Svako vino s ukupnom količinom, posudama u kojima je i svježinom analize. Kupaže i godišta se prate sama.")}</>, cilj: () => document.getElementById("sadrzaj") },
  { view: "vinograd", naslov: tr("Vinograd"), tekst: <>{tr("Table na satelitskoj karti. Dodaješ ih jednim klikom na ARKOD parcelu. Tu su i prskanja s karencom, uzorci grožđa i kartica „Satelit” koja pokazuje koliko je koja tabla zelena kroz godinu.")}</>, cilj: () => document.getElementById("sadrzaj") },
  { view: "berba", naslov: tr("Berba i otkup"), tekst: <>{tr("Svaki dovoz na vagu je jedan upis. Za otkup grožđa vodi se dobavljač, dug, isplate i otkupni list za ispis.")}</>, cilj: () => document.getElementById("sadrzaj") },
  { view: "skladiste", naslov: tr("Skladište"), tekst: <>{tr("Boce na odležavanju s datumom punjenja i planiranim izlaskom, i ambalaža koja se sama skida kod punjenja.")}</>, cilj: () => document.getElementById("sadrzaj") },
  { view: "zadaci", naslov: tr("Zadaci"), tekst: <>{tr("Enolog zada posao s rokom, podrumar ga na mobitelu označi gotovim. Svatko vidi samo svoje ili sve.")}</>, cilj: () => document.getElementById("sadrzaj") },
  { view: "izvjestaji", naslov: tr("Izvještaji"), tekst: <>{tr("Izjava o zalihama, berbi i proizvodnji složene kako ih traži AGRONET, i izvoz svega u Excel.")}</>, cilj: () => document.getElementById("sadrzaj") },
  {
    view: "pregled",
    naslov: tr("Mi unosimo podatke za vas"),
    tekst: (
      <>
        <p className="mb-2">Ne moraš sam upisivati tankove, vina, table i zalihe. Pošalji nam što imaš (Excel, bilježnicu, fotografije papira, ARKOD izvadak) i mi ćemo sve unijeti, pa odmah krećeš s radom.</p>
        <Kontakt />
        <p className="mt-2 text-[13.5px] text-mute">{tr("Vodič možeš ponovo pokrenuti iz Pomoći.")}</p>
      </>
    ),
  },
];

export function pokreniVodic() { window.dispatchEvent(new Event("podrum:vodic")); }

export default function Vodic({ setView }: { setView: (v: string) => void }) {
  const jz = jezikApp();
  const KORACI = useMemo(() => koraci(), [jz]); // u funkciji, da se tekst prevede na jezik koji je odabran u trenutku crtanja
  const { data, open, close } = useStore();
  const kljuc = `vodic:${data.vinarija.id}`;
  const [i, setI] = useState<number | null>(null);
  const [rect, setRect] = useState<DOMRect | null>(null);

  // prvi ulaz u demo kopiju
  useEffect(() => {
    if (data.vinarija.je_demo && data.vinarija.kopija_od && !ls(kljuc, "")) { const t = setTimeout(() => setI(0), 700); return () => clearTimeout(t); }
  }, [kljuc]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const f = () => { close(); setI(0); };
    window.addEventListener("podrum:vodic", f);
    return () => window.removeEventListener("podrum:vodic", f);
  }, [close]);

  const k = i != null ? KORACI[i] : null;

  // prebaci ekran i pripremi korak
  useEffect(() => {
    if (!k) return;
    close();
    if (k.view) setView(k.view);
    const t = setTimeout(() => k.priprema?.({ open, close, data }), 250);
    return () => clearTimeout(t);
  }, [i]); // eslint-disable-line react-hooks/exhaustive-deps

  const mjeri = useCallback(() => {
    if (!k?.cilj) return setRect(null);
    const el = k.cilj();
    if (!el) return setRect(null);
    const r = el.getBoundingClientRect();
    if (r.top < 0 || r.bottom > window.innerHeight) { el.scrollIntoView({ block: "nearest" }); }
    setRect(el.getBoundingClientRect());
  }, [k]);
  useLayoutEffect(() => {
    if (!k) return;
    const t1 = setTimeout(mjeri, 80), t2 = setTimeout(mjeri, 450);
    window.addEventListener("resize", mjeri); window.addEventListener("scroll", mjeri, true);
    return () => { clearTimeout(t1); clearTimeout(t2); window.removeEventListener("resize", mjeri); window.removeEventListener("scroll", mjeri, true); };
  }, [k, mjeri]);

  useEffect(() => {
    if (i == null) return;
    const f = (e: KeyboardEvent) => { if (e.key === "Escape") kraj(); if (e.key === "ArrowRight") dalje(); if (e.key === "ArrowLeft") natrag(); };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  });

  if (i == null || !k) return null;
  const kraj = () => { lsSet(kljuc, "gotovo"); setI(null); close(); setView("pregled"); };
  const dalje = () => (i < KORACI.length - 1 ? setI(i + 1) : kraj());
  const natrag = () => i > 0 && setI(i - 1);
  const zadnji = i === KORACI.length - 1;

  const pad = 8;
  const hole = rect ? { top: Math.max(4, rect.top - pad), left: Math.max(4, rect.left - pad), width: Math.min(window.innerWidth - 8, rect.width + pad * 2), height: Math.min(window.innerHeight - 8, rect.height + pad * 2) } : null;
  // kartica: na mobitelu uvijek dolje, na računalu uz istaknuti dio
  const mob = typeof window !== "undefined" && window.innerWidth < 768;
  let pos: React.CSSProperties = { left: "50%", top: "50%", transform: "translate(-50%,-50%)" };
  if (mob) pos = hole && hole.top + hole.height / 2 > window.innerHeight / 2 ? { left: 12, right: 12, top: 12 } : { left: 12, right: 12, bottom: 12 };
  else if (hole) {
    const desnoMjesta = window.innerWidth - (hole.left + hole.width);
    if (desnoMjesta > 400) pos = { left: hole.left + hole.width + 16, top: Math.min(Math.max(16, hole.top), window.innerHeight - 320) };
    else if (hole.left > 400) pos = { left: hole.left - 396, top: Math.min(Math.max(16, hole.top), window.innerHeight - 320) };
    else if (window.innerHeight - (hole.top + hole.height) > 260) pos = { left: Math.min(Math.max(16, hole.left), window.innerWidth - 396), top: hole.top + hole.height + 16 };
    else pos = { left: Math.min(Math.max(16, hole.left), window.innerWidth - 396), top: Math.max(16, hole.top - 276) };
  }

  return (
    <div className="fixed inset-0 z-[80]" role="dialog" aria-modal="true" aria-labelledby="vodic-naslov">
      {hole ? (
        <div className="absolute rounded-2xl pointer-events-none transition-all duration-300" style={{ ...hole, boxShadow: "0 0 0 9999px rgba(28,25,23,0.55)", outline: "3px solid #f5c542" }} />
      ) : (
        <div className="absolute inset-0 bg-stone-900/55" />
      )}
      <div className="absolute inset-0" onClick={(e) => e.stopPropagation()} />
      <div className="absolute w-auto md:w-[380px] rounded-2xl bg-white shadow-2xl p-5" style={pos}>
        <div className="flex items-center gap-2 mb-2">
          <span className="text-[12.5px] font-semibold text-mute tabular">{i + 1} / {KORACI.length}</span>
          <div className="flex-1 h-1.5 rounded-full bg-stone-100 overflow-hidden"><div className="h-full bg-wine rounded-full transition-all" style={{ width: `${((i + 1) / KORACI.length) * 100}%` }} /></div>
          <button onClick={kraj} aria-label={tr("Zatvori vodič")} className="w-8 h-8 grid place-items-center rounded-full hover:bg-stone-100 text-mute"><Icon n="x" size={16} /></button>
        </div>
        <h2 id="vodic-naslov" className="text-[19px] font-bold mb-1.5">{tr(k.naslov)}</h2>
        <div className="text-[15px] leading-relaxed text-stone-700 mb-4">{k.tekst}</div>
        <div className="flex items-center gap-2">
          {i === 0 ? <button onClick={kraj} className="text-[14.5px] text-mute underline mr-auto">{tr("Preskoči")}</button> : <button onClick={natrag} className="rounded-xl border border-line px-4 h-11 font-semibold mr-auto">{tr("Natrag")}</button>}
          <button autoFocus onClick={dalje} className="rounded-xl bg-wine text-white px-5 h-11 font-semibold">{i === 0 ? tr("Kreni") : zadnji ? tr("Gotovo, idem probati") : tr("Dalje")}</button>
        </div>
      </div>
    </div>
  );
}

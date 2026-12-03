"use client";
import { tr } from "@/lib/i18n";
import { useEffect, useState } from "react";
import { sb } from "@/lib/supabase";
import { adresaPlacanja, LINK_GODISNJE, LINK_MJESECNO, linkZaPlacanje, placeno, portal } from "@/lib/pretplata";
import { Kontakt } from "./Vodic";
import KoraciKupnje from "./KoraciKupnje";

type V = { id: string; naziv: string; pretplata?: string | null; pretplata_do?: string | null; je_demo?: boolean; stripe?: boolean };

const UKLJUCENO = [
  "Podrum: tankovi, bačve, pretakanja, analize, punjenje",
  "Vinograd s ARKOD kartom, prskanjima i satelitom",
  "Berba, otkup grožđa i dobavljači",
  "Skladište boca, odležavanje i ambalaža",
  "Prodaja, arhiva i e-etikete s QR kodom",
  "Izvještaji i obrasci za AGRONET, izvoz u Excel",
  "Neograničeno korisnika: enolog, podrumar, vlasnik",
];

export default function Pretplata({ v, email, druge, onSwitch, onOtvoreno }: { v: V; email: string; druge: { id: string; naziv: string }[]; onSwitch: (id: string) => void; onOtvoreno: () => void }) {
  const [cekam, setCekam] = useState(false);
  const [isteklo, setIsteklo] = useState(false);
  // plan odabran na naslovnici („Kreni mjesečno/godišnje”)
  const [plan] = useState<"mjesecno" | "godisnje" | null>(() => { try { const p = localStorage.getItem("podrum-plan"); return p === "mjesecno" || p === "godisnje" ? p : null; } catch { return null; } });
  const [vodim, setVodim] = useState(false);
  // povratak sa Stripea tipkom „natrag”: preglednik vrati stranicu kakva je bila, pa makni „vodim te”
  useEffect(() => { const f = (e: PageTransitionEvent) => { if (e.persisted) setVodim(false); }; window.addEventListener("pageshow", f); return () => window.removeEventListener("pageshow", f); }, []);
  /** Na Stripe: stranica s izgledom Podruma ako je dostupna, inače dosadašnji link. */
  const idi = async (p: "mjesecno" | "godisnje", otkazano: () => boolean = () => false) => {
    const { data } = await sb.auth.getSession();
    const adresa = await adresaPlacanja(p, v.id, email, data.session?.access_token);
    if (!otkazano()) location.href = adresa;
  };
  useEffect(() => {
    if (!plan) return;
    let vracen = false;
    try { vracen = new URL(location.href).searchParams.get("placeno") === "1"; localStorage.removeItem("podrum-plan"); } catch { /* */ }
    if (vracen || placeno(v)) return;
    // jednom, automatski: korisnik je plan već odabrao, pa ga ne pitamo ponovo. Ako se vrati sa Stripea bez plaćanja, vidi oba plana.
    setVodim(true);
    let otkazano = false;
    const t = setTimeout(() => { idi(plan, () => otkazano); }, 600);
    return () => { otkazano = true; clearTimeout(t); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let placenoUrl = false;
    try { const u = new URL(location.href); placenoUrl = u.searchParams.get("placeno") === "1"; if (placenoUrl) { u.searchParams.delete("placeno"); history.replaceState(null, "", u.pathname + u.search + u.hash); } } catch { /* */ }
    if (!placenoUrl) return;
    setCekam(true);
    let n = 0;
    const t = setInterval(async () => {
      n++;
      const { data } = await sb.from("podrum_vinarije").select("je_demo,pretplata,pretplata_do").eq("id", v.id).single();
      if (placeno(data as any)) { clearInterval(t); onOtvoreno(); }
      else if (n > 40) { clearInterval(t); setCekam(false); setIsteklo(true); }
    }, 3000);
    return () => clearInterval(t);
  }, [v.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const istekla = v.pretplata === "istekla" || (v.pretplata === "aktivna" && !placeno(v));
  return (
    <main className="min-h-dvh bg-panel px-4 py-8 md:py-14">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <img src="/icon.svg" alt="" className="w-10 h-10 rounded-xl" />
          <div className="flex-1 min-w-0"><div className="text-[13px] text-mute uppercase tracking-wider font-semibold">{tr("Podrum")}</div><div className="font-bold text-lg truncate">{v.naziv}</div></div>
          <button onClick={() => sb.auth.signOut()} className="underline text-mute text-[15px]">{tr("Odjava")}</button>
        </div>

        {vodim ? (
          <div className="rounded-3xl bg-white shadow-xl p-8 text-center">
            <div className="w-12 h-12 rounded-full border-4 border-stone-200 border-t-wine animate-spin mx-auto mb-4" />
            <div className="text-left max-w-sm mx-auto">{plan && <KoraciKupnje plan={plan} korak={3} />}</div>
            <h1 className="text-2xl font-bold mb-1">{tr("3. Plaćanje karticom")}</h1>
            <p className="text-mute">{tr("Vodim te na Stripe. Nakon plaćanja vinarija se otvara sama.")}</p>
            {plan && <a className="inline-block mt-3 underline font-semibold" href={linkZaPlacanje(plan === "godisnje" ? LINK_GODISNJE : LINK_MJESECNO, v.id, email)}>{tr("Otvori plaćanje ako se ne otvori samo")}</a>}
          </div>
        ) : cekam ? (
          <div className="rounded-3xl bg-white shadow-xl p-8 text-center">
            <div className="w-12 h-12 rounded-full border-4 border-stone-200 border-t-wine animate-spin mx-auto mb-4" />
            <h1 className="text-2xl font-bold mb-1">{tr("Plaćanje je primljeno")}</h1>
            <p className="text-mute">{tr("Otvaram vinariju, to traje nekoliko sekundi…")}</p>
          </div>
        ) : (
          <>
            <h1 className="text-[28px] md:text-[34px] font-bold leading-tight mb-2">{istekla ? tr("Pretplata je istekla") : tr("Još samo pretplata i krećeš")}</h1>
            <p className="text-[17px] text-stone-700 mb-6 max-w-xl">{istekla ? tr("Svi podaci su sačuvani i čekaju te. Čim obnoviš pretplatu, vinarija se otvara točno kako si je ostavio.") : tr("Vinarija je napravljena. Odaberi plaćanje mjesečno ili godišnje i odmah ulaziš. Otkazati možeš kad god želiš.")}</p>
            {isteklo && <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 mb-5 text-amber-950">{tr("Plaćanje još nije stiglo do nas. Ako je kartica terećena, osvježi stranicu za minutu ili nam se javi.")}{" "}<button className="underline font-semibold" onClick={() => location.reload()}>{tr("Osvježi")}</button></div>}

            <div className="grid md:grid-cols-2 gap-4 mb-6">
              <Plan naslov={tr("Mjesečno")} cijena="49 €" po={tr("mjesečno")} opis={tr("Plaćaš iz mjeseca u mjesec, bez obveze.")} href={linkZaPlacanje(LINK_MJESECNO, v.id, email)} onPlati={() => { setVodim(true); idi("mjesecno"); }} />
              <Plan naslov={tr("Godišnje")} cijena="499 €" po={tr("godišnje")} opis={tr("Uštediš 89 € u odnosu na mjesečno plaćanje.")} oznaka={tr("Isplati se")} istaknuto href={linkZaPlacanje(LINK_GODISNJE, v.id, email)} onPlati={() => { setVodim(true); idi("godisnje"); }} />
            </div>

            {istekla && (
              <p className="mb-6 text-[15px]">{tr("Već imaš pretplatu i samo je kartica odbijena ili je pretplata otkazana?")}{" "}<a className="underline font-semibold" href={portal(email)} target="_blank" rel="noopener">{tr("Upravljaj pretplatom")}</a> (promjena kartice, računi, obnova).</p>
            )}

            <div className="rounded-3xl bg-white border border-line p-5 md:p-6 mb-6">
              <div className="font-bold text-lg mb-3">{tr("Sve je uključeno")}</div>
              <ul className="grid sm:grid-cols-2 gap-x-6 gap-y-2 text-[15.5px]">
                {UKLJUCENO.map((x) => <li key={x} className="flex gap-2"><span className="text-emerald-700 font-bold">✓</span><span>{x}</span></li>)}
              </ul>
              <p className="text-[14px] text-mute mt-4">{tr("Cijene su konačne, bez dodatnih troškova. Plaćanje karticom preko Stripea, račun stiže na e-mail.")}</p>
            </div>

            <div className="rounded-3xl bg-emerald-50 border border-emerald-200 p-5 mb-6">
              <div className="font-bold text-emerald-950 mb-1">{tr("Podatke unosimo mi")}</div>
              <p className="text-emerald-900 text-[15px] mb-3">Pošalji nam popis tankova, vina i tabli (Excel, bilježnica, fotografije) i sve ćemo unijeti za tebe. Pitanja oko pretplate isto ovdje.</p>
              <Kontakt />
            </div>

            {druge.length > 0 && (
              <div className="text-[15px]">
                <span className="text-mute">{tr("Druge vinarije:")}{" "}</span>
                {druge.map((d, i) => <span key={d.id}>{i ? ", " : ""}<button className="underline font-semibold" onClick={() => onSwitch(d.id)}>{d.naziv}</button></span>)}
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}

function Plan({ naslov, cijena, po, opis, href, oznaka, istaknuto, onPlati }: { naslov: string; cijena: string; po: string; opis: string; href: string; oznaka?: string; istaknuto?: boolean; onPlati: () => void }) {
  return (
    <div className={`rounded-3xl bg-white p-6 relative ${istaknuto ? "border-2 border-wine shadow-xl" : "border border-line shadow-sm"}`}>
      {oznaka && <span className="absolute -top-3 left-6 rounded-full bg-wine text-white text-[12.5px] font-bold px-3 py-1">{oznaka}</span>}
      <div className="font-semibold text-mute mb-1">{naslov}</div>
      <div className="flex items-baseline gap-1.5 mb-1"><span className="font-cond font-bold text-[44px] leading-none">{cijena}</span><span className="text-mute">{po}</span></div>
      <p className="text-[15px] text-stone-700 mb-5 min-h-[44px]">{opis}</p>
      <a href={href} onClick={(e) => { e.preventDefault(); onPlati(); }} className={`flex items-center justify-center rounded-xl h-12 font-bold text-[17px] ${istaknuto ? "bg-wine text-white hover:bg-wine-dark" : "bg-stone-900 text-white hover:bg-stone-800"}`}>{tr("Plati karticom")}</a>
    </div>
  );
}

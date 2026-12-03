"use client";
import { tr, jezikApp } from "@/lib/i18n";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { today } from "@/lib/format";
import type { Zadatak } from "@/lib/types";
import { ZadatakRed } from "./Zadaci";
import { Btn } from "./ui";
import Icon from "./Icon";

const LOKAL: Record<string, string> = { hr: "hr-HR", en: "en-GB", sl: "sl-SI", sr: "sr-Latn-RS", mk: "mk-MK", sq: "sq-AL" };
const iso = (y: number, m: number, d: number) => `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

/** Mjesečni kalendar zadataka. Dodir na dan pokazuje što je taj dan i nudi novi zadatak s tim rokom. */
export default function Kalendar({ zadaci }: { zadaci: Zadatak[] }) {
  const { open } = useStore();
  const danas = today();
  const [mj, setMj] = useState(() => ({ y: Number(danas.slice(0, 4)), m: Number(danas.slice(5, 7)) - 1 }));
  const [dan, setDan] = useState(danas);
  const lok = LOKAL[jezikApp()] || "hr-HR";
  const poDanu = useMemo(() => {
    const m = new Map<string, Zadatak[]>();
    zadaci.forEach((z) => { if (z.rok && z.status !== "otkazan") m.set(z.rok, [...(m.get(z.rok) || []), z]); });
    return m;
  }, [zadaci]);
  const prvi = new Date(Date.UTC(mj.y, mj.m, 1)), brojDana = new Date(Date.UTC(mj.y, mj.m + 1, 0)).getUTCDate();
  const pomak = (prvi.getUTCDay() + 6) % 7; // tjedan počinje ponedjeljkom
  const polja: (number | null)[] = [...Array(pomak).fill(null), ...Array.from({ length: brojDana }, (_, i) => i + 1)];
  while (polja.length % 7) polja.push(null);
  const naslov = new Intl.DateTimeFormat(lok, { month: "long", year: "numeric", timeZone: "UTC" }).format(prvi);
  const dani = Array.from({ length: 7 }, (_, i) => new Intl.DateTimeFormat(lok, { weekday: "short", timeZone: "UTC" }).format(new Date(Date.UTC(2024, 0, 1 + i))));
  const pomakni = (n: number) => { const d = new Date(Date.UTC(mj.y, mj.m + n, 1)); setMj({ y: d.getUTCFullYear(), m: d.getUTCMonth() }); };
  const odabrani = poDanu.get(dan) || [];
  const bezRoka = zadaci.filter((z) => !z.rok && (z.status === "otvoren" || z.status === "u_tijeku")).length;
  const [dy, dm, dd] = dan.split("-").map(Number);
  const danNaslov = new Intl.DateTimeFormat(lok, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(dy, dm - 1, dd)));

  return (
    <div data-kalendar>
      <div className="flex items-center gap-2 mb-2">
        <button onClick={() => pomakni(-1)} aria-label={tr("Prethodni mjesec")} className="w-11 h-11 rounded-xl border border-line grid place-items-center"><Icon n="strelica" className="rotate-180" /></button>
        <h2 className="flex-1 text-center font-bold text-[19px] first-letter:uppercase">{naslov}</h2>
        <button onClick={() => { setMj({ y: Number(danas.slice(0, 4)), m: Number(danas.slice(5, 7)) - 1 }); setDan(danas); }} className="rounded-xl border border-line px-3 h-11 font-semibold text-[14.5px]">{tr("Danas")}</button>
        <button onClick={() => pomakni(1)} aria-label={tr("Sljedeći mjesec")} className="w-11 h-11 rounded-xl border border-line grid place-items-center"><Icon n="strelica" /></button>
      </div>
      <div className="grid grid-cols-7 text-center text-[12.5px] text-mute font-semibold mb-1">{dani.map((d) => <div key={d}>{d}</div>)}</div>
      <div className="grid grid-cols-7 gap-1 mb-4">
        {polja.map((d, i) => {
          if (d == null) return <div key={i} />;
          const k = iso(mj.y, mj.m, d), l = poDanu.get(k) || [];
          const otv = l.filter((z) => z.status !== "gotov"), kasni = otv.length > 0 && k < danas;
          return (
            <button key={i} onClick={() => setDan(k)} aria-pressed={dan === k} aria-label={`${d}. ${otv.length ? tr("otvorenih zadataka: {0}", otv.length) : ""}`}
              className={`min-h-[52px] md:min-h-[76px] rounded-xl border p-1 text-left align-top flex flex-col ${dan === k ? "border-wine bg-wine/5" : "border-line bg-white hover:bg-stone-50"}`}>
              <span className={`text-[13.5px] font-semibold leading-none w-6 h-6 grid place-items-center rounded-full ${k === danas ? "bg-wine text-white" : ""}`}>{d}</span>
              {l.length > 0 && (
                <>
                  <span className="md:hidden mt-auto flex items-center gap-0.5 pl-0.5">
                    {otv.slice(0, 3).map((z) => <span key={z.id} className={`w-1.5 h-1.5 rounded-full ${kasni ? "bg-red-600" : "bg-wine"}`} />)}
                    {!otv.length && <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />}
                    {otv.length > 3 && <span className="text-[10px] text-mute leading-none">+{otv.length - 3}</span>}
                  </span>
                  <span className="hidden md:block mt-1 space-y-0.5 w-full">
                    {l.slice(0, 2).map((z) => <span key={z.id} className={`block truncate rounded px-1 text-[11.5px] leading-[1.35] ${z.status === "gotov" ? "bg-emerald-50 text-emerald-800 line-through" : kasni ? "bg-red-100 text-red-900" : "bg-wine/10 text-wine"}`}>{z.naslov}</span>)}
                    {l.length > 2 && <span className="block text-[11px] text-mute px-1">+{l.length - 2}</span>}
                  </span>
                </>
              )}
            </button>
          );
        })}
      </div>
      <section className="rounded-2xl border border-line bg-white px-4 pb-1" data-kalendar-dan>
        <div className="flex items-center gap-2 pt-3">
          <h3 className="flex-1 font-bold text-[16px] first-letter:uppercase">{danNaslov}</h3>
          <Btn kind="ghost" className="!min-h-10 !px-3" onClick={() => open({ kind: "zadatak", rok: dan })}><Icon n="plus" size={16} />{tr("Zadatak")}</Btn>
        </div>
        {odabrani.length ? <ul className="divide-y divide-line">{odabrani.map((z) => <ZadatakRed key={z.id} z={z} />)}</ul> : <p className="text-mute py-3">{tr("Za ovaj dan nema zadataka.")}</p>}
      </section>
      {bezRoka > 0 && <p className="text-[13.5px] text-mute mt-3">{tr("Zadataka bez roka: {0}. Vide se u popisu.", bezRoka)}</p>}
    </div>
  );
}

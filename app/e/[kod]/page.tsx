"use client";
import { use, useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { nutritivno } from "@/lib/etiketa";

const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL || "https://vobddhxkfzytnpfqcwns.supabase.co", process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "sb_publishable_OrIIQAJaPzwragTVc_HOhw_zENTFSjD", { auth: { persistSession: false } });

const PRIJEVOD: [string, string][] = [
  ["pjenušavo vino", "sparkling wine"], ["kvalitetno vino", "quality wine"], ["vrhunsko vino", "premium quality wine"], ["desertno vino", "dessert wine"], ["likersko vino", "liqueur wine"], ["s ZOI", "PDO"], ["^vino$", "wine"],
  ["grožđe", "grapes"], ["regulatori? kiselosti", "acidity regulator"], ["konzervansi?", "preservative"], ["antioksidansi?", "antioxidant"], ["stabilizatori?", "stabiliser"],
  ["sulfiti", "sulphites"], ["vinska kiselina", "tartaric acid"], ["limunska kiselina", "citric acid"], ["jabučna kiselina", "malic acid"], ["mliječna kiselina", "lactic acid"],
  ["metabisulfit", "metabisulphite"], ["kalijev", "potassium"], ["sumporni dioksid", "sulphur dioxide"], ["saharoza", "sucrose"], ["koncentrirani mošt", "concentrated grape must"],
  ["mošt", "must"], ["šećer", "sugar"], ["arapska guma", "gum arabic"], ["jaje", "egg"], ["mlijeko", "milk"], ["hrvatska", "Croatia"], ["sadrži", "contains"],
];
type E = { naziv: string; kategorija: string | null; alkohol: number | null; ostatak_secera: number | null; volumen: number | null; sastojci: string | null; alergeni: string | null; proizvodjac: string | null; podrijetlo: string | null; vinarija: string };

const T = {
  hr: { sastojci: "Sastojci", alergeni: "Sadrži", nutri: "Prosječna hranjiva vrijednost na 100 mL", energija: "Energija", masti: "Masti", zas: "od toga zasićene masne kiseline", ug: "Ugljikohidrati", sec: "od toga šećeri", prot: "Bjelančevine", sol: "Sol", zan: "zanemarivo", proizv: "Proizvođač", podr: "Podrijetlo", nema: "Ova e-etiketa ne postoji ili više nije objavljena.", alk: "Alkohol" },
  en: { sastojci: "Ingredients", alergeni: "Contains", nutri: "Average nutritional value per 100 mL", energija: "Energy", masti: "Fat", zas: "of which saturates", ug: "Carbohydrate", sec: "of which sugars", prot: "Protein", sol: "Salt", zan: "negligible", proizv: "Producer", podr: "Origin", nema: "This e-label does not exist or is no longer published.", alk: "Alcohol" },
};

export default function EEtiketa({ params }: { params: Promise<{ kod: string }> }) {
  const { kod } = use(params);
  const [e, setE] = useState<E | null | undefined>(undefined);
  const [lang, setLang] = useState<"hr" | "en">("hr");
  useEffect(() => {
    if (typeof navigator !== "undefined" && !navigator.language.startsWith("hr") && !navigator.language.startsWith("bs") && !navigator.language.startsWith("sr")) setLang("en");
    sb.rpc("podrum_e_etiketa", { p_kod: kod }).then(({ data }) => setE((data as E) || null));
  }, [kod]);
  const t = T[lang];
  if (e === undefined) return <main className="min-h-dvh grid place-items-center text-mute">…</main>;
  if (!e) return <main className="min-h-dvh grid place-items-center p-6 text-center text-mute">{t.nema}</main>;
  const n = nutritivno(e.alkohol, e.ostatak_secera);
  const prevedi = (x: string | null) => {
    if (!x || lang === "hr") return x;
    let r = x;
    PRIJEVOD.forEach(([a, b]) => { r = r.replace(new RegExp(a, "gi"), b); });
    return r;
  };
  const fmt = (x: number, d = 1) => x.toLocaleString(lang === "hr" ? "hr-HR" : "en-GB", { maximumFractionDigits: d });
  return (
    <main className="min-h-dvh bg-[#faf7f3] py-8 px-4">
      <article className="max-w-md mx-auto bg-white rounded-3xl shadow-sm border border-line p-6">
        <div className="flex justify-end gap-1 mb-2 text-[13px]">
          {(["hr", "en"] as const).map((l) => <button key={l} onClick={() => setLang(l)} aria-pressed={lang === l} className={`px-2.5 h-8 rounded-lg font-semibold ${lang === l ? "bg-ink text-white" : "text-mute"}`}>{l.toUpperCase()}</button>)}
        </div>
        <p className="text-[13px] uppercase tracking-wider text-mute font-semibold">{prevedi(e.kategorija)}</p>
        <h1 className="text-[28px] font-bold leading-tight mb-1">{e.naziv}</h1>
        <p className="text-mute mb-5">{[e.alkohol != null ? `${t.alk} ${fmt(Number(e.alkohol))} % vol` : null, e.volumen ? `${fmt(Number(e.volumen), 3)} L` : null].filter(Boolean).join(" · ")}</p>
        <h2 className="font-bold text-[17px] mb-1">{t.sastojci}</h2>
        <p className="mb-2">{prevedi(e.sastojci)}</p>
        {e.alergeni && <p className="mb-5">{t.alergeni}: <b className="uppercase">{prevedi(e.alergeni)}</b></p>}
        <h2 className="font-bold text-[17px] mb-2">{t.nutri}</h2>
        <table className="w-full text-[15px] mb-5">
          <tbody className="[&_td]:py-1.5 [&_tr]:border-b [&_tr]:border-line">
            <tr><td>{t.energija}</td><td className="text-right font-semibold">{n.kj} kJ / {n.kcal} kcal</td></tr>
            <tr><td>{t.masti}</td><td className="text-right">0 g</td></tr>
            <tr><td className="pl-3 text-mute">{t.zas}</td><td className="text-right">0 g</td></tr>
            <tr><td>{t.ug}</td><td className="text-right">{fmt(n.ugljikohidrati)} g</td></tr>
            <tr><td className="pl-3 text-mute">{t.sec}</td><td className="text-right">{fmt(n.secera)} g</td></tr>
            <tr><td>{t.prot}</td><td className="text-right">0 g</td></tr>
            <tr><td>{t.sol}</td><td className="text-right">0 g</td></tr>
          </tbody>
        </table>
        <p className="text-[13.5px] text-mute">{t.proizv}: {e.proizvodjac || e.vinarija}{e.podrijetlo ? ` · ${t.podr}: ${prevedi(e.podrijetlo)}` : ""}</p>
      </article>
    </main>
  );
}

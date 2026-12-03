"use client";
import { tr } from "@/lib/i18n";
import { useState } from "react";
import { useStore } from "@/lib/store";
import { dana, danNaslov, kadaTekst, mn, OP_BOJA, OP_TIP, prije } from "@/lib/format";
import { Select } from "./ui";
import UndoBtn from "./UndoBtn";

const TAB: Record<string, string> = {
  podrum_posude: "posudu", podrum_vina: "vino", podrum_prostorije: "prostoriju", podrum_kupci: "kupca", podrum_sredstva: "sredstvo",
  podrum_parcele: "tablu", podrum_berba: "dovoz grožđa", podrum_vinarije: "vinariju", podrum_clanovi: "člana",
};
function opisPromjene(t: string, r: string, staro: any, novo: any) {
  const ime = novo?.oznaka || novo?.naziv || novo?.ime || staro?.oznaka || staro?.naziv || (novo?.kg ? `${novo.kg} kg ${novo.sorta || ""}` : "");
  if (r === "insert") return `Dodao ${TAB[t] || t}: ${ime}`;
  if (novo?.obrisano && !staro?.obrisano) return `Obrisao ${TAB[t] || t}: ${ime}`;
  if (novo?.aktivna === false && staro?.aktivna) return `Maknuo ${TAB[t] || t}: ${ime}`;
  const ch = Object.keys(novo || {}).filter((k) => !["created_at"].includes(k) && JSON.stringify(novo[k]) !== JSON.stringify(staro?.[k]));
  return `Promijenio ${TAB[t] || t} ${ime}: ${ch.map((k) => `${k} ${staro?.[k] ?? "–"} → ${novo[k] ?? "–"}`).join(", ")}`;
}

const GRUPE: [string, string, string[]][] = [
  ["pretakanje", "Pretakanja i kupaže", ["pretakanje", "kupaza", "punjenje_bacava", "praznjenje_bacava"]],
  ["punjenje", "Boce", ["punjenje", "unos_boca", "iz_odlezavanja"]],
  ["analiza", "Analize", ["analiza"]],
  ["sredstvo", "Sredstva", ["sredstvo"]],
  ["prodaja", "Prodaja", ["prodaja_rinfuze", "prodaja_boca"]],
  ["ostalo", "Ispravci, bilješke, poništenja", ["ispravak", "biljeska", "ponistenje", "pocetno_stanje", "uvoz"]],
];

export default function Dnevnik() {
  const { data } = useStore();
  const [tko, setTko] = useState("");
  const [sto, setSto] = useState("");
  const [n, setN] = useState(120);
  type Item = { ceka?: boolean; k: string; kada: string; datum: string; ime: string; text: string; opId?: string; undone?: boolean; canUndo?: boolean; vrsta: string };
  const items: Item[] = [
    ...data.operacije.map((o) => ({ ceka: o.ceka, k: o.id, kada: o.kada, datum: o.datum, ime: o.ime || "?", text: o.opis, opId: o.id, undone: !!o.ponistena_s, canUndo: !o.ponistena_s && !!o.user_id && o.vrsta !== "ponistenje", vrsta: o.vrsta })),
    ...data.promjene.map((p) => ({ k: "p" + p.id, kada: p.kada, datum: lokalniDan(p.kada), ime: p.ime || "?", text: opisPromjene(p.tablica, p.radnja, p.staro, p.novo), vrsta: "postavke" })),
  ].sort((a, b) => b.datum.localeCompare(a.datum) || b.kada.localeCompare(a.kada));
  const ljudi = [...new Set(items.map((i) => i.ime))].sort();
  const grupa = GRUPE.find((g) => g[0] === sto);
  const filtered = items.filter((i) => (!tko || i.ime === tko) && (!sto || (sto === "postavke" ? i.vrsta === "postavke" : grupa?.[2].includes(i.vrsta))));
  const shown = filtered.slice(0, n);
  const dani: [string, Item[]][] = [];
  shown.forEach((i) => { const last = dani[dani.length - 1]; if (last && last[0] === i.datum) last[1].push(i); else dani.push([i.datum, [i]]); });

  return (
    <div className="max-w-3xl">
      
      <p className="text-mute mb-4">{tr("Sve što je itko upisao, po danima. Ništa se ne može obrisati: greška se ispravlja tipkom „Poništi”, a i to ostaje zapisano.")}</p>
      <div className="grid grid-cols-2 gap-2 mb-2">
        <Select value={tko} onChange={(e) => setTko(e.target.value)} aria-label={tr("Tko")}><option value="">{tr("Svi ljudi")}</option>{ljudi.map((l) => <option key={l}>{l}</option>)}</Select>
        <Select value={sto} onChange={(e) => setSto(e.target.value)} aria-label={tr("Što")}>
          <option value="">{tr("Sve radnje")}</option>
          {GRUPE.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          <option value="postavke">{tr("Promjene postavki")}</option>
        </Select>
      </div>
      <p className="text-sm text-mute mb-3">{mn(filtered.length, ["unos", "unosa", "unosa"])}</p>
      {dani.map(([d, list]) => (
        <section key={d} className="mb-2">
          <h2 className="sticky top-[57px] md:top-[65px] z-[5] bg-white/95 backdrop-blur py-2 font-bold text-[17px] border-b-2 border-ink/80 flex items-baseline gap-2">
            {danNaslov(d)} <span className="text-sm font-normal text-mute">{d && dana(d)! > 1 ? prije(d) : ""}</span>
            <span className="ml-auto text-sm font-normal text-mute">{list.length}</span>
          </h2>
          <ul className="divide-y divide-line">
            {list.map((i) => (
              <li key={i.k} className={`py-3 ${i.undone ? "opacity-50" : ""}`}>
                <div className="flex items-start gap-2">
                  <span className={`shrink-0 mt-0.5 rounded-md px-1.5 py-0.5 text-[12px] font-semibold ${i.vrsta === "postavke" ? "bg-stone-100 text-stone-700" : OP_BOJA[i.vrsta] || "bg-stone-100 text-stone-800"}`}>{i.vrsta === "postavke" ? tr("Postavke") : OP_TIP[i.vrsta] || i.vrsta}</span>
                  <span className={`text-[16px] leading-snug min-w-0 ${i.undone ? "line-through" : ""}`}>{i.text}</span>
                </div>
                <div className="text-sm text-mute flex flex-wrap gap-x-2 items-center mt-1">
                  <span className="font-semibold text-ink/80">{i.ime}</span>
                  <span>{tr("· upisano")}{" "}{kadaTekst(i.kada)}</span>
                  {i.ceka && <span className="rounded-md px-1.5 py-0.5 text-[12px] font-semibold bg-stone-800 text-white">{tr("čeka slanje")}</span>}
                  {i.undone && <span>{tr("· poništeno")}</span>}
                  {i.canUndo && <UndoBtn opId={i.opId!} className="ml-auto" />}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {!filtered.length && <p className="text-mute py-8 text-center">{tr("Nema unosa za ovaj odabir.")}</p>}
      {filtered.length > n && <button onClick={() => setN(n + 200)} className="w-full min-h-12 font-semibold text-wine">{tr("Prikaži starije")}</button>}
    </div>
  );
}

function lokalniDan(ts: string) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

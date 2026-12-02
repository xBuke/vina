"use client";
import { useState } from "react";
import { useStore } from "@/lib/store";
import { fd, fdt } from "@/lib/format";
import { Select } from "./ui";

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

export default function Dnevnik() {
  const { data, undo } = useStore();
  const [tko, setTko] = useState("");
  const [sto, setSto] = useState("");
  type Item = { k: string; kada: string; datum: string; ime: string; text: string; opId?: string; undone?: boolean; canUndo?: boolean; tip: string };
  const items: Item[] = [
    ...data.operacije.map((o) => ({ k: o.id, kada: o.kada, datum: o.datum, ime: o.ime || "?", text: o.opis, opId: o.id, undone: !!o.ponistena_s, canUndo: !o.ponistena_s && !!o.user_id && o.vrsta !== "ponistenje", tip: "unos" })),
    ...data.promjene.map((p) => ({ k: "p" + p.id, kada: p.kada, datum: p.kada.slice(0, 10), ime: p.ime || "?", text: opisPromjene(p.tablica, p.radnja, p.staro, p.novo), tip: "postavke" })),
  ].sort((a, b) => b.kada.localeCompare(a.kada));
  const ljudi = [...new Set(items.map((i) => i.ime))].sort();
  const shown = items.filter((i) => (!tko || i.ime === tko) && (!sto || i.tip === sto)).slice(0, 400);

  return (
    <div className="max-w-3xl">
      <h1 className="text-[32px] font-bold leading-tight mb-1">Dnevnik</h1>
      <p className="text-mute mb-4">Sve što je itko upisao, s imenom i vremenom. Ovdje se ništa ne može obrisati. Greška se ispravlja tipkom „Poništi”, a i to ostaje zapisano.</p>
      <div className="grid grid-cols-2 gap-2 mb-4">
        <Select value={tko} onChange={(e) => setTko(e.target.value)} aria-label="Tko"><option value="">Svi ljudi</option>{ljudi.map((l) => <option key={l}>{l}</option>)}</Select>
        <Select value={sto} onChange={(e) => setSto(e.target.value)} aria-label="Što"><option value="">Sve</option><option value="unos">Rad u podrumu</option><option value="postavke">Promjene postavki</option></Select>
      </div>
      <ul className="divide-y divide-line">
        {shown.map((i) => (
          <li key={i.k} className={`py-3 ${i.undone ? "opacity-50" : ""}`}>
            <div className={`text-[16px] ${i.undone ? "line-through" : ""}`}>{i.text}</div>
            <div className="text-sm text-mute flex flex-wrap gap-x-2 items-center">
              <span className="font-semibold text-ink/80">{i.ime}</span>
              <span>{i.tip === "unos" ? `za ${fd(i.datum)}, upisano ${fdt(i.kada)}` : fdt(i.kada)}</span>
              {i.undone && <span>· poništeno</span>}
              {i.canUndo && <button onClick={() => undo(i.opId!)} className="ml-auto underline text-wine font-semibold min-h-9">Poništi</button>}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

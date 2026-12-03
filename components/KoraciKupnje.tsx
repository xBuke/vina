"use client";
// Tri koraka do pretplate nakon „Kreni mjesečno/godišnje” na naslovnici: e-mail, naziv vinarije, plaćanje.
// Isti prikaz stoji na prijavi, na otvaranju vinarije i na ekranu prije Stripea, da kupac zna gdje je.
import { T, odabraniJezik } from "@/lib/jezici";

export type Plan = "mjesecno" | "godisnje";
export function odabraniPlan(): Plan | null {
  try { const p = localStorage.getItem("podrum-plan"); return p === "mjesecno" || p === "godisnje" ? p : null; } catch { return null; }
}

export default function KoraciKupnje({ plan, korak }: { plan: Plan; korak: 1 | 2 | 3 }) {
  const t = T[odabraniJezik() || "hr"].kupnja;
  return (
    <div className="mb-5" data-koraci={korak}>
      <div className="font-bold text-[17px] mb-2">{plan === "godisnje" ? t.god : t.mj}</div>
      <ol className="grid grid-cols-3 gap-1.5">
        {t.koraci.map((n, i) => {
          const sad = i + 1 === korak, gotov = i + 1 < korak;
          return (
            <li key={n} aria-current={sad ? "step" : undefined} className={`rounded-lg px-2 py-1.5 border text-[13.5px] leading-tight ${sad ? "border-wine bg-wine text-white" : gotov ? "border-wine/40 bg-wine/5" : "border-line text-mute"}`}>
              <span className="block font-bold tabular">{gotov ? "✓" : `${i + 1}.`}</span>{n}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

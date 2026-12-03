"use client";
// Pločice plana podruma. Iste komponente crtaju plan na naslovnici (iz demo predloška)
// i radni plan u aplikaciji (iz baze), pa posuda svugdje izgleda i čita se jednako.
import type { Posuda, Vino } from "@/lib/types";
import type { PlanTekst } from "@/lib/jezici";
import { num, vinoIme } from "@/lib/format";
import { PosudaCrtez, oblikPosude, razinaPosude } from "./Vessel";

type Zajednicko = { vino: (id: string | null) => Vino | undefined; onOdaberi: (p: Posuda) => void; odabrana?: string | null; t: PlanTekst };

/** Što čitač ekrana kaže za posudu: oznaka, materijal, vino, količina, status. Ništa ne ovisi o boji. */
export function opisPosude(p: Posuda, v: Vino | undefined, t: PlanTekst) {
  const r = razinaPosude(p);
  const kol = r.stanje === "nepoznato" ? t.nepoznato : r.stanje === "prazno" ? t.prazno : `${num(p.litara, 0)} L${p.litraza ? ` ${t.od} ${num(p.litraza, 0)} L` : ""}`;
  return [p.vrsta === "bacva" ? `${t.bacva} ${p.oznaka}` : p.oznaka, t.oblik[oblikPosude(p)], v && r.stanje !== "prazno" ? vinoIme(v) : "", kol, p.status !== "ok" ? t.status[p.status] : ""].filter(Boolean).join(", ");
}

/** Najvažnija količina uz posudu, kratko. */
export function kolicinaTekst(p: Posuda, t: PlanTekst) {
  const r = razinaPosude(p);
  if (r.stanje === "nepoznato") return "? L";
  if (r.stanje === "prazno") return t.prazno;
  return `${num(p.litara, 0)} L`;
}

export function TankPlocica({ p, max, dodatak, vino, onOdaberi, odabrana, t, s = 1 }: Zajednicko & { p: Posuda; max: number; dodatak?: React.ReactNode; s?: number }) {
  const v = vino(p.vino_id);
  const r = razinaPosude(p);
  const on = odabrana === p.id;
  return (
    <button type="button" onClick={() => onOdaberi(p)} aria-pressed={odabrana === undefined ? undefined : on} aria-label={opisPosude(p, v, t)} data-posuda={p.oznaka}
      className={`flex flex-col items-center justify-end min-w-[78px] rounded-xl px-0.5 pt-2 pb-2 border ${on ? "border-ink bg-white shadow-sm" : "border-transparent hover:bg-white/80"} focus-visible:outline-2 focus-visible:outline-wine`}>
      <PosudaCrtez p={p} boja={v?.boja || "#9a9a9a"} max={max} s={s} detalj={s < 1 ? 1 : undefined} />
      <span className="font-cond font-bold text-[19px] leading-none mt-1.5">{p.oznaka}</span>
      <span className={`tabular whitespace-nowrap text-[15px] leading-tight ${r.stanje === "prazno" ? "text-mute" : "font-semibold"}`}>{kolicinaTekst(p, t)}</span>
      <span className="text-[12.5px] text-mute tabular whitespace-nowrap leading-tight">{r.stanje === "nepoznato" ? t.nepoznato : p.litraza ? `${t.od} ${num(p.litraza, 0)}` : `${t.od} ?`}</span>
      {dodatak}
      {p.status !== "ok" && <span className="mt-0.5 rounded px-1 text-[12px] font-semibold border border-ink/70 leading-tight">{t.kratko[p.status]}</span>}
      <span className="text-[13px] w-[78px] text-center leading-tight line-clamp-2 mt-0.5 min-h-[2lh]">{v && r.stanje !== "prazno" ? vinoIme(v) : ""}</span>
    </button>
  );
}

/** Bačva: mala posuda, ali cijela pločica je dodirna površina (najmanje 56 × 64 px). */
export function BacvaPlocica({ p, vino, onOdaberi, odabrana, t }: Zajednicko & { p: Posuda }) {
  const v = vino(p.vino_id);
  const on = odabrana === p.id;
  return (
    <button type="button" onClick={() => onOdaberi(p)} aria-pressed={odabrana === undefined ? undefined : on} aria-label={opisPosude(p, v, t)} data-posuda={p.oznaka}
      className={`flex flex-col items-center justify-center min-h-16 rounded-lg px-0.5 py-1.5 border ${on ? "border-ink bg-white shadow-sm" : "border-transparent hover:bg-white/80"} focus-visible:outline-2 focus-visible:outline-wine`}>
      <PosudaCrtez p={p} boja={v?.boja || "#9a9a9a"} />
      <span className="font-cond font-semibold text-[15px] leading-none mt-1">{p.oznaka}</span>
      {p.status !== "ok" && <span className="text-[11.5px] font-semibold leading-tight">{t.kratko[p.status]}</span>}
    </button>
  );
}

export function PlanTankovi({ tankovi, max, dodatak, s, ...z }: Zajednicko & { tankovi: Posuda[]; max: number; dodatak?: (p: Posuda) => React.ReactNode; s?: number }) {
  return (
    <div className="flex flex-wrap items-end gap-x-0 sm:gap-x-1 gap-y-3">
      {tankovi.map((p) => <TankPlocica key={p.id} p={p} max={max} s={s} dodatak={dodatak?.(p)} {...z} />)}
    </div>
  );
}

export function PlanBacve({ bacve, ...z }: Zajednicko & { bacve: Posuda[] }) {
  return (
    <div className="grid gap-1" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(60px, 1fr))" }}>
      {bacve.map((p) => <BacvaPlocica key={p.id} p={p} {...z} />)}
    </div>
  );
}

/** Koliko je bačava puno, prazno i bez upisane količine. Za bačve se vodi samo to, pa se to i prikazuje. */
export function bacveSazetak(bs: Posuda[], t: PlanTekst) {
  const pune = bs.filter((b) => (b.litara || 0) > 0).length, nep = bs.filter((b) => b.litara == null).length, prazne = bs.length - pune - nep;
  return [pune ? `${t.puna}: ${pune}` : "", prazne ? `${t.prazna}: ${prazne}` : "", nep ? `${t.nepoznato}: ${nep}` : ""].filter(Boolean).join(" · ");
}

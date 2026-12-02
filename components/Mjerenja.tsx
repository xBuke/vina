"use client";
import { useState } from "react";
import { mojeIme, useStore } from "@/lib/store";
import { kadaTekst, num, parseNum } from "@/lib/format";
import type { Mjerenje } from "@/lib/types";
import { Btn, Field, Notice, NumInput, Seg, Sheet } from "./ui";
import Icon from "./Icon";

const VRSTE: Record<Mjerenje["vrsta"], [string, string]> = { temp: ["Temperatura", "°C"], babo: ["Šećer (Babo)", "°"], gustoca: ["Gustoća", "g/L"] };

/** Graf mjerenja kroz vrijeme, s granicama. */
export function GrafMjerenja({ m, min, max, jedinica = "°C", visina = 140 }: { m: Mjerenje[]; min?: number | null; max?: number | null; jedinica?: string; visina?: number }) {
  if (m.length < 2) return <p className="text-mute text-[14px]">{m.length ? `Jedno mjerenje: ${num(m[0].vrijednost, 1)} ${jedinica}` : "Još nema mjerenja."}</p>;
  const t = [...m].sort((a, b) => a.kada.localeCompare(b.kada));
  const W = 320, H = visina, pl = 30, pr = 8, pt = 10, pb = 18;
  const xs = t.map((x) => new Date(x.kada).getTime()), ys = t.map((x) => x.vrijednost);
  const lo = Math.min(...ys, min ?? Infinity) - 1, hi = Math.max(...ys, max ?? -Infinity) + 1;
  const x0 = xs[0], x1 = xs[xs.length - 1];
  const sx = (x: number) => pl + ((x - x0) / Math.max(1, x1 - x0)) * (W - pl - pr);
  const sy = (y: number) => pt + (1 - (y - lo) / Math.max(0.1, hi - lo)) * (H - pt - pb);
  const d = t.map((x, i) => `${i ? "L" : "M"}${sx(xs[i]).toFixed(1)},${sy(x.vrijednost).toFixed(1)}`).join(" ");
  const izvan = (v: number) => (max != null && v > max) || (min != null && v < min);
  const ticks = [lo + 1, (lo + hi) / 2, hi - 1];
  const kratko = x1 - x0 < 36 * 3600e3;
  const oznaka = (x: number) => kratko ? new Date(x).toLocaleTimeString("hr-HR", { hour: "2-digit", minute: "2-digit" }) : new Date(x).toLocaleDateString("hr-HR", { day: "numeric", month: "numeric" });
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`Mjerenja od ${num(ys[0], 1)} do ${num(ys[ys.length - 1], 1)} ${jedinica}`}>
      {min != null && max != null && <rect x={pl} y={sy(max)} width={W - pl - pr} height={Math.max(0, sy(min) - sy(max))} fill="#10b981" opacity="0.08" />}
      {[min, max].map((g, i) => g != null && <line key={i} x1={pl} x2={W - pr} y1={sy(g)} y2={sy(g)} stroke="#10b981" strokeDasharray="4 3" strokeWidth="1" />)}
      {ticks.map((y, i) => <text key={i} x={pl - 4} y={sy(y) + 3} fontSize="9" textAnchor="end" fill="#6b625a">{num(y, 0)}</text>)}
      <path d={d} fill="none" stroke="#7d1631" strokeWidth="2" strokeLinejoin="round" />
      {t.length <= 60 && t.map((x, i) => <circle key={x.id} cx={sx(xs[i])} cy={sy(x.vrijednost)} r="2.6" fill={izvan(x.vrijednost) ? "#dc2626" : "#7d1631"} />)}
      <text x={pl} y={H - 4} fontSize="9" fill="#6b625a">{oznaka(x0)}</text>
      <text x={W - pr} y={H - 4} fontSize="9" fill="#6b625a" textAnchor="end">{oznaka(x1)}</text>
    </svg>
  );
}

/** Odjeljak u kartici posude: zadnja temperatura i graf. */
export function TempOdjeljak({ posudaId }: { posudaId: string }) {
  const { data, open, posuda } = useStore();
  const p = posuda(posudaId)!;
  const m = data.mjerenja.filter((x) => x.posuda_id === posudaId);
  const t = m.filter((x) => x.vrsta === "temp");
  const b = m.filter((x) => x.vrsta === "babo");
  if (!m.length && p.temp_min == null && p.temp_max == null) return null;
  const z = t[0];
  const izvan = z && ((p.temp_max != null && z.vrijednost > p.temp_max) || (p.temp_min != null && z.vrijednost < p.temp_min));
  return (
    <div className="rounded-2xl border border-line p-4 mb-3">
      <div className="flex items-center gap-2 mb-2">
        <Icon n="temp" size={18} className={izvan ? "text-red-600" : "text-mute"} />
        <b className="flex-1">Temperatura{b.length ? " i fermentacija" : ""}</b>
        <button onClick={() => open({ kind: "mjerenje", posuda: posudaId })} className="text-wine font-semibold text-[15px] min-h-9">Upiši / granice</button>
      </div>
      {z && (
        <p className={`mb-2 ${izvan ? "text-red-700 font-semibold" : ""}`}>
          <span className="font-cond font-bold text-[28px] tabular">{num(z.vrijednost, 1)} °C</span>{" "}
          <span className="text-mute text-[13.5px]">{kadaTekst(z.kada)}{z.izvor === "uredaj" ? " · senzor" : ` · ${z.ime || "ručno"}`}</span>
        </p>
      )}
      {t.length > 0 && <GrafMjerenja m={t.slice(0, 500)} min={p.temp_min} max={p.temp_max} />}
      {b.length > 1 && <div className="mt-2"><div className="text-[13px] text-mute">Šećer (Babo)</div><GrafMjerenja m={b.slice(0, 200)} jedinica="°" visina={100} /></div>}
      {(p.temp_min != null || p.temp_max != null) && <p className="text-[13px] text-mute mt-1">Granice: {p.temp_min ?? "–"} do {p.temp_max ?? "–"} °C</p>}
    </div>
  );
}

export function MjerenjeSheet({ posuda: posudaId }: { posuda: string }) {
  const { data, posuda, save, close, userId, reload, setToast } = useStore();
  const p = posuda(posudaId);
  const [vrsta, setVrsta] = useState<Mjerenje["vrsta"]>("temp");
  const [v, setV] = useState("");
  const [min, setMin] = useState(p?.temp_min != null ? String(p.temp_min).replace(".", ",") : "");
  const [max, setMax] = useState(p?.temp_max != null ? String(p.temp_max).replace(".", ",") : "");
  const [err, setErr] = useState<string | null>(null);
  if (!p) return null;
  const m = data.mjerenja.filter((x) => x.posuda_id === p.id);
  const upisi = async () => {
    const n = parseNum(v);
    if (n == null) return setErr("Upiši vrijednost.");
    const { sb } = await import("@/lib/supabase");
    const { error } = await sb.from("podrum_mjerenja").insert({ vinarija_id: data.vinarija.id, posuda_id: p.id, vrsta, vrijednost: n, izvor: "rucno", ime: mojeIme(data, userId) });
    if (error) return setErr("Ne mogu spremiti.");
    await reload(); setToast({ text: `${p.oznaka}: ${VRSTE[vrsta][0].toLowerCase()} ${num(n, 1)} ${VRSTE[vrsta][1]}` }); setV("");
  };
  const granice = () => save("podrum_posude", { temp_min: parseNum(min), temp_max: parseNum(max) }, p.id, "Granice spremljene. Ako temperatura iskoči, javit će se na Pregledu.");
  return (
    <Sheet open onClose={close} title={`${p.oznaka}: mjerenja`}>
      <Seg value={vrsta} onChange={setVrsta} options={[["temp", "Temperatura"], ["babo", "Babo"], ["gustoca", "Gustoća"]]} />
      <Field label={`${VRSTE[vrsta][0]} sada`} htmlFor="mv"><NumInput id="mv" value={v} onChange={setV} unit={VRSTE[vrsta][1]} autoFocus /></Field>
      {err && <Notice tone="error">{err}</Notice>}
      <Btn className="w-full mb-5" onClick={upisi}>Upiši mjerenje</Btn>
      <div className="rounded-2xl bg-panel p-4 mb-4">
        <div className="font-semibold mb-1">Granice temperature</div>
        <p className="text-[13.5px] text-mute mb-2">Za fermentaciju, npr. 14 do 18 °C. Kad mjerenje izađe iz granica, upozorenje se pojavi na Pregledu.</p>
        <div className="grid grid-cols-2 gap-2 mb-2">
          <NumInput value={min} onChange={setMin} unit="°C min" />
          <NumInput value={max} onChange={setMax} unit="°C max" />
        </div>
        <Btn kind="ghost" className="w-full !min-h-11" onClick={granice}>Spremi granice</Btn>
      </div>
      <GrafMjerenja m={m.filter((x) => x.vrsta === vrsta)} min={vrsta === "temp" ? p.temp_min : null} max={vrsta === "temp" ? p.temp_max : null} jedinica={VRSTE[vrsta][1]} />
      <ul className="mt-3 divide-y divide-line text-[14.5px]">
        {m.filter((x) => x.vrsta === vrsta).slice(0, 12).map((x) => <li key={x.id} className="py-1.5 flex"><span className="flex-1 text-mute">{kadaTekst(x.kada)} · {x.izvor === "uredaj" ? "senzor" : x.ime}</span><b className="tabular">{num(x.vrijednost, 1)} {VRSTE[vrsta][1]}</b></li>)}
      </ul>
      <p className="text-[13px] text-mute mt-4">Senzori na tankovima mogu slati temperaturu sami. Upute i ključ su u Postavkama, pod „Senzori”.</p>
    </Sheet>
  );
}

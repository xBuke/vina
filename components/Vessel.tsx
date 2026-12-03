"use client";
// Zajednički crtež posuda: koriste ga naslovnica, demo i radni plan podruma.
// Pravila:
//  · oblik i materijal prepoznaju se i u sivim tonovima (silueta + svjetlina + tekstura)
//  · tijelo posude uvijek ostaje u svom materijalu; koliko je vina pokazuje uska mjerka uz desni rub, u boji vina
//  · potvrđeno prazno = prazna mjerka punog obruba; nepoznata količina = isprekidana mjerka
//  · na malim veličinama crta se manje detalja (detalj 0, 1, 2)
import { useId } from "react";
import type { Posuda } from "@/lib/types";

type P = Pick<Posuda, "vrsta" | "materijal" | "litraza" | "litara" | "status">;
export type Oblik = "inox" | "beton" | "jaje" | "bacva" | "drvo" | "neutral";

export function oblikPosude(p: Pick<Posuda, "vrsta" | "materijal">): Oblik {
  const m = (p.materijal || "").toLowerCase().trim();
  if (p.vrsta === "bacva") return "bacva";
  if (m.startsWith("jaje")) return "jaje";
  if (m.startsWith("beton")) return "beton";
  if (m === "drvo" || m === "barrique") return "drvo";
  if (m === "inox") return "inox";
  return "neutral";
}

export type Razina = { stanje: "nepoznato" | "prazno" | "dio" | "puno"; udio: number; posto: number | null };
/** Koliko je posuda puna. Razlikuje potvrđeno prazno (0 L) od nepoznate količine (nije upisano). */
export function razinaPosude(p: Pick<Posuda, "litraza" | "litara">): Razina {
  if (p.litara == null) return { stanje: "nepoznato", udio: 0, posto: null };
  if (p.litara <= 0) return { stanje: "prazno", udio: 0, posto: 0 };
  if (!p.litraza) return { stanje: "dio", udio: 1, posto: null };
  const u = Math.min(1, p.litara / p.litraza);
  return { stanje: u >= 0.97 ? "puno" : "dio", udio: u, posto: Math.round(u * 100) };
}

/** Mjere tijela posude u pikselima, razmjerno kapacitetu (korijen, da 500 L ne nestane kraj 5.000 L). */
export function mjerePosude(p: Pick<Posuda, "vrsta" | "materijal" | "litraza">, max = 10200, s = 1) {
  const o = oblikPosude(p);
  const k = Math.max(0.18, Math.min(1, Math.sqrt((p.litraza || 1500) / Math.max(max, 1))));
  const d: Record<Oblik, [number, number]> = {
    inox: [30 + 34 * k, 52 + 92 * k], beton: [42 + 44 * k, 42 + 60 * k], jaje: [36 + 34 * k, 50 + 62 * k],
    drvo: [42 + 42 * k, 46 + 64 * k], neutral: [34 + 34 * k, 46 + 70 * k], bacva: (p.litraza || 225) > 700 ? [62, 46] : [46, 34],
  };
  return { o, bw: Math.round(d[o][0] * s), bh: Math.round(d[o][1] * s) };
}

const C = {
  inoxRub: "#77818b", betonRub: "#7d766b", beton: "#c9c2b6", jaje: "#d2cbbf", betonTocka: "#a59d90", celik: "#aeb6be", celikRub: "#69727c",
  drvo: "#b17c48", drvoTamno: "#8b5b2d", drvoRub: "#633e1d", obruc: "#403b37", nogar: "#8a8277", neutral: "#f1eee9", neutralRub: "#9a938a",
  mjerka: "#ece7df", mjerkaRub: "#4e4943",
};

export function PosudaCrtez({ p, boja, max = 10200, s = 1, detalj, className = "block" }: { p: P; boja: string; max?: number; s?: number; detalj?: 0 | 1 | 2; className?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const { o, bw, bh } = mjerePosude(p, max, s);
  const d = detalj ?? (s >= 1.5 ? 2 : bw < 38 || s < 0.8 ? 0 : 1);
  const r = razinaPosude(p);
  const gw = Math.max(5, Math.round(6 * s)), gap = Math.max(3, Math.round(4 * s));
  const W = bw + gap + gw + 1, H = bh;
  const cx = bw / 2;
  const crtkano = p.litraza == null ? "4 3" : undefined;
  let tijelo: React.ReactNode, gy0 = bh * 0.1, gy1 = bh * 0.9;

  if (o === "inox") {
    const nh = d >= 1 ? Math.max(2, bh * 0.025) : 0, dh = Math.min(bw * 0.2, bh * 0.13), lh = Math.max(5, bh * 0.13), ch = Math.max(3, bh * 0.05);
    const yT = nh + dh + 1, yB = bh - lh - ch;
    const put = `M1 ${yT} A${cx - 1} ${dh} 0 0 1 ${bw - 1} ${yT} L${bw - 1} ${yB} L${cx} ${yB + ch} L1 ${yB}Z`;
    gy0 = yT; gy1 = yB;
    tijelo = (<>
      <defs>
        <linearGradient id={uid + "m"} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#b3bbc4" /><stop offset=".2" stopColor="#edf0f3" /><stop offset=".33" stopColor="#ffffff" /><stop offset=".52" stopColor="#d3d9df" /><stop offset=".86" stopColor="#a9b1ba" /><stop offset="1" stopColor="#959ea8" />
        </linearGradient>
      </defs>
      <g stroke={C.inoxRub} strokeWidth={Math.max(1.5, 2 * Math.min(s, 1.4))} strokeLinecap="round">
        <line x1={bw * 0.14} y1={yB} x2={bw * 0.1} y2={bh - 1} /><line x1={bw * 0.86} y1={yB} x2={bw * 0.9} y2={bh - 1} />
        {d >= 1 && <><line x1={bw * 0.03} y1={bh - 1} x2={bw * 0.18} y2={bh - 1} /><line x1={bw * 0.82} y1={bh - 1} x2={bw * 0.97} y2={bh - 1} /></>}
      </g>
      {d >= 1 && <rect x={cx - bw * 0.09} y={0.5} width={bw * 0.18} height={nh + 1.5} rx="1" fill={C.celik} stroke={C.celikRub} strokeWidth="1" />}
      <path d={put} fill={`url(#${uid}m)`} stroke={C.inoxRub} strokeWidth="1.6" strokeLinejoin="round" strokeDasharray={crtkano} />
      {d >= 1 && [0.34, 0.67].map((q) => <line key={q} x1={2} x2={bw - 2} y1={yT + (yB - yT) * q} y2={yT + (yB - yT) * q} stroke={C.inoxRub} strokeOpacity=".4" strokeWidth="1" />)}
      {d >= 2 && <>
        <ellipse cx={cx} cy={yB - (yB - yT) * 0.17} rx={bw * 0.15} ry={bw * 0.2} fill="#e3e7eb" stroke={C.celikRub} strokeWidth="1.4" />
        <line x1={cx + bw * 0.15} x2={cx + bw * 0.22} y1={yB - (yB - yT) * 0.17} y2={yB - (yB - yT) * 0.17} stroke={C.celikRub} strokeWidth="2" strokeLinecap="round" />
        <rect x={cx - 2} y={yB + ch - 1} width={4} height={Math.min(6, lh * 0.5)} fill={C.celik} stroke={C.celikRub} strokeWidth="1" />
        <circle cx={cx + 5} cy={yB + ch + Math.min(6, lh * 0.5) - 2} r={2.2} fill={C.celikRub} />
      </>}
    </>);
  } else if (o === "beton") {
    const hh = Math.max(3, bh * 0.07), ph = Math.max(3, bh * 0.07), ti = bw * 0.06;
    const y0 = hh, y1 = bh - ph;
    gy0 = y0 + 2; gy1 = y1 - 1;
    tijelo = (<>
      <rect x={bw * 0.08} y={y1 - 1} width={bw * 0.2} height={ph} fill={C.nogar} /><rect x={bw * 0.72} y={y1 - 1} width={bw * 0.2} height={ph} fill={C.nogar} />
      <rect x={cx - bw * 0.15} y={0.75} width={bw * 0.3} height={hh + 1} rx="1" fill={C.celik} stroke={C.celikRub} strokeWidth="1" />
      <path d={`M${1.5 + ti} ${y0} L${bw - 1.5 - ti} ${y0} L${bw - 1.5} ${y1} L1.5 ${y1}Z`} fill={C.beton} stroke={C.betonRub} strokeWidth="2.4" strokeLinejoin="round" strokeDasharray={crtkano} />
      {d >= 1 && tocke(bw, y0, y1, 9)}
      {d >= 1 && <circle cx={cx} cy={y1 - (y1 - y0) * 0.24} r={Math.max(3, bw * 0.1)} fill={C.celik} stroke={C.celikRub} strokeWidth="1.3" />}
      {d >= 2 && <line x1={cx - bw * 0.05} x2={cx + bw * 0.05} y1={y1 - (y1 - y0) * 0.24} y2={y1 - (y1 - y0) * 0.24} stroke={C.celikRub} strokeWidth="1.6" strokeLinecap="round" />}
    </>);
  } else if (o === "jaje") {
    const kh = Math.max(3, bh * 0.06), sh = Math.max(4, bh * 0.1);
    const yT = kh, yB = bh - sh + 1.5, h = yB - yT;
    gy0 = yT + h * 0.12; gy1 = yB - h * 0.06;
    tijelo = (<>
      <path d={`M${cx - bw * 0.24} ${bh - sh - 1} L${cx + bw * 0.24} ${bh - sh - 1} L${cx + bw * 0.34} ${bh - 0.5} L${cx - bw * 0.34} ${bh - 0.5}Z`} fill={C.nogar} />
      <rect x={cx - bw * 0.11} y={0.75} width={bw * 0.22} height={kh + 2} rx="1" fill={C.celik} stroke={C.celikRub} strokeWidth="1" />
      <path d={`M${cx} ${yT} C${cx + bw * 0.36} ${yT} ${bw - 1.5} ${yT + h * 0.4} ${bw - 1.5} ${yT + h * 0.64} C${bw - 1.5} ${yB + h * 0.02} ${cx + bw * 0.28} ${yB} ${cx} ${yB} C${cx - bw * 0.28} ${yB} 1.5 ${yB + h * 0.02} 1.5 ${yT + h * 0.64} C1.5 ${yT + h * 0.4} ${cx - bw * 0.36} ${yT} ${cx} ${yT}Z`}
        fill={C.jaje} stroke={C.betonRub} strokeWidth="2.2" strokeDasharray={crtkano} />
      {d >= 1 && tocke(bw * 0.6, yT + h * 0.3, yB - h * 0.1, 6, bw * 0.2)}
      {d >= 2 && <ellipse cx={cx} cy={yB - h * 0.2} rx={bw * 0.1} ry={bw * 0.12} fill={C.celik} stroke={C.celikRub} strokeWidth="1.2" />}
    </>);
  } else if (o === "drvo") {
    const fh = Math.max(3, bh * 0.06), lh = Math.max(2, bh * 0.035), ti = bw * 0.1;
    const y0 = lh, y1 = bh - fh;
    const xL = (q: number) => 1.5 + ti * (1 - q), xR = (q: number) => bw - 1.5 - ti * (1 - q);
    const ot = Math.max(2, bh * 0.035);
    gy0 = y0 + 2; gy1 = y1 - 1;
    tijelo = (<>
      <rect x={bw * 0.1} y={y1 - 1} width={bw * 0.18} height={fh} fill={C.drvoRub} /><rect x={bw * 0.72} y={y1 - 1} width={bw * 0.18} height={fh} fill={C.drvoRub} />
      <path d={`M${xL(0)} ${y0} L${xR(0)} ${y0} L${xR(1)} ${y1} L${xL(1)} ${y1}Z`} fill={C.drvo} stroke={C.drvoRub} strokeWidth="1.8" strokeLinejoin="round" strokeDasharray={crtkano} />
      {d >= 1 && Array.from({ length: d >= 2 ? 7 : 4 }, (_, i) => { const q = (i + 1) / ((d >= 2 ? 7 : 4) + 1); return <line key={i} x1={xL(0) + (xR(0) - xL(0)) * q} y1={y0} x2={xL(1) + (xR(1) - xL(1)) * q} y2={y1} stroke={C.drvoTamno} strokeWidth="1" />; })}
      {(d === 0 ? [0.2, 0.8] : [0.14, 0.5, 0.86]).map((q) => { const y = y0 + (y1 - y0) * q, q2 = q + ot / (y1 - y0); return <path key={q} d={`M${xL(q) - 0.5} ${y} L${xR(q) + 0.5} ${y} L${xR(q2) + 0.5} ${y + ot} L${xL(q2) - 0.5} ${y + ot}Z`} fill={C.obruc} />; })}
      <rect x={xL(0) - 1} y={0.5} width={xR(0) - xL(0) + 2} height={lh + 1} rx="1" fill={C.drvoTamno} stroke={C.drvoRub} strokeWidth="1" />
      {d >= 2 && <rect x={cx - bw * 0.1} y={y1 - (y1 - y0) * 0.3} width={bw * 0.2} height={(y1 - y0) * 0.16} rx="2" fill={C.drvoTamno} stroke={C.drvoRub} strokeWidth="1.2" />}
    </>);
  } else if (o === "bacva") {
    const ch = d >= 1 ? Math.max(2.5, bh * 0.09) : 0;
    const y0 = 1, y1 = bh - ch - 1, hi = (y1 - y0) * 0.14;
    const put = `M2 ${y0 + hi} Q${cx} ${y0 - hi * 0.9} ${bw - 2} ${y0 + hi} L${bw - 2} ${y1 - hi} Q${cx} ${y1 + hi * 0.9} 2 ${y1 - hi}Z`;
    const ow = Math.max(1.8, bw * 0.055);
    gy0 = y0 + hi * 0.5; gy1 = y1 - hi * 0.5;
    tijelo = (<>
      <defs><clipPath id={uid + "b"}><path d={put} /></clipPath></defs>
      {d >= 1 && <><path d={`M${bw * 0.16} ${bh - 0.5} L${bw * 0.26} ${y1 - 1} L${bw * 0.36} ${bh - 0.5}Z`} fill={C.drvoRub} /><path d={`M${bw * 0.64} ${bh - 0.5} L${bw * 0.74} ${y1 - 1} L${bw * 0.84} ${bh - 0.5}Z`} fill={C.drvoRub} /></>}
      <path d={put} fill={C.drvo} stroke={C.drvoRub} strokeWidth="1.6" strokeLinejoin="round" strokeDasharray={crtkano} />
      <g clipPath={`url(#${uid}b)`}>
        {d >= 1 && [0.36, 0.64].map((q) => { const y = y0 + (y1 - y0) * q, b = hi * 0.5 * (q < 0.5 ? -1 : 1); return <path key={q} d={`M2 ${y} Q${cx} ${y + b} ${bw - 2} ${y}`} fill="none" stroke={C.drvoTamno} strokeWidth="1" />; })}
        {(d === 0 ? [0.14, 0.86] : [0.1, 0.27, 0.73, 0.9]).map((q) => <rect key={q} x={bw * q - ow / 2} y={0} width={ow} height={bh} fill={C.obruc} />)}
      </g>
      {d >= 1 && <circle cx={cx} cy={(y0 + y1) / 2} r={Math.max(1.4, bw * 0.035)} fill={C.drvoRub} />}
    </>);
  } else {
    gy0 = 4; gy1 = bh - 3;
    tijelo = <rect x="1.5" y="1.5" width={bw - 3} height={bh - 3} rx={Math.min(6, bw * 0.14)} fill={C.neutral} stroke={C.neutralRub} strokeWidth="1.6" strokeDasharray="4 3" />;
  }

  const gh = gy1 - gy0, gx = bw + gap, fh = gh * r.udio;
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true" className={className}>
      {tijelo}
      <defs><clipPath id={uid + "g"}><rect x={gx} y={gy0} width={gw} height={gh} rx={gw / 2} /></clipPath></defs>
      <rect x={gx} y={gy0} width={gw} height={gh} rx={gw / 2} fill={r.stanje === "nepoznato" ? "#fff" : C.mjerka} />
      {r.udio > 0 && <rect clipPath={`url(#${uid}g)`} x={gx} y={gy1 - fh} width={gw} height={fh} fill={boja} />}
      {d >= 2 && r.stanje !== "nepoznato" && [0.25, 0.5, 0.75].map((q) => <line key={q} x1={gx} x2={gx + gw * 0.45} y1={gy1 - gh * q} y2={gy1 - gh * q} stroke={C.mjerkaRub} strokeWidth="1" strokeOpacity=".55" />)}
      <rect x={gx} y={gy0} width={gw} height={gh} rx={gw / 2} fill="none" stroke={C.mjerkaRub} strokeWidth="1.1" strokeDasharray={r.stanje === "nepoznato" ? "2.5 2.5" : undefined} />
      {p.status === "otpis" && <path d={`M3 3L${bw - 3} ${bh - 3}M${bw - 3} 3L3 ${bh - 3}`} stroke="#1f1c19" strokeWidth={Math.max(2, 2.2 * s)} strokeLinecap="round" />}
      {p.status === "brett" && <g><path d={`M${cx} 1 L${cx + 8} 15 L${cx - 8} 15Z`} fill="#1f1c19" stroke="#fff" strokeWidth="1.3" strokeLinejoin="round" /><rect x={cx - 0.9} y={5.5} width="1.8" height="5" fill="#fff" /><rect x={cx - 0.9} y={11.6} width="1.8" height="1.8" fill="#fff" /></g>}
      {p.status === "reparirana" && <g><circle cx={cx} cy={9} r={7} fill="#fff" stroke="#1f1c19" strokeWidth="1.4" /><text x={cx} y={12.4} textAnchor="middle" fontSize="9.5" fontWeight="700" fontFamily="Archivo, sans-serif" fill="#1f1c19">R</text></g>}
    </svg>
  );
}

/** Nekoliko nasumično-stalnih točkica: mat mineralna površina betona. */
function tocke(w: number, y0: number, y1: number, n: number, dx = 0) {
  return Array.from({ length: n }, (_, i) => {
    const x = dx + w * (0.14 + ((i * 37) % 73) / 100), y = y0 + (y1 - y0) * (0.1 + ((i * 53) % 80) / 100);
    return <circle key={i} cx={x} cy={y} r={i % 3 === 0 ? 1.1 : 0.8} fill={C.betonTocka} />;
  });
}

/** Stari nazivi, da postojeći pozivi rade. */
export function VesselSvg({ p, color, max, s }: { p: P; color: string; max?: number; s?: number }) { return <PosudaCrtez p={p} boja={color} max={max} s={s} />; }
export function BarrelSvg({ p, color, s }: { p: P; color: string; s?: number }) { return <PosudaCrtez p={p} boja={color} s={s} />; }

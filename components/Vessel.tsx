import type { Posuda } from "@/lib/types";

export function VesselSvg({ p, color, max = 10200 }: { p: Posuda; color: string; max?: number }) {
  const k = Math.sqrt((p.litraza || 1500) / max);
  const f = p.litraza && p.litara ? Math.min(1, p.litara / p.litraza) : p.litara ? 1 : 0;
  const dash = p.litraza == null ? "4 3" : undefined;
  const m = p.materijal;
  let w: number, h: number, shape: React.ReactNode, extra: React.ReactNode = null;
  const mc = m.startsWith("beton") || m.startsWith("jaje") ? "#a99f91" : m === "drvo" ? "#9b6a3c" : "#9aa3ac";
  const bg = m.startsWith("beton") || m.startsWith("jaje") ? "#ece8e2" : m === "drvo" ? "#efe3d6" : "#eef0f2";
  if (m.startsWith("jaje")) {
    w = Math.round(34 + 30 * k); h = Math.round(46 + 62 * k);
    shape = <path d={`M${w / 2} 3 C${w * 1.02} 3 ${w - 2} ${h * 0.62} ${w - 2} ${h * 0.7} C${w - 2} ${h - 3} ${w / 2 + 6} ${h - 3} ${w / 2} ${h - 3} C${w / 2 - 6} ${h - 3} 2 ${h - 3} 2 ${h * 0.7} C2 ${h * 0.62} ${-w * 0.02} 3 ${w / 2} 3Z`} />;
  } else if (m.startsWith("beton")) {
    w = Math.round(38 + 42 * k); h = Math.round(38 + 70 * k);
    shape = <rect x="2" y="2" width={w - 4} height={h - 4} rx="3" />;
  } else if (m === "drvo") {
    w = Math.round(44 + 44 * k); h = Math.round(40 + 70 * k);
    shape = <rect x="2" y="2" width={w - 4} height={h - 4} rx={Math.round(w * 0.22)} />;
    extra = [0.22, 0.5, 0.78].map((q) => <line key={q} x1="3" x2={w - 3} y1={h * q} y2={h * q} stroke="#5b3d21" strokeOpacity=".35" strokeWidth="1.5" />);
  } else {
    w = Math.round(30 + 36 * k); h = Math.round(44 + 96 * k);
    const b = h - 10;
    shape = <path d={`M2 8 Q2 2 ${w / 2} 2 Q${w - 2} 2 ${w - 2} 8 L${w - 2} ${b - 8} L${w / 2} ${b} L2 ${b - 8}Z`} />;
    extra = (<>
      <line x1="7" x2="5" y1={b - 6} y2={h - 1} stroke="#8f98a1" strokeWidth="2" />
      <line x1={w - 7} x2={w - 5} y1={b - 6} y2={h - 1} stroke="#8f98a1" strokeWidth="2" />
    </>);
  }
  const id = "c" + p.id.replace(/-/g, "");
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true" className="block">
      <defs><clipPath id={id}>{shape}</clipPath></defs>
      <g fill={bg} stroke={mc} strokeWidth="2" strokeDasharray={dash}>{shape}</g>
      <rect clipPath={`url(#${id})`} x="0" y={h - h * f} width={w} height={h * f} fill={color} opacity=".92" />
      <g fill="none" stroke={mc} strokeWidth="2" strokeDasharray={dash}>{shape}</g>
      {extra}
    </svg>
  );
}

export function BarrelSvg({ p, color }: { p: Posuda; color: string }) {
  const full = (p.litara || 0) > 0;
  return (
    <svg width="38" height="30" viewBox="0 0 38 30" aria-hidden="true" className="block">
      <rect x="2" y="4" width="34" height="22" rx="9" fill={full ? color : "#fff"} stroke="#9b6a3c" strokeWidth="2" />
      <line x1="12" x2="12" y1="5" y2="25" stroke="#9b6a3c" strokeWidth="1.5" />
      <line x1="26" x2="26" y1="5" y2="25" stroke="#9b6a3c" strokeWidth="1.5" />
      {p.status === "brett" && <circle cx="33" cy="5" r="5" fill="#c2410c" stroke="#fff" strokeWidth="1.5" />}
      {p.status === "reparirana" && <circle cx="33" cy="5" r="5" fill="#6b7280" stroke="#fff" strokeWidth="1.5" />}
      {p.status === "otpis" && <path d="M7 6L31 24M31 6L7 24" stroke="#1b1714" strokeWidth="2.2" />}
    </svg>
  );
}

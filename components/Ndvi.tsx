"use client";
import { tr } from "@/lib/i18n";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { fd, num } from "@/lib/format";
import { ndviBoja, ndviOpis, useNdvi, zadnja, zaostaju, type NdviTocka } from "@/lib/ndvi";
import type { Parcela } from "@/lib/types";
import { Btn, Notice } from "./ui";
import Icon from "./Icon";
import { bojaSorte } from "./Karta";

const MJ = ["sij", "velj", "ožu", "tra", "svi", "lip", "srp", "kol", "ruj", "lis", "stu", "pro"];

/** Prosjek svih tabli po datumu snimke (vagano površinom). */
function prosjek(parcele: Parcela[], podaci: Map<string, NdviTocka[]>) {
  const m = new Map<string, { s: number; w: number }>();
  parcele.forEach((p) => {
    const w = Number(p.povrsina_ha || 0) || 1;
    (podaci.get(p.id) || []).forEach((t) => { const x = m.get(t.d) || { s: 0, w: 0 }; x.s += t.v * w; x.w += w; m.set(t.d, x); });
  });
  return [...m.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([d, x]) => ({ d, v: x.s / x.w, sd: 0 }));
}

export function NdviGraf({ serije, istaknuta, visina = 220 }: { serije: { id: string; boja: string; tocke: NdviTocka[]; debljina?: number; crtkano?: boolean }[]; istaknuta?: string | null; visina?: number }) {
  const sve = serije.flatMap((s) => s.tocke);
  if (!sve.length) return <div className="text-mute text-[14px] py-6 text-center">{tr("Još nema jasnih snimki.")}</div>;
  const W = 640, H = visina, L = 34, R = 10, T = 10, B = 24;
  const xs = sve.map((t) => new Date(t.d).getTime());
  const x0 = Math.min(...xs), x1 = Math.max(...xs, x0 + 864e5);
  const y0 = Math.min(0, ...sve.map((t) => t.v)), y1 = Math.max(0.8, ...sve.map((t) => t.v));
  const sx = (d: string) => L + ((new Date(d).getTime() - x0) / (x1 - x0)) * (W - L - R);
  const sy = (v: number) => T + (1 - (v - y0) / (y1 - y0)) * (H - T - B);
  const mjeseci: { x: number; l: string }[] = [];
  const c = new Date(x0); c.setDate(1); c.setMonth(c.getMonth() + 1);
  while (c.getTime() <= x1) { mjeseci.push({ x: sx(c.toISOString().slice(0, 10)), l: MJ[c.getMonth()] }); c.setMonth(c.getMonth() + 1); }
  const pas = [[0, 0.2], [0.2, 0.35], [0.35, 0.5], [0.5, 0.65], [0.65, y1]].filter(([a]) => a < y1);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={tr("Krivulja NDVI kroz godinu")}>
      {pas.map(([a, b]) => <rect key={a} x={L} width={W - L - R} y={sy(b)} height={sy(a) - sy(b)} fill={ndviBoja(a + 0.01)} opacity="0.12" />)}
      {[0, 0.2, 0.4, 0.6, 0.8].filter((v) => v <= y1).map((v) => (
        <g key={v}><line x1={L} x2={W - R} y1={sy(v)} y2={sy(v)} stroke="#e7e2dc" /><text x={L - 6} y={sy(v) + 4} textAnchor="end" fontSize="11" fill="#8a8178">{num(v, 1)}</text></g>
      ))}
      {mjeseci.map((m, i) => <text key={i} x={m.x} y={H - 6} textAnchor="middle" fontSize="11" fill="#8a8178">{m.l}</text>)}
      {serije.map((s) => {
        if (!s.tocke.length) return null;
        const on = !istaknuta || istaknuta === s.id;
        const pts = s.tocke.map((t) => `${sx(t.d)},${sy(t.v)}`).join(" ");
        return (
          <g key={s.id} opacity={on ? 1 : 0.18}>
            <polyline points={pts} fill="none" stroke={s.boja} strokeWidth={s.debljina || 2} strokeLinejoin="round" strokeDasharray={s.crtkano ? "5 4" : undefined} />
            {on && istaknuta === s.id && s.tocke.map((t) => <circle key={t.d} cx={sx(t.d)} cy={sy(t.v)} r="2.6" fill={s.boja} />)}
          </g>
        );
      })}
    </svg>
  );
}

export function NdviSpark({ tocke, boja = "#2f7d5b" }: { tocke: NdviTocka[]; boja?: string }) {
  if (tocke.length < 2) return <span className="inline-block w-24" />;
  const W = 96, H = 26;
  const xs = tocke.map((t) => new Date(t.d).getTime());
  const x0 = xs[0], x1 = xs[xs.length - 1];
  const pts = tocke.map((t, i) => `${((xs[i] - x0) / Math.max(1, x1 - x0)) * W},${H - 2 - Math.max(0, Math.min(1, t.v / 0.9)) * (H - 4)}`).join(" ");
  return <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} aria-hidden><polyline points={pts} fill="none" stroke={boja} strokeWidth="1.8" strokeLinejoin="round" /></svg>;
}

function trend(t: NdviTocka[]) {
  const z = zadnja(t);
  if (!z) return null;
  const prije = [...t].reverse().find((x) => new Date(z.d).getTime() - new Date(x.d).getTime() >= 20 * 864e5);
  return prije ? z.v - prije.v : null;
}

export function NdviTab({ parcele, naKartu }: { parcele: Parcela[]; naKartu: () => void }) {
  const { open } = useStore();
  const sGeom = parcele.filter((p) => p.geom);
  const { podaci, ucitava, greska, ucitaj } = useNdvi(sGeom);
  const [odabrana, setOdabrana] = useState<string | null>(null);
  const avg = useMemo(() => prosjek(sGeom, podaci), [podaci]); // eslint-disable-line react-hooks/exhaustive-deps
  const slabe = zaostaju(sGeom, podaci);
  const zadnjiDatum = [...podaci.values()].map((t) => zadnja(t)?.d || "").sort().pop();

  if (!sGeom.length) {
    return (
      <div className="rounded-2xl border border-dashed border-line bg-white p-8 text-center max-w-xl mx-auto">
        <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-800 grid place-items-center mx-auto mb-3"><Icon n="satelit" size={24} /></div>
        <h2 className="text-[19px] font-bold mb-1">{tr("Zdravlje vinograda sa satelita")}</h2>
        <p className="text-mute mb-4">{tr("Europski satelit Sentinel-2 snima svaku tablu otprilike svakih 5 dana. Da bismo izračunali koliko je vinograd zelen i bujan, table moraju biti na karti.")}</p>
        <Btn onClick={naKartu}><Icon n="karta" size={18} />{tr("Stavi table na kartu")}</Btn>
      </div>
    );
  }

  const redovi = sGeom.map((p) => {
    const t = podaci.get(p.id) || [];
    return { p, t, z: zadnja(t), tr: trend(t) };
  }).sort((a, b) => (a.z?.v ?? 9) - (b.z?.v ?? 9));

  return (
    <div className="grid xl:grid-cols-[1fr_360px] gap-4">
      <div className="space-y-4 min-w-0">
        <div className="rounded-2xl border border-line bg-white p-4">
          <div className="flex flex-wrap items-start gap-2 mb-2">
            <div className="flex-1 min-w-[200px]">
              <h2 className="font-bold text-[17px]">{tr("Bujnost kroz zadnjih 12 mjeseci")}</h2>
              <p className="text-[13.5px] text-mute">{tr("NDVI, prosjek tabli i")}{" "}{odabrana ? sGeom.find((p) => p.id === odabrana)?.oznaka : "sve table"}{tr(". Oblačni dani su preskočeni.")}</p>
            </div>
            <Btn kind="ghost" className="!min-h-10" onClick={() => ucitaj(true)} disabled={ucitava}>{ucitava ? tr("Učitavam…") : tr("Osvježi")}</Btn>
          </div>
          {greska && <Notice tone="error">{greska}</Notice>}
          {ucitava && !podaci.size ? (
            <div className="h-[220px] grid place-items-center text-mute">{tr("Dohvaćam satelitske snimke za")}{" "}{sGeom.length}{" "}{tr("tabli…")}</div>
          ) : (
            <NdviGraf istaknuta={odabrana} serije={[
              ...sGeom.map((p) => ({ id: p.id, boja: bojaSorte(p.sorta), tocke: podaci.get(p.id) || [], debljina: 1.6 })),
              { id: "__avg", boja: "#1c1917", tocke: avg, debljina: 2.6, crtkano: true },
            ]} />
          )}
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] text-mute mt-1">
            <span className="flex items-center gap-1.5"><span className="w-5 border-t-2 border-dashed border-stone-800" />{tr("prosjek vinograda")}</span>
            {zadnjiDatum && <span>{tr("Zadnja jasna snimka:")}{" "}{fd(zadnjiDatum)}</span>}
          </div>
        </div>

        <div className="rounded-2xl border border-line bg-white overflow-hidden">
          <div className="px-4 pt-3 pb-2 font-bold text-[17px]">{tr("Table, od najslabije")}</div>
          <ul>
            {redovi.map(({ p, t, z, tr }) => (
              <li key={p.id}>
                <button onClick={() => setOdabrana(odabrana === p.id ? null : p.id)} aria-pressed={odabrana === p.id} className={`w-full text-left flex items-center gap-3 px-4 py-2.5 border-t border-line ${odabrana === p.id ? "bg-panel" : "hover:bg-stone-50"}`}>
                  <span className="w-11 h-11 rounded-xl grid place-items-center font-cond font-bold text-[15px] shrink-0" style={{ background: ndviBoja(z?.v), color: (z?.v ?? 0) >= 0.6 ? "#fff" : "#1c1917" }}>{z ? num(z.v, 2) : "–"}</span>
                  <span className="flex-1 min-w-0">
                    <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm" style={{ background: bojaSorte(p.sorta) }} /><b className="truncate">{p.oznaka}</b><span className="text-mute text-[13.5px] truncate">{p.sorta}</span></span>
                    <span className="block text-[13px] text-mute">{ndviOpis(z?.v)}{z ? ` · ${fd(z.d).replace(/ \d{4}\.$/, "")}` : ""}{tr != null && Math.abs(tr) >= 0.03 ? (tr > 0 ? ` · raste +${num(tr, 2)}` : ` · pada ${num(tr, 2)}`) : ""}</span>
                  </span>
                  <NdviSpark tocke={t} boja={bojaSorte(p.sorta)} />
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <aside className="space-y-3">
        {slabe.length > 0 && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
            <div className="font-bold text-amber-900 mb-1 flex items-center gap-2"><Icon n="upozorenje" size={18} />{tr("Zaostaju za ostalima")}</div>
            <p className="text-[13.5px] text-amber-950 mb-2">{tr("Ove table su na zadnjoj snimci osjetno manje zelene od ostatka vinograda. Vrijedi ih obići: suša, bolest, oštećenje, ili samo ranija rezidba.")}</p>
            <ul className="space-y-1">
              {slabe.map((s) => (
                <li key={s.parcela.id}><button className="underline text-[14.5px] text-amber-950" onClick={() => open({ kind: "parcela", id: s.parcela.id })}>{s.parcela.oznaka}</button> <span className="text-[14px] text-amber-900">{num(s.v, 2)} (ostali oko {num(s.prosjek, 2)})</span></li>
              ))}
            </ul>
          </div>
        )}
        <div className="rounded-2xl border border-line bg-white p-4 text-[14px]">
          <div className="font-bold text-[15px] mb-2">{tr("Kako čitati NDVI")}</div>
          <p className="text-mute mb-2">{tr("Broj od 0 do 1 koji pokazuje koliko živog, zelenog lišća satelit vidi na tabli.")}</p>
          <ul className="space-y-1.5">
            {([[0.1, "ispod 0,2", "golo tlo, zimsko mirovanje"], [0.3, "0,2 do 0,35", "slabo zeleno, početak listanja"], [0.42, "0,35 do 0,5", "umjereno"], [0.55, "0,5 do 0,65", "dobro razvijen list"], [0.75, "iznad 0,65", "bujno"]] as [number, string, string][]).map(([v, r, o]) => (
              <li key={r} className="flex items-center gap-2"><span className="w-4 h-4 rounded" style={{ background: ndviBoja(v) }} /><b className="w-24 tabular">{r}</b><span className="text-mute">{o}</span></li>
            ))}
          </ul>
          <p className="text-mute mt-3 text-[13px]">{tr("Zimi je NDVI nizak jer loza nema lista, a trava između redova podiže vrijednost. Najkorisnije je uspoređivati table međusobno od svibnja do rujna.")}</p>
          <p className="text-mute mt-2 text-[12px]">{tr("Podaci: Copernicus Sentinel-2, ESA. Snimka 10 × 10 m po pikselu.")}</p>
        </div>
        {sGeom.length < parcele.length && (
          <button onClick={naKartu} className="w-full text-left rounded-2xl border border-line bg-white p-4 hover:bg-stone-50 text-[14px]">
            <b>{parcele.length - sGeom.length}{" "}{tr("tabli nije na karti")}</b><br /><span className="text-mute">{tr("Za njih nema satelitskih podataka. Dodaj ih na kartu.")}</span>
          </button>
        )}
      </aside>
    </div>
  );
}

/** Mala kartica za ParcelaSheet. */
export function NdviParcela({ p }: { p: Parcela }) {
  const { podaci, ucitava, greska } = useNdvi([p]);
  const t = podaci.get(p.id) || [];
  const z = zadnja(t);
  if (!p.geom) return null;
  return (
    <div className="rounded-2xl border border-line p-3.5 mb-4">
      <div className="flex items-center gap-2 mb-1">
        <Icon n="satelit" size={18} className="text-emerald-800" />
        <b className="flex-1">{tr("Zdravlje sa satelita")}</b>
        {z && <span className="rounded-lg px-2 py-0.5 font-cond font-bold" style={{ background: ndviBoja(z.v), color: z.v >= 0.6 ? "#fff" : "#1c1917" }}>{tr("NDVI")}{" "}{num(z.v, 2)}</span>}
      </div>
      {greska ? <p className="text-[13.5px] text-red-700">{greska}</p> : ucitava && !t.length ? <p className="text-[13.5px] text-mute">{tr("Dohvaćam snimke…")}</p> : (
        <>
          <p className="text-[13.5px] text-mute mb-1">{z ? `${ndviOpis(z.v)}, snimka ${fd(z.d)}` : tr("Još nema jasne snimke.")}</p>
          {t.length > 1 && <NdviGraf serije={[{ id: p.id, boja: bojaSorte(p.sorta), tocke: t, debljina: 2.2 }]} istaknuta={p.id} visina={150} />}
        </>
      )}
    </div>
  );
}

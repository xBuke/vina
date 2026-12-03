"use client";
import { JEZICI, T, type Jezik } from "@/lib/jezici";

type Props = { jezik: Jezik; setJezik: (j: Jezik) => void; onDemo: () => void; onPrijava: () => void };

export default function Landing({ jezik, setJezik, onDemo, onPrijava }: Props) {
  const t = T[jezik];
  return (
    <main className="min-h-dvh bg-white">
      <header className="bg-wine text-white">
        <div className="max-w-[1100px] mx-auto px-5 md:px-8 py-4 flex items-center gap-3">
          <img src="/icon.svg" alt="" className="w-9 h-9 rounded-xl ring-2 ring-white/30" />
          <span className="font-bold text-xl tracking-tight">Podrum</span>
          <div className="ml-auto flex items-center gap-2">
            <label className="sr-only" htmlFor="jezik">Jezik</label>
            <select id="jezik" value={jezik} onChange={(e) => setJezik(e.target.value as Jezik)}
              className="bg-white/10 border border-white/30 rounded-lg min-h-10 px-2 text-[15px] text-white [&>option]:text-ink">
              {JEZICI.map((j) => <option key={j.kod} value={j.kod}>{j.naziv}</option>)}
            </select>
            <button onClick={onPrijava} className="hidden sm:inline-flex min-h-10 px-3 rounded-lg font-semibold hover:bg-white/10">{t.nav.prijava}</button>
          </div>
        </div>

        <div className="max-w-[1100px] mx-auto px-5 md:px-8 pt-6 pb-14 md:pb-20 grid md:grid-cols-[1.05fr_1fr] gap-10 items-center">
          <div>
            <h1 className="text-[38px] md:text-[54px] font-bold leading-[1.03] tracking-tight">{t.hero.naslov}</h1>
            <p className="text-white/85 text-lg md:text-xl mt-4 max-w-[34rem]">{t.hero.podnaslov}</p>
            <div className="flex flex-wrap gap-3 mt-7">
              <button onClick={onDemo} className="inline-flex items-center justify-center rounded-xl px-5 min-h-13 bg-white text-wine font-bold text-[17px] hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">{t.hero.demo}</button>
              <button onClick={onPrijava} className="inline-flex items-center justify-center rounded-xl px-5 min-h-13 border border-white/40 font-semibold text-[17px] hover:bg-white/10">{t.hero.prijava}</button>
            </div>
            <p className="text-white/70 text-[15px] mt-4">{t.hero.sitno}</p>
          </div>
          <PlanPodruma t={t.slika} />
        </div>
      </header>

      <section className="max-w-[1100px] mx-auto px-5 md:px-8 py-14 md:py-20">
        <h2 className="text-[30px] md:text-[36px] font-bold tracking-tight mb-8">{t.kako.naslov}</h2>
        <ol className="grid md:grid-cols-3 gap-5">
          {t.kako.koraci.map(([n, o], i) => (
            <li key={n} className="rounded-2xl border border-line p-6">
              <span className="font-cond text-[44px] leading-none text-wine">{i + 1}</span>
              <h3 className="text-xl font-bold mt-3 mb-2">{n}</h3>
              <p className="text-mute">{o}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="bg-panel">
        <div className="max-w-[1100px] mx-auto px-5 md:px-8 py-14 md:py-20">
          <h2 className="text-[30px] md:text-[36px] font-bold tracking-tight mb-8">{t.sto.naslov}</h2>
          <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-7">
            {t.sto.stavke.map(([n, o]) => (
              <li key={n} className="border-t-2 border-wine pt-4">
                <h3 className="text-lg font-bold mb-1">{n}</h3>
                <p className="text-mute">{o}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="max-w-[1100px] mx-auto px-5 md:px-8 py-14 md:py-20 grid md:grid-cols-2 gap-10">
        <div>
          <h2 className="text-[26px] md:text-[30px] font-bold tracking-tight mb-3">{t.zaKoga.naslov}</h2>
          <p className="text-lg text-mute">{t.zaKoga.tekst}</p>
        </div>
        <div>
          <h2 className="text-[26px] md:text-[30px] font-bold tracking-tight mb-3">{t.obrasci.naslov}</h2>
          <p className="text-lg text-mute">{t.obrasci.tekst}</p>
        </div>
      </section>

      <section className="bg-panel">
        <div className="max-w-[1100px] mx-auto px-5 md:px-8 py-14 md:py-20">
          <h2 className="text-[30px] md:text-[36px] font-bold tracking-tight mb-8">{t.cijena.naslov}</h2>
          <div className="grid sm:grid-cols-2 gap-5 max-w-[720px]">
            <div className="bg-white rounded-2xl border border-line p-6">
              <div className="font-cond text-[52px] leading-none">{t.cijena.mj}</div>
              <div className="text-mute mt-1">{t.cijena.mjPo}</div>
            </div>
            <div className="bg-white rounded-2xl border-2 border-wine p-6">
              <div className="font-cond text-[52px] leading-none text-wine">{t.cijena.god}</div>
              <div className="text-mute mt-1">{t.cijena.godPo}</div>
            </div>
          </div>
          <p className="text-mute mt-5 max-w-[720px]">{t.cijena.napomena}</p>
          <button onClick={onDemo} className="mt-6 inline-flex items-center justify-center rounded-xl px-5 min-h-12 bg-wine text-white font-semibold text-[16px] hover:bg-wine-dark">{t.cijena.demo}</button>
        </div>
      </section>

      <section className="max-w-[1100px] mx-auto px-5 md:px-8 py-14 md:py-20">
        <h2 className="text-[30px] md:text-[36px] font-bold tracking-tight mb-6">{t.pitanja.naslov}</h2>
        <div className="max-w-[760px] divide-y divide-line border-y border-line">
          {t.pitanja.lista.map(([q, a]) => (
            <details key={q} className="group py-4">
              <summary className="cursor-pointer list-none flex justify-between gap-4 font-semibold text-lg min-h-8">
                {q}<span aria-hidden className="text-wine transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="text-mute mt-2">{a}</p>
            </details>
          ))}
        </div>
      </section>

      <footer className="border-t border-line">
        <div className="max-w-[1100px] mx-auto px-5 md:px-8 py-8 text-sm text-mute">{t.podnozje}</div>
      </footer>
    </main>
  );
}

/* Mali crtež podruma: posude nacrtane prema litraži, s razinom i bojom vina, kao u aplikaciji. */
const TANKOVI: { o: string; l: number; f: number; c: string; m: "inox" | "beton" }[] = [
  { o: "T1", l: 5000, f: 0.96, c: "#e3c75a", m: "inox" },
  { o: "T2", l: 5000, f: 0.64, c: "#e3c75a", m: "inox" },
  { o: "T3", l: 3000, f: 0.97, c: "#d9b23a", m: "inox" },
  { o: "T5", l: 2000, f: 0.92, c: "#e98aa0", m: "inox" },
  { o: "T7", l: 1000, f: 0, c: "#ccc", m: "inox" },
  { o: "B1", l: 2500, f: 0.96, c: "#7a1f3d", m: "beton" },
];

function PlanPodruma({ t }: { t: { tankovi: string; bacve: string; slobodno: string } }) {
  return (
    <div className="bg-white text-ink rounded-3xl shadow-2xl p-5 md:p-6" aria-hidden>
      <div className="grid grid-cols-3 gap-3 mb-5">
        {[["15.150 L", t.tankovi], ["3.600 L", t.bacve], ["3.350 L", t.slobodno]].map(([b, s]) => (
          <div key={s}><b className="block font-cond text-[22px] sm:text-[28px] leading-none whitespace-nowrap">{b}</b><span className="text-[13px] text-mute">{s}</span></div>
        ))}
      </div>
      <div className="flex items-end gap-3 border-b-[6px] border-line pb-0 overflow-hidden">
        {TANKOVI.map((v) => {
          const k = Math.sqrt(v.l / 5000);
          const w = Math.round(30 + 26 * k), h = Math.round(56 + 70 * k);
          const mc = v.m === "beton" ? "#bdb5a8" : "#c6ccd2";
          const shape = v.m === "beton"
            ? `M2 2 H${w - 2} V${h - 2} H2 Z`
            : `M2 8 Q2 2 ${w / 2} 2 Q${w - 2} 2 ${w - 2} 8 L${w - 2} ${h - 14} L${w / 2} ${h - 6} L2 ${h - 14} Z`;
          const id = "lp" + v.o;
          return (
            <div key={v.o} className="flex flex-col items-center">
              <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
                <defs><clipPath id={id}><path d={shape} /></clipPath></defs>
                <path d={shape} fill="#f3f1ee" stroke={mc} strokeWidth="2" />
                <rect clipPath={`url(#${id})`} x="0" y={h - h * v.f} width={w} height={h * v.f} fill={v.c} opacity=".9" />
                <path d={shape} fill="none" stroke={mc} strokeWidth="2" />
              </svg>
              <span className="font-cond font-bold text-[16px] mt-1">{v.o}</span>
            </div>
          );
        })}
      </div>
      <div className="mt-4 grid grid-cols-9 gap-1.5">
        {Array.from({ length: 18 }).map((_, i) => (
          <svg key={i} viewBox="0 0 36 30" className="w-full">
            <rect x="2" y="4" width="32" height="22" rx="9" fill={i < 10 ? "#7a1f3d" : i < 16 ? "#4b1a3a" : "transparent"} stroke="#9b6a3c" strokeWidth="2" />
            <line x1="11" x2="11" y1="5" y2="25" stroke="#9b6a3c" strokeWidth="1.5" />
            <line x1="25" x2="25" y1="5" y2="25" stroke="#9b6a3c" strokeWidth="1.5" />
          </svg>
        ))}
      </div>
    </div>
  );
}

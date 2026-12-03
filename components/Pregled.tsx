"use client";
import { tr } from "@/lib/i18n";
import { arhivaStanje, bocaOdlezavanje, bocaZaliha, mojeIme, useStore } from "@/lib/store";
import { eur, fd, kadaTekst, mn, num, OP_BOJA, OP_TIP } from "@/lib/format";
import { svaUpozorenja } from "@/lib/upozorenja";
import { sredinaSvih } from "@/lib/geo";
import { DANI, opisVremena, usePrognoza } from "@/lib/vrijeme";
import Icon from "./Icon";
import { ZadatakRed } from "./Zadaci";

const MJESECI = ["siječnja", "veljače", "ožujka", "travnja", "svibnja", "lipnja", "srpnja", "kolovoza", "rujna", "listopada", "studenoga", "prosinca"];
const DANI_PUNI = ["nedjelja", "ponedjeljak", "utorak", "srijeda", "četvrtak", "petak", "subota"];

export function Kartica({ naslov, desno, children, className = "" }: { naslov?: React.ReactNode; desno?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-line bg-white shadow-[0_1px_2px_rgba(27,23,20,0.04)] ${className}`}>
      {naslov && (
        <div className="flex items-center gap-2 px-4 md:px-5 pt-4 pb-2">
          <h2 className="font-bold text-[17px] flex-1">{naslov}</h2>
          {desno}
        </div>
      )}
      <div className="px-4 md:px-5 pb-4">{children}</div>
    </section>
  );
}

function Kpi({ ikona, vrijednost, opis, pod, onClick, ton = "wine" }: { ikona: string; vrijednost: string; opis: string; pod?: string; onClick?: () => void; ton?: "wine" | "amber" | "emerald" | "sky" }) {
  const boje = { wine: "bg-wine/10 text-wine", amber: "bg-amber-100 text-amber-800", emerald: "bg-emerald-100 text-emerald-800", sky: "bg-sky-100 text-sky-800" }[ton];
  return (
    <button onClick={onClick} className="text-left rounded-2xl border border-line bg-white p-4 hover:border-stone-300 hover:shadow-sm transition focus-visible:outline-2 focus-visible:outline-wine shadow-[0_1px_2px_rgba(27,23,20,0.04)]">
      <span className={`w-9 h-9 rounded-xl grid place-items-center mb-3 ${boje}`}><Icon n={ikona} size={19} /></span>
      <div className="font-cond font-bold text-[28px] leading-none tabular whitespace-nowrap">{vrijednost}</div>
      <div className="text-[14px] font-semibold mt-1.5">{opis}</div>
      {pod && <div className="text-[13px] text-mute mt-0.5">{pod}</div>}
    </button>
  );
}

export default function Pregled({ go }: { go: (v: string) => void }) {
  const { data, open, userId } = useStore();
  const d = new Date();
  const ime0 = mojeIme(data, userId).split(" ")[0];
  const ime = /\d|@|\./.test(ime0) ? "" : ime0.charAt(0).toUpperCase() + ime0.slice(1);
  const sat = d.getHours();
  const pozdrav = sat < 11 ? tr("Dobro jutro") : sat < 18 ? tr("Dobar dan") : tr("Dobra večer");

  const posude = data.posude.filter((p) => p.aktivna);
  const tanks = posude.filter((p) => p.vrsta === "tank");
  const uPodrumu = posude.reduce((s, p) => s + (p.litara || 0), 0);
  const tankKap = tanks.reduce((s, p) => s + (p.litraza || 0), 0);
  const tankL = tanks.reduce((s, p) => s + (p.litara || 0), 0);
  let boce = 0; bocaZaliha(data).forEach((n) => (boce += Math.max(0, n)));
  let arh = 0; arhivaStanje(data).forEach((n) => (arh += Math.max(0, n)));
  const god = d.getFullYear();
  const berbaGod = data.berba.filter((b) => !b.obrisano && b.datum?.startsWith(String(god)));
  const kgGod = berbaGod.reduce((s, b) => s + Number(b.kg), 0);
  const kgKup = berbaGod.filter((b) => b.porijeklo === "kupljeno").reduce((s, b) => s + Number(b.kg), 0);
  const ponOps = new Set(data.operacije.filter((o) => o.ponistena_s).map((o) => o.id));
  const prodaje = data.prodaje.filter((p) => !ponOps.has(p.operacija_id));
  const mj = `${god}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  const prodMj = prodaje.filter((p) => p.datum.startsWith(mj)).reduce((s, p) => s + p.kolicina * p.cijena, 0);
  const prodGod = prodaje.filter((p) => p.datum.startsWith(String(god))).reduce((s, p) => s + p.kolicina * p.cijena, 0);
  const otvoreni = data.zadaci.filter((z) => z.status === "otvoren" || z.status === "u_tijeku")
    .sort((a, b) => (a.rok || "9999").localeCompare(b.rok || "9999") || a.prioritet - b.prioritet);
  const danas = d.toISOString().slice(0, 10);
  const kasni = otvoreni.filter((z) => z.rok && z.rok < danas).length;
  const upoz = svaUpozorenja(data);

  // vino po tipu
  const poTipu = { bijelo: 0, ruzicasto: 0, crno: 0, ostalo: 0 } as Record<string, number>;
  posude.forEach((p) => { if (!(p.litara || 0) || !p.vino_id) return; const v = data.vina.find((x) => x.id === p.vino_id); poTipu[v?.tip || "ostalo"] += p.litara || 0; });
  const tipovi: [string, string, string][] = [["bijelo", "Bijelo", "#e9d48a"], ["ruzicasto", "Ružičasto", "#e79aa6"], ["crno", "Crno", "#7d1631"], ["ostalo", "Tip nije upisan", "#c9c2b9"]];

  const geoms = data.parcele.filter((p) => p.aktivna && p.geom).map((p) => p.geom);
  const c = sredinaSvih(geoms);
  const { p: prog, err: progErr } = usePrognoza(c?.[1], c?.[0]);
  const zadnje = [...data.operacije].sort((a, b) => b.kada.localeCompare(a.kada)).slice(0, 5);

  const klik = (u: (typeof upoz)[number]) => (u.view ? go(u.view) : u.akcija && open(u.akcija as any));

  return (
    <div>
      <div className="flex flex-wrap items-end gap-3 mb-5">
        <div className="flex-1 min-w-[220px]">
          <p className="text-mute text-[15px] first-letter:uppercase">{DANI_PUNI[d.getDay()]}, {d.getDate()}. {MJESECI[d.getMonth()]}</p>
          <h1 className="text-[28px] md:text-[32px] font-bold leading-tight">{pozdrav}{ime ? `, ${ime}` : ""}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => open({ kind: "zadatak" })} className="inline-flex items-center gap-2 rounded-xl border border-line bg-white px-3.5 h-11 font-semibold hover:bg-stone-50"><Icon n="zadaci" size={18} />{tr("Novi zadatak")}</button>
          <button onClick={() => open({ kind: "zastita" })} className="inline-flex items-center gap-2 rounded-xl border border-line bg-white px-3.5 h-11 font-semibold hover:bg-stone-50"><Icon n="sprej" size={18} />{tr("Prskanje")}</button>
          <button onClick={() => open({ kind: "berba" })} className="inline-flex items-center gap-2 rounded-xl border border-line bg-white px-3.5 h-11 font-semibold hover:bg-stone-50"><Icon n="berba" size={18} />{tr("Dovoz grožđa")}</button>
        </div>
      </div>

      <div data-vodic="kpi" className="grid grid-cols-2 md:grid-cols-3 2xl:grid-cols-6 gap-3 mb-5">
        <Kpi ikona="podrum" vrijednost={`${num(uPodrumu, 0)} L`} opis={tr("vina u podrumu")} pod={tankKap ? `${Math.round((tankL / tankKap) * 100)} % tankova puno` : undefined} onClick={() => go("podrum")} />
        <Kpi ikona="boca" vrijednost={num(boce, 0)} opis={tr("boca na zalihi")} pod={[bocaOdlezavanje(data) ? `+ ${num(bocaOdlezavanje(data), 0)} odležava` : "", arh ? `+ ${num(arh, 0)} u arhivi` : ""].filter(Boolean).join(" · ") || undefined} onClick={() => go("prodaja")} ton="sky" />
        <Kpi ikona="berba" vrijednost={`${num(kgGod, 0)} kg`} opis={`berba ${god}.`} pod={kgGod ? `${Math.round((kgKup / kgGod) * 100)} % kupljeno` : "još nema dovoza"} onClick={() => go("berba")} ton="emerald" />
        <Kpi ikona="novac" vrijednost={eur(prodMj).replace(",00", "")} opis={tr("prodaja ovaj mjesec")} pod={`ove godine ${eur(prodGod).replace(",00", "")}`} onClick={() => go("prodaja")} ton="emerald" />
        <Kpi ikona="zadaci" vrijednost={String(otvoreni.length)} opis={tr("otvorenih zadataka")} pod={kasni ? `${kasni} kasni` : "ništa ne kasni"} onClick={() => go("zadaci")} ton={kasni ? "amber" : "wine"} />
        <Kpi ikona="upozorenje" vrijednost={String(upoz.length)} opis={tr("stvari za provjeru")} pod={upoz.length ? "dolje na popisu" : "sve je u redu"} onClick={() => document.getElementById("paznja")?.scrollIntoView({ behavior: "smooth" })} ton={upoz.some((u) => u.tezina >= 2) ? "amber" : "sky"} />
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-4">
          <Kartica naslov={<span id="paznja">{tr("Treba pažnju")}</span>}>
            {upoz.length ? (
              <ul className="divide-y divide-line">
                {upoz.slice(0, 8).map((u) => (
                  <li key={u.k}>
                    <button onClick={() => klik(u)} className="w-full flex items-center gap-3 py-2.5 text-left hover:bg-stone-50 rounded-lg -mx-1 px-1">
                      <span className={`w-8 h-8 rounded-lg grid place-items-center shrink-0 ${u.tezina === 3 ? "bg-red-100 text-red-700" : u.tezina === 2 ? "bg-amber-100 text-amber-800" : "bg-stone-100 text-stone-700"}`}><Icon n={u.ikona} size={17} /></span>
                      <span className="flex-1 text-[15px] leading-snug">{u.tekst}</span>
                      <Icon n="strelica" size={18} className="text-mute" />
                    </button>
                  </li>
                ))}
                {upoz.length > 8 && <li className="pt-2 text-sm text-mute">{tr("i još")}{" "}{upoz.length - 8}…</li>}
              </ul>
            ) : <p className="text-mute flex items-center gap-2"><Icon n="kvacica" className="text-emerald-600" />{" "}{tr("Nema ničega za provjeru.")}</p>}
          </Kartica>

          <Kartica naslov={tr("Zadaci")} desno={<button onClick={() => open({ kind: "zadatak" })} className="inline-flex items-center gap-1 text-wine font-semibold text-[15px] min-h-9"><Icon n="plus" size={17} />{tr("Novi")}</button>}>
            {otvoreni.length ? (
              <ul className="divide-y divide-line">{otvoreni.slice(0, 6).map((z) => <ZadatakRed key={z.id} z={z} />)}</ul>
            ) : <p className="text-mute">{tr("Nema otvorenih zadataka. Enolog može ovdje zadati posao podrumaru, s rokom.")}</p>}
            {otvoreni.length > 6 && <button onClick={() => go("zadaci")} className="mt-2 text-wine font-semibold underline underline-offset-2 min-h-9">Svi zadaci ({otvoreni.length}) ›</button>}
          </Kartica>

          <Kartica naslov={tr("Vino u podrumu po tipu")} desno={<button onClick={() => go("vina")} className="text-wine font-semibold text-[15px] min-h-9">{tr("Vina ›")}</button>}>
            {uPodrumu > 0 ? (
              <>
                <div className="flex h-4 rounded-full overflow-hidden bg-stone-100 gap-px mb-3" aria-hidden>
                  {tipovi.filter(([k]) => poTipu[k] > 0).map(([k, , b]) => <div key={k} style={{ width: `${(poTipu[k] / uPodrumu) * 100}%`, background: b }} />)}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {tipovi.filter(([k]) => poTipu[k] > 0).map(([k, l, b]) => (
                    <div key={k} className="rounded-xl bg-panel px-3 py-2">
                      <div className="flex items-center gap-1.5 text-[13px] text-mute"><span className="w-2.5 h-2.5 rounded-full" style={{ background: b }} />{l}</div>
                      <div className="font-cond font-bold text-[22px] tabular">{num(poTipu[k], 0)} L</div>
                      <div className="text-[12px] text-mute">{Math.round((poTipu[k] / uPodrumu) * 100)} %</div>
                    </div>
                  ))}
                </div>
                {poTipu.ostalo > 0 && <p className="text-[13px] text-mute mt-2">Tip vina (bijelo, ružičasto, crno) upisuje se u kartici vina. Treba i za AGRONET izjave.</p>}
              </>
            ) : <p className="text-mute">{tr("Podrum je prazan.")}</p>}
          </Kartica>
        </div>

        <div className="space-y-4">
          <Kartica naslov={tr("Vrijeme u vinogradu")}>
            {!c ? (
              <div>
                <p className="text-mute mb-3">{tr("Ucrtaj vinograd na kartu i ovdje će se prikazivati prognoza za njega.")}</p>
                <button onClick={() => go("vinograd")} className="inline-flex items-center gap-2 rounded-xl bg-wine/10 text-wine px-3.5 h-10 font-semibold"><Icon n="karta" size={18} />{tr("Na kartu")}</button>
              </div>
            ) : prog ? (
              <>
                {prog.sada && (
                  <div className="flex items-center gap-3 mb-3">
                    <Icon n={opisVremena(prog.sada.kod)[0]} size={36} className="text-amber-500" stroke={1.6} />
                    <div><div className="font-cond font-bold text-[34px] leading-none tabular">{num(prog.sada.t, 0)}°</div><div className="text-[13px] text-mute">{opisVremena(prog.sada.kod)[1]} · vlaga {prog.sada.vlaga} %</div></div>
                  </div>
                )}
                <ul className="grid grid-cols-5 gap-1 text-center">
                  {prog.dani.slice(0, 5).map((x) => (
                    <li key={x.datum} className="rounded-xl bg-panel py-2">
                      <div className="text-[12px] text-mute font-semibold">{DANI[new Date(x.datum + "T12:00").getDay()]}</div>
                      <Icon n={opisVremena(x.kod)[0]} size={20} className={`mx-auto my-1 ${x.kisa > 1 ? "text-sky-600" : "text-amber-500"}`} />
                      <div className="text-[13px] font-semibold tabular">{Math.round(x.max)}°</div>
                      <div className="text-[12px] text-mute tabular">{Math.round(x.min)}°</div>
                      {x.kisa >= 0.5 && <div className="text-[11px] text-sky-700 tabular">{num(x.kisa, 0)} mm</div>}
                    </li>
                  ))}
                </ul>
                {prog.dani[0].kisa < 1 && prog.dani[1]?.kisa >= 2 && <p className="text-[13px] text-sky-900 bg-sky-50 rounded-lg px-3 py-2 mt-3">Sutra kiša ({num(prog.dani[1].kisa, 0)} mm). Ako planiraš prskanje, danas je bolji dan.</p>}
                <p className="text-[11px] text-mute mt-2">{tr("Prognoza: Open-Meteo")}</p>
              </>
            ) : <p className="text-mute">{progErr ? tr("Prognoza trenutno nije dostupna.") : tr("Učitavam prognozu…")}</p>}
          </Kartica>

          <Kartica naslov={tr("Zadnje upisano")} desno={<button onClick={() => go("dnevnik")} className="text-wine font-semibold text-[15px] min-h-9">{tr("Dnevnik ›")}</button>}>
            {zadnje.length ? (
              <ul className="divide-y divide-line">
                {zadnje.map((o) => (
                  <li key={o.id} className={`py-2 ${o.ponistena_s ? "opacity-50" : ""}`}>
                    <span className={`inline-block rounded-md px-1.5 py-0.5 text-[11.5px] font-semibold mb-0.5 ${OP_BOJA[o.vrsta] || "bg-stone-100 text-stone-800"}`}>{tr(OP_TIP[o.vrsta] || o.vrsta)}</span>
                    <div className={`text-[14.5px] leading-snug ${o.ponistena_s ? "line-through" : ""}`}>{o.opis}</div>
                    <div className="text-[12.5px] text-mute">{o.ime || "?"} · {kadaTekst(o.kada)}</div>
                  </li>
                ))}
              </ul>
            ) : <p className="text-mute">{tr("Još ništa.")}</p>}
          </Kartica>

          {berbaGod.length > 0 && (
            <Kartica naslov={`Berba ${god}.`} desno={<button onClick={() => go("berba")} className="text-wine font-semibold text-[15px] min-h-9">{tr("Berba ›")}</button>}>
              <BerbaGraf rows={berbaGod.map((b) => ({ d: b.datum!, kg: Number(b.kg) }))} />
              <p className="text-[13px] text-mute mt-2">{mn(berbaGod.length, ["dovoz", "dovoza", "dovoza"])} · zadnji {fd(berbaGod.map((b) => b.datum!).sort().at(-1))}</p>
            </Kartica>
          )}
        </div>
      </div>
    </div>
  );
}

function BerbaGraf({ rows }: { rows: { d: string; kg: number }[] }) {
  const m = new Map<string, number>();
  rows.forEach((r) => m.set(r.d, (m.get(r.d) || 0) + r.kg));
  const dani = [...m.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  const max = Math.max(...dani.map((x) => x[1]), 1);
  return (
    <div className="flex items-end gap-[3px] h-24" role="img" aria-label={`Berba po danima, najviše ${num(max, 0)} kg u danu`}>
      {dani.map(([d, kg]) => <div key={d} title={`${fd(d)}: ${num(kg, 0)} kg`} className="flex-1 bg-wine/80 rounded-t-sm min-w-[3px]" style={{ height: `${Math.max(4, (kg / max) * 100)}%` }} />)}
    </div>
  );
}

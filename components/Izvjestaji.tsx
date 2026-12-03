"use client";
import { tr } from "@/lib/i18n";
import { useState } from "react";
import { useStore } from "@/lib/store";
import { fd, num, OP_TIP, vinoIme } from "@/lib/format";
import { arhivaNaDan, boceNaDan, KATEGORIJE, kategorijaVina, stanjeNaDan, type Kategorija } from "@/lib/izvjestaji";
import { analizaVrijednosti } from "@/lib/analize";
import { Btn, Input, Notice, Select } from "./ui";
import Icon from "./Icon";
import { Kartica } from "./Pregled";
import { trzisteVinarije } from "@/lib/vinarija-trziste";

type Cell = { value: any; fontWeight?: "bold"; type?: any; format?: string } | null;
async function xlsx(name: string, header: string[], rows: any[][]) {
  const mod = await import("write-excel-file/browser");
  const data: Cell[][] = [header.map((h) => ({ value: h, fontWeight: "bold" as const })), ...rows.map((r) => r.map((v) => (v == null || v === "" ? null : { value: v })))];
  await (mod.default as any)(data).toFile(name);
}

function vinskaGodina() {
  const d = new Date();
  return d.getMonth() >= 7 ? d.getFullYear() : d.getFullYear() - 1; // berba vinske godine
}

export default function Izvjestaji() {
  const { data, open } = useStore();
  const vg = vinskaGodina();
  const [dZal, setDZal] = useState(`${new Date().getMonth() >= 7 ? new Date().getFullYear() : new Date().getFullYear() - 1}-07-31`);
  const [gBerba, setGBerba] = useState(String(vg));
  const vino = (id: string | null) => data.vina.find((v) => v.id === id);

  // Izjava o zalihama
  const st = stanjeNaDan(data, dZal);
  const bc = boceNaDan(data, dZal);
  const ar = arhivaNaDan(data, dZal);
  const zal: Record<Kategorija, { rinfuza: number; boce: number }> = { bijelo: { rinfuza: 0, boce: 0 }, crno_ruzicasto: { rinfuza: 0, boce: 0 }, nepoznato: { rinfuza: 0, boce: 0 } };
  const poVinu = new Map<string, { rinfuza: number; boce: number }>();
  st.forEach((s) => { if (!s.vino || s.litara <= 0) return; const k = kategorijaVina(vino(s.vino)?.tip); zal[k].rinfuza += s.litara; const r = poVinu.get(s.vino) || { rinfuza: 0, boce: 0 }; r.rinfuza += s.litara; poVinu.set(s.vino, r); });
  [bc, ar].forEach((m) => m.forEach((l, id) => { if (l <= 0) return; const k = kategorijaVina(vino(id)?.tip); zal[k].boce += l; const r = poVinu.get(id) || { rinfuza: 0, boce: 0 }; r.boce += l; poVinu.set(id, r); }));
  const prviDan = data.operacije.map((o) => o.datum).sort()[0];
  const nepoznatih = [...poVinu.keys()].filter((id) => kategorijaVina(vino(id)?.tip) === "nepoznato");

  // Izjava o berbi
  const berba = data.berba.filter((b) => !b.obrisano && (b.datum || b.created_at).startsWith(gBerba));
  const poSorti = new Map<string, { vl: number; kup: number; parcele: Set<string> }>();
  berba.forEach((b) => { const r = poSorti.get(b.sorta || "?") || { vl: 0, kup: 0, parcele: new Set() }; if (b.porijeklo === "kupljeno") r.kup += Number(b.kg); else { r.vl += Number(b.kg); if (b.parcela_id) r.parcele.add(b.parcela_id); } poSorti.set(b.sorta || "?", r); });

  // Izjava o proizvodnji (vina godišta)
  const vinaG = data.vina.filter((v) => String(v.godiste) === gBerba);
  const sad = stanjeNaDan(data, "9999-12-31");
  const ponOps = new Set(data.operacije.filter((o) => o.ponistena_s).map((o) => o.id));
  const proizv = vinaG.map((v) => {
    let l = 0; sad.forEach((s) => { if (s.vino === v.id) l += s.litara; });
    const boce = data.boce.filter((b) => b.vino_id === v.id && b.kolicina > 0 && !ponOps.has(b.operacija_id) && data.operacije.find((o) => o.id === b.operacija_id)?.vrsta !== "iz_odlezavanja").reduce((s, b) => s + b.kolicina * Number(b.format || 0.75), 0);
    const rinfuza = data.prodaje.filter((p) => p.vino_id === v.id && p.jedinica === "L" && !ponOps.has(p.operacija_id)).reduce((s, p) => s + Number(p.kolicina), 0);
    return { v, l, boce, rinfuza, uk: l + boce + rinfuza };
  }).filter((x) => x.uk > 0);
  const proizvKat: Record<Kategorija, number> = { bijelo: 0, crno_ruzicasto: 0, nepoznato: 0 };
  proizv.forEach((x) => (proizvKat[kategorijaVina(x.v.tip)] += x.uk));
  const hl = (l: number) => num(l / 100, 2);
  const { profil: trz } = trzisteVinarije(data.vinarija);
  const izjaveHR = trz.obrasci.izjaveHR;

  const izvoz = {
    podrum: () => xlsx(`podrum-stanje-${new Date().toISOString().slice(0, 10)}.xlsx`, ["Prostorija", "Posuda", "Vrsta", "Materijal", "Litraža (L)", "Vino", "Tip", "Litara"],
      data.posude.filter((p) => p.aktivna).map((p) => [data.prostorije.find((r) => r.id === p.prostorija_id)?.naziv || "", p.oznaka, p.vrsta === "tank" ? "tank" : "bačva", p.materijal, p.litraza, p.vino_id ? vinoIme(vino(p.vino_id)) : "", vino(p.vino_id)?.tip || "", p.litara])),
    evidencija: () => xlsx(`podrumska-evidencija.xlsx`, ["Datum", "Vrsta", "Opis", "Vino", "Upisao", "Upisano", "Poništeno"],
      [...data.operacije].sort((a, b) => a.datum.localeCompare(b.datum) || a.kada.localeCompare(b.kada)).map((o) => [o.datum, OP_TIP[o.vrsta] || o.vrsta, o.opis, o.vino_id ? vinoIme(vino(o.vino_id)) : "", o.ime, new Date(o.kada).toLocaleString("hr-HR"), o.ponistena_s ? "da" : ""])),
    berba: () => xlsx(`berba.xlsx`, ["Datum", "Porijeklo", "Tabla", "ARKOD", "Dobavljač", "Sorta", "kg", "Babo", "Cijena €/kg", "Iznos €", "Upisao"],
      data.berba.filter((b) => !b.obrisano).map((b) => { const p = data.parcele.find((x) => x.id === b.parcela_id); return [b.datum, b.porijeklo, p?.oznaka || "", p?.arkod_id || "", b.dobavljac || "", b.sorta, Number(b.kg), b.babo != null ? Number(b.babo) : null, b.cijena_kg != null ? Number(b.cijena_kg) : null, b.cijena_kg != null ? Number(b.kg) * Number(b.cijena_kg) : null, b.ime]; })),
    prodaja: () => xlsx(`prodaja.xlsx`, ["Datum", "Kupac", "Vino", "Količina", "Jedinica", "Cijena", "Iznos €", "Poništeno"],
      data.prodaje.map((p) => [p.datum, p.kupac, p.vino_id ? vinoIme(vino(p.vino_id)) : "", Number(p.kolicina), p.jedinica, Number(p.cijena), Number(p.kolicina) * Number(p.cijena), ponOps.has(p.operacija_id) ? "da" : ""])),
    analize: () => xlsx(`analize.xlsx`, ["Datum", "Vino", "Posuda", "Tabla", "Izvor", "Laboratorij", "Vrijednosti"],
      data.analize.filter((a) => !(a.operacija_id && ponOps.has(a.operacija_id))).map((a) => [a.datum, a.vino_id ? vinoIme(vino(a.vino_id)) : "", data.posude.find((p) => p.id === a.posuda_id)?.oznaka || "", data.parcele.find((p) => p.id === a.parcela_id)?.oznaka || "", a.izvor, a.laboratorij || "", analizaVrijednosti(a).join("; ")])),
    zastita: () => xlsx(`zastita-bilja.xlsx`, ["Datum", "Vrsta", "Table", "ARKOD", "Površina ha", "Sredstvo", "Aktivna tvar", "Doza", "Jedinica", "Utrošeno", "Razlog", "Karenca dana", "Upisao"],
      data.zastita.filter((z) => !z.obrisano).map((z) => [z.datum, z.vrsta, z.parcele.map((i) => data.parcele.find((p) => p.id === i)?.oznaka).join(", "), z.parcele.map((i) => data.parcele.find((p) => p.id === i)?.arkod_id).filter(Boolean).join(", "), z.povrsina_ha != null ? Number(z.povrsina_ha) : null, z.sredstvo, z.aktivna_tvar, z.doza != null ? Number(z.doza) : null, z.jedinica, z.kolicina != null ? Number(z.kolicina) : null, z.razlog, z.karenca_dana, z.ime])),
    skladiste: () => {
      const st = new Map<string, { odl: number; prod: number }>();
      data.boce.forEach((b) => { if (!b.serija_id) return; const x = st.get(b.serija_id) || { odl: 0, prod: 0 }; if (b.faza === "odlezavanje") x.odl += b.kolicina; else x.prod += b.kolicina; st.set(b.serija_id, x); });
      const mst = new Map<string, number>();
      data.materijalKretanja.forEach((k) => { if (!k.obrisano) mst.set(k.materijal_id, (mst.get(k.materijal_id) || 0) + Number(k.kolicina)); });
      return xlsx(`skladiste-${new Date().toISOString().slice(0, 10)}.xlsx`, ["Vrsta", "Naziv", "Format (L)", "Odležava (boca)", "U prodaji (boca)", "Datum punjenja", "Planirani izlazak", "Mjesto", "Ambalaža na zalihi (kom)"], [
        ...data.serije.filter((s) => { const x = st.get(s.id); return x && (x.odl > 0 || x.prod > 0); }).map((s) => ["Boce", vinoIme(vino(s.vino_id)), Number(s.format), st.get(s.id)!.odl, st.get(s.id)!.prod, s.datum_punjenja, s.izlazak, s.mjesto, null]),
        ...data.materijal.filter((m) => m.aktivan).map((m) => ["Ambalaža", m.naziv, m.format != null ? Number(m.format) : null, null, null, null, null, null, mst.get(m.id) || 0]),
      ]);
    },
  };

  const ispisZalihe = () => {
    const w = window.open("", "_blank"); if (!w) return;
    w.document.write(`<!doctype html><html lang="hr"><head><meta charset="utf-8"><title>Zalihe ${dZal}</title><style>body{font:13px Arial,sans-serif;margin:28px}table{border-collapse:collapse;width:100%;margin:10px 0}th,td{border:1px solid #999;padding:5px 7px;text-align:left}th{background:#eee}td.r{text-align:right}@media print{button{display:none}}</style></head><body><button onclick="print()" style="float:right">Ispiši</button>
<h2>Pomoć za Izjavu o zalihama na dan ${fd(dZal)}</h2><p>${data.vinarija.naziv}. Količine u hektolitrima (hL).</p>
<table><tr><th>Kategorija</th><th>U posudama (rinfuza)</th><th>U bocama</th><th>Ukupno</th></tr>${(Object.keys(zal) as Kategorija[]).filter((k) => zal[k].rinfuza + zal[k].boce > 0).map((k) => `<tr><td>${KATEGORIJE[k]}</td><td class="r">${hl(zal[k].rinfuza)}</td><td class="r">${hl(zal[k].boce)}</td><td class="r"><b>${hl(zal[k].rinfuza + zal[k].boce)}</b></td></tr>`).join("")}</table>
<h3>Po vinu</h3><table><tr><th>Vino</th><th>Tip</th><th>Rinfuza (L)</th><th>Boce (L)</th></tr>${[...poVinu.entries()].map(([id, r]) => `<tr><td>${vinoIme(vino(id)) || id.replace("arhiva:", "")}</td><td>${vino(id)?.tip || ""}</td><td class="r">${num(r.rinfuza, 0)}</td><td class="r">${num(r.boce, 0)}</td></tr>`).join("")}</table>
<p style="color:#666">Izračunato iz knjige operacija u aplikaciji Podrum. Prije predaje u AGRONET provjeri kategorije (ZOI, sortno, bez oznake).</p></body></html>`);
    w.document.close();
  };

  return (
    <div className="space-y-4">
      {!izjaveHR && <Notice>{tr("Nacionalne evidencije za državu")}{" "}{trz.naziv} su u pripremi. Hrvatske izjave (AGRONET) se za ovu državu ne prikazuju. Izvoz u Excel ispod radi za sve podatke.</Notice>}
      {izjaveHR && <>
      <Notice>Ovo su izračuni iz tvojih upisa, složeni kako ih traže obrasci u AGRONET-u. Brojeve prepišeš u AGRONET. Vina bez upisanog tipa (bijelo, crno, ružičasto) treba dopuniti u kartici vina.</Notice>

      <Kartica naslov={tr("Izjava o zalihama")} desno={<Btn kind="ghost" className="!min-h-10 !px-3 !text-[14px]" onClick={ispisZalihe}><Icon n="ispis" size={16} />{tr("Ispis")}</Btn>}>
        <p className="text-[14px] text-mute mb-3">{tr("Stanje na 31. srpnja, predaje se do 10. rujna. Možeš izračunati i za bilo koji drugi dan.")}</p>
        <div className="flex items-center gap-2 mb-3"><label htmlFor="dz" className="font-semibold">{tr("Stanje na dan")}</label><Input id="dz" type="date" value={dZal} onChange={(e) => setDZal(e.target.value)} className="!w-auto !min-h-11" /></div>
        {prviDan && dZal < prviDan ? (
          <Notice tone="warn">{tr("Evidencija u aplikaciji počinje")}{" "}{fd(prviDan)}, pa za {fd(dZal)} još nema podataka. <button className="underline font-semibold" onClick={() => setDZal(new Date().toISOString().slice(0, 10))}>{tr("Izračunaj za danas")}</button></Notice>
        ) : (
        <table className="w-full text-[15px]">
          <thead><tr className="text-left text-mute text-[13px] border-b border-line"><th className="py-1.5 font-semibold">{tr("Kategorija")}</th><th className="font-semibold text-right">{tr("Rinfuza")}</th><th className="font-semibold text-right">{tr("Boce")}</th><th className="font-semibold text-right">{tr("Ukupno hL")}</th></tr></thead>
          <tbody>
            {(Object.keys(zal) as Kategorija[]).filter((k) => zal[k].rinfuza + zal[k].boce > 0).map((k) => (
              <tr key={k} className="border-b border-line"><td className="py-2">{KATEGORIJE[k]}</td><td className="text-right tabular">{hl(zal[k].rinfuza)}</td><td className="text-right tabular">{hl(zal[k].boce)}</td><td className="text-right tabular font-bold">{hl(zal[k].rinfuza + zal[k].boce)}</td></tr>
            ))}
          </tbody>
        </table>
        )}
        {nepoznatih.length > 0 && <p className="text-[13.5px] text-amber-800 mt-2">{tr("Bez tipa:")}{" "}{nepoznatih.map((id) => vinoIme(vino(id)) || id.replace("arhiva:", "")).join(", ")}.</p>}
      </Kartica>

      <div className="flex items-center gap-2"><span className="font-semibold">Berba (vinska godina)</span><Select value={gBerba} onChange={(e) => setGBerba(e.target.value)} className="!w-auto !min-h-11">{[vg, vg - 1, vg - 2].map((g) => <option key={g}>{g}</option>)}</Select><span className="text-mute text-[14px]">{tr("Izjave o berbi i proizvodnji predaju se do 15. siječnja.")}</span></div>

      <div className="grid lg:grid-cols-2 gap-4">
        <Kartica naslov={`Izjava o berbi ${gBerba}.`} desno={<Btn className="!min-h-10" onClick={() => open({ kind: "izjava-berba", godina: gBerba })}><Icon n="ispis" size={17} />{tr("Popuni obrazac")}</Btn>}>
          <table className="w-full text-[15px]">
            <thead><tr className="text-left text-mute text-[13px] border-b border-line"><th className="py-1.5 font-semibold">{tr("Sorta")}</th><th className="font-semibold text-right">{tr("Vlastito kg")}</th><th className="font-semibold text-right">{tr("Kupljeno kg")}</th><th className="font-semibold text-right">ha</th></tr></thead>
            <tbody>
              {[...poSorti.entries()].sort((a, b) => b[1].vl + b[1].kup - a[1].vl - a[1].kup).map(([s, r]) => (
                <tr key={s} className="border-b border-line"><td className="py-2">{s}</td><td className="text-right tabular">{num(r.vl, 0)}</td><td className="text-right tabular">{num(r.kup, 0)}</td><td className="text-right tabular text-mute">{num([...r.parcele].reduce((x, id) => x + Number(data.parcele.find((p) => p.id === id)?.povrsina_ha || 0), 0), 2)}</td></tr>
              ))}
              {!poSorti.size && <tr><td colSpan={4} className="py-3 text-mute">{tr("Nema upisane berbe za")}{" "}{gBerba}.</td></tr>}
            </tbody>
          </table>
        </Kartica>
        <Kartica naslov={`Izjava o proizvodnji ${gBerba}.`}>
          <p className="text-[13.5px] text-mute mb-2">{tr("Procjena iz vina godišta")}{" "}{gBerba}{tr(": što je sad u posudama, plus napunjeno u boce, plus prodano u rinfuzi.")}</p>
          <table className="w-full text-[15px]">
            <tbody>
              {(Object.keys(proizvKat) as Kategorija[]).filter((k) => proizvKat[k] > 0).map((k) => <tr key={k} className="border-b border-line"><td className="py-2">{KATEGORIJE[k]}</td><td className="text-right tabular font-bold">{hl(proizvKat[k])} hL</td></tr>)}
              {!proizv.length && <tr><td className="py-3 text-mute">{tr("Nema vina godišta")}{" "}{gBerba}.</td></tr>}
            </tbody>
          </table>
          {proizv.length > 0 && <details className="mt-2 text-[14px]"><summary className="cursor-pointer text-wine font-semibold min-h-9">{tr("Po vinu")}</summary><ul className="mt-1">{proizv.map((x) => <li key={x.v.id} className="flex py-1 border-b border-line"><span className="flex-1">{vinoIme(x.v)}</span><span className="tabular">{num(x.uk, 0)} L</span></li>)}</ul></details>}
        </Kartica>
      </div>

      </>}

      <Kartica naslov={tr("Izvoz u Excel")}>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {([["podrum", "Stanje podruma", "sve posude i što je u njima"], ["evidencija", "Podrumska evidencija", "sve radnje kroz vrijeme"], ["berba", "Berba", "svi dovozi s cijenama"], ["prodaja", "Prodaja", "svi izlazi"], ["analize", "Analize", "vina i grožđa"], ["zastita", "Zaštita bilja", "evidencija prskanja"], ["skladiste", "Skladište", "boce na odležavanju i ambalaža"]] as [keyof typeof izvoz, string, string][]).map(([k, l, d]) => (
            <button key={k} onClick={() => izvoz[k]()} className="text-left rounded-xl border border-line px-3 py-2.5 hover:bg-stone-50 flex items-center gap-3">
              <span className="w-9 h-9 rounded-lg bg-emerald-100 text-emerald-800 grid place-items-center"><Icon n="izvoz" size={18} /></span>
              <span><b className="block">{l}</b><span className="text-[13px] text-mute">{d}</span></span>
            </button>
          ))}
        </div>
      </Kartica>
    </div>
  );
}

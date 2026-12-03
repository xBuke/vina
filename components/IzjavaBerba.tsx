"use client";
import { useMemo, useState } from "react";
import { sb } from "@/lib/supabase";
import { useStore } from "@/lib/store";
import { num, parseNum, today } from "@/lib/format";
import { Btn, Field, Input, Notice, Seg, Sheet } from "./ui";
import Icon from "./Icon";

type Red = {
  k: string; arkod: string; sifra: string; sorta: string; ha: string; t: string;
  vlastito: string; zadrugaT: string; zadrugaHl: string; prodanoT: string; prodanoHl: string; ostalo: string; napomena: string;
};
type Kupac = { naziv: string; mibpg: string; oib: string; ibk: string; sifra: string; sorta: string; kolicina: string };
type Podaci = { adresa?: string; mibpg?: string; oib?: string; ibk?: string; naziv_pg?: string; sifre_sorti?: Record<string, string> };
type Spremljeno = { zbirno: boolean; redovi: Red[]; kupci: Kupac[]; datum: string };

const t3 = (kg: number) => (kg ? num(kg / 1000, 3) : "");
const prazanKupac = (): Kupac => ({ naziv: "", mibpg: "", oib: "", ibk: "", sifra: "", sorta: "", kolicina: "" });

export function izracunajRedove(data: ReturnType<typeof useStore>["data"], godina: string, zbirno: boolean, sifre: Record<string, string>): Red[] {
  const berba = data.berba.filter((b) => !b.obrisano && b.porijeklo !== "kupljeno" && (b.datum || b.created_at).startsWith(godina));
  const grupe = new Map<string, { parcele: Set<string>; sorta: string; kg: number }>();
  berba.forEach((b) => {
    const p = b.parcela_id ? data.parcele.find((x) => x.id === b.parcela_id) : undefined;
    const sorta = b.sorta || p?.sorta || "";
    const k = zbirno ? `s:${sorta}` : p ? `p:${p.id}` : `s:${sorta}`;
    const g = grupe.get(k) || { parcele: new Set<string>(), sorta, kg: 0 };
    if (p) g.parcele.add(p.id);
    g.kg += Number(b.kg);
    grupe.set(k, g);
  });
  return [...grupe.entries()].sort((a, b) => a[1].sorta.localeCompare(b[1].sorta, "hr") || a[0].localeCompare(b[0])).map(([k, g]) => {
    const ps = [...g.parcele].map((id) => data.parcele.find((x) => x.id === id)!).filter(Boolean);
    const ha = ps.reduce((s, p) => s + Number(p.povrsina_ha || 0), 0);
    return {
      k, arkod: ps.map((p) => p.arkod_id).filter(Boolean).join(", "), sifra: sifre[g.sorta] || "", sorta: g.sorta, ha: ha ? num(ha, 4) : "", t: t3(g.kg),
      vlastito: t3(g.kg), zadrugaT: "", zadrugaHl: "", prodanoT: "", prodanoHl: "", ostalo: "", napomena: ps.length > 1 && !ps.every((p) => p.arkod_id) ? `table: ${ps.map((p) => p.oznaka).join(", ")}` : ps.length === 1 && !ps[0].arkod_id ? `tabla ${ps[0].oznaka}` : "",
    };
  });
}

export function IzjavaBerbaSheet({ godina, onClose }: { godina: string; onClose: () => void }) {
  const { data, reload, setToast } = useStore();
  const v = data.vinarija as any;
  const pod0: Podaci = v.podaci || {};
  const spremljeno: Spremljeno | undefined = v.obrasci?.[`berba_${godina}`];
  const [pod, setPod] = useState<Podaci>({ naziv_pg: pod0.naziv_pg || data.vinarija.naziv.replace(/ \(demo\)$/, ""), adresa: pod0.adresa || "", mibpg: pod0.mibpg || "", oib: pod0.oib || "", ibk: pod0.ibk || "", sifre_sorti: pod0.sifre_sorti || {} });
  const [zbirno, setZbirno] = useState(spremljeno?.zbirno ?? false);
  const [redovi, setRedovi] = useState<Red[]>(() => spremljeno?.redovi || izracunajRedove(data, godina, false, pod0.sifre_sorti || {}));
  const [kupci, setKupci] = useState<Kupac[]>(spremljeno?.kupci || []);
  const [datum, setDatum] = useState(spremljeno?.datum || today());
  const [busy, setBusy] = useState(false);
  const [otvoreno] = useState(!pod0.mibpg);
  const izBerbe = useMemo(() => izracunajRedove(data, godina, zbirno, pod.sifre_sorti || {}), [zbirno, godina]); // eslint-disable-line react-hooks/exhaustive-deps

  const prebaciZbirno = (z: boolean) => { setZbirno(z); setRedovi(izracunajRedove(data, godina, z, pod.sifre_sorti || {})); };
  const setRed = (i: number, k: keyof Red, x: string) => setRedovi((rs) => {
    const n = rs.map((r, j) => (j === i ? { ...r, [k]: x } : r));
    if (k === "sifra") n.forEach((r) => { if (r.sorta === rs[i].sorta) r.sifra = x; });
    return n;
  });
  const razlika = (r: Red) => {
    const uk = parseNum(r.t) || 0;
    const dio = (parseNum(r.vlastito) || 0) + (parseNum(r.zadrugaT) || 0) + (parseNum(r.prodanoT) || 0) + (parseNum(r.ostalo) || 0);
    return uk && Math.abs(uk - dio) > 0.0005 && !(parseNum(r.zadrugaHl) || parseNum(r.prodanoHl)) ? uk - dio : 0;
  };

  const spremi = async (tiho = false) => {
    setBusy(true);
    const sifre = { ...(pod.sifre_sorti || {}) };
    redovi.forEach((r) => { if (r.sorta && r.sifra) sifre[r.sorta] = r.sifra; });
    const podaci = { ...pod0, ...pod, sifre_sorti: sifre };
    const obrasci = { ...(v.obrasci || {}), [`berba_${godina}`]: { zbirno, redovi, kupci, datum } };
    const { error } = await sb.from("podrum_vinarije").update({ podaci, obrasci }).eq("id", data.vinarija.id);
    setBusy(false);
    if (error) { setToast({ text: "Ne mogu spremiti izjavu.", error: true }); return false; }
    await reload();
    if (!tiho) setToast({ text: "Izjava je spremljena." });
    return true;
  };

  const ispis = async () => {
    await spremi(true);
    const e = (s: string | undefined) => (s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;");
    const minRedova = Math.max(9, redovi.length);
    const rr = [...redovi, ...Array.from({ length: minRedova - redovi.length }, () => null)];
    const kk = [...kupci, ...Array.from({ length: Math.max(2, kupci.length) - kupci.length }, () => null)];
    const d = datum.split("-").reverse().join(".") + ".";
    const w = window.open("", "_blank"); if (!w) return;
    w.document.write(`<!doctype html><html lang="hr"><head><meta charset="utf-8"><title>Izjava o berbi ${godina}</title><style>
@page{size:A4 landscape;margin:12mm}body{font:10.5px "Times New Roman",serif;margin:0;color:#000}
.top{display:flex;justify-content:space-between;align-items:flex-end;margin-bottom:6px}.agencija{font:9px Arial,sans-serif;line-height:1.3}
h1{font-size:15px;margin:0;text-align:center;flex:1}.god{font-size:13px}
table{border-collapse:collapse;width:100%}td,th{border:1px solid #000;padding:2px 4px;vertical-align:middle}th{font-weight:normal;text-align:center}
.l{width:40%}.c{text-align:center}.r{text-align:right}.sm{font-size:8px}.foot{font-size:8.5px;margin-top:6px;line-height:1.35}
.sig{display:flex;justify-content:space-between;align-items:flex-end;margin-top:14px}.line{border-top:1px solid #000;width:240px;text-align:center;padding-top:2px}
@media print{button{display:none}}</style></head><body><button onclick="print()" style="float:right;font-size:14px;padding:6px 12px;margin-bottom:6px">Ispiši / spremi PDF</button>
<div class="top"><div class="agencija">AGENCIJA ZA PLAĆANJA U POLJOPRIVREDI,<br>RIBARSTVU I RURALNOM RAZVOJU</div><h1>IZJAVA O BERBI</h1><div class="god">GODINA ${e(godina)}</div></div>
<table><tr><td class="l">Proizvođač grožđa</td><td></td></tr><tr><td>Naziv PG-a:</td><td>${e(pod.naziv_pg)}</td></tr><tr><td>Adresa/sjedište:</td><td>${e(pod.adresa)}</td></tr><tr><td>MIBPG:</td><td>${e(pod.mibpg)}</td></tr><tr><td>OIB:</td><td>${e(pod.oib)}</td></tr><tr><td>IBK:</td><td>${e(pod.ibk)}</td></tr></table>
<table style="border-top:0"><tr><th colspan="4">Proizvodna površina</th><th rowspan="3">Količina ubranog grožđa (t) (*)</th><th colspan="7">Odredište grožđa (t)/mošta (hl)</th></tr>
<tr><th rowspan="2">ARKOD ID</th><th rowspan="2">Šifra sorte/Naziv sorte</th><th rowspan="2">Sorta</th><th rowspan="2">ha</th><th rowspan="2">Za vlastitu proizvodnju</th><th colspan="2">Isporučeno zadružnoj vinariji <span class="sm">(1)</span></th><th colspan="2">Prodano proizvođaču vina /kooperativnoj vinariji <span class="sm">(2)</span></th><th rowspan="2">Ostala odredišta <span class="sm">(3)</span></th><th rowspan="2">Napomena</th></tr>
<tr><th>Grožđe (t)</th><th>Mošt (hl)</th><th>Grožđe (t)</th><th>Mošt (hl)</th></tr>
${rr.map((r) => `<tr style="height:17px"><td>${e(r?.arkod)}</td><td class="c">${e(r?.sifra)}</td><td>${e(r?.sorta)}</td><td class="r">${e(r?.ha)}</td><td class="r">${e(r?.t)}</td><td class="r">${e(r?.vlastito)}</td><td class="r">${e(r?.zadrugaT)}</td><td class="r">${e(r?.zadrugaHl)}</td><td class="r">${e(r?.prodanoT)}</td><td class="r">${e(r?.prodanoHl)}</td><td class="r">${e(r?.ostalo)}</td><td>${e(r?.napomena)}</td></tr>`).join("")}
<tr><th colspan="12">Podaci o kupcu i prodanom ili isporučenom grožđu/moštu</th></tr>
<tr><th colspan="2">Naziv/Ime i prezime primatelja</th><th>MIBPG</th><th colspan="2">OIB</th><th colspan="2">IBK</th><th colspan="2">Šifra sorte</th><th>Sorta</th><th colspan="2">Količina (t)/(hl)</th></tr>
${kk.map((k) => `<tr style="height:17px"><td colspan="2">${e(k?.naziv)}</td><td>${e(k?.mibpg)}</td><td colspan="2">${e(k?.oib)}</td><td colspan="2">${e(k?.ibk)}</td><td colspan="2" class="c">${e(k?.sifra)}</td><td>${e(k?.sorta)}</td><td colspan="2" class="r">${e(k?.kolicina)}</td></tr>`).join("")}
</table>
<div class="foot">(1) Podnositelj mora navesti ukupne količine isporučenog grožđa i/ili mošta<br>(2) Podnositelj mora navesti ukupne količine prodanog grožđa i/ili mošta<br>(3) Podnositelj mora navesti ukupne količine grožđa za ostala odredišta<br>* zbirno – mogu se prikazati podaci o ukupnim količinama ubranog grožđa sa više ARKOD ID parcela, koji se odnose na istu sortu</div>
<div class="sig"><table style="width:260px"><tr><th>DATUM POPUNJAVANJA IZJAVE</th></tr><tr><td class="c" style="height:18px">${e(d)}</td></tr></table><div class="line">Vlastoručni potpis</div></div>
</body></html>`);
    w.document.close();
  };

  const ukT = redovi.reduce((s, r) => s + (parseNum(r.t) || 0), 0);
  const fali = redovi.filter((r) => !r.arkod).length;
  const faliSifra = redovi.filter((r) => !r.sifra).length;
  const promijenjeno = JSON.stringify(redovi) !== JSON.stringify(izBerbe);

  const inp = "w-full rounded-lg border border-line bg-white px-2 h-9 text-[14.5px] tabular";
  return (
    <Sheet open onClose={onClose} title={`Izjava o berbi ${godina}.`} wide>
      <p className="text-mute mb-3">Popunjeno iz upisane berbe i tabli. Sve možeš promijeniti prije ispisa. Spremljeno ostaje za ovu godinu.</p>

      <details className="rounded-2xl border border-line mb-4" open={otvoreno}>
        <summary className="cursor-pointer px-4 py-3 font-bold">Proizvođač grožđa {pod.mibpg ? <span className="font-normal text-mute">· MIBPG {pod.mibpg}</span> : <span className="font-normal text-amber-800">· upiši MIBPG, OIB i IBK</span>}</summary>
        <div className="px-4 pb-3 grid sm:grid-cols-2 gap-x-3">
          <Field label="Naziv PG-a" htmlFor="ib-n"><Input id="ib-n" value={pod.naziv_pg} onChange={(e) => setPod({ ...pod, naziv_pg: e.target.value })} /></Field>
          <Field label="Adresa / sjedište" htmlFor="ib-a"><Input id="ib-a" value={pod.adresa} onChange={(e) => setPod({ ...pod, adresa: e.target.value })} /></Field>
          <Field label="MIBPG" htmlFor="ib-m"><Input id="ib-m" inputMode="numeric" value={pod.mibpg} onChange={(e) => setPod({ ...pod, mibpg: e.target.value })} /></Field>
          <Field label="OIB" htmlFor="ib-o"><Input id="ib-o" inputMode="numeric" maxLength={11} value={pod.oib} onChange={(e) => setPod({ ...pod, oib: e.target.value })} /></Field>
          <Field label="IBK (iz Vinogradarskog registra)" htmlFor="ib-i"><Input id="ib-i" value={pod.ibk} onChange={(e) => setPod({ ...pod, ibk: e.target.value })} /></Field>
          <p className="text-[13px] text-mute self-center">Ovo se pamti i za sljedeće izjave.</p>
        </div>
      </details>

      <div className="flex flex-wrap items-center gap-2 mb-2">
        <Seg value={zbirno ? "z" : "p"} onChange={(x) => prebaciZbirno(x === "z")} options={[["p", "Po ARKOD parceli"], ["z", "Zbirno po sorti"]]} />
        {promijenjeno && <button className="text-[14px] underline text-mute" onClick={() => setRedovi(izBerbe)}>Vrati na izračun iz berbe</button>}
        <span className="ml-auto text-[14px] text-mute">Ukupno <b className="text-ink tabular">{num(ukT, 3)} t</b></span>
      </div>
      {(fali > 0 || faliSifra > 0) && <Notice tone="warn">{[fali ? `${fali} ${fali === 1 ? "red nema" : "reda nema"} ARKOD ID (tabla nije s ARKOD-a ili berba nije vezana uz tablu)` : "", faliSifra ? `${faliSifra} ${faliSifra === 1 ? "red nema" : "reda nema"} šifru sorte (upiši jednom, zapamtit će se za tu sortu)` : ""].filter(Boolean).join(". ")}.</Notice>}
      {!redovi.length && <Notice>Za {godina}. nema upisane vlastite berbe. Upiši dovoze u Berbi pa se izjava popuni sama.</Notice>}

      <div className="space-y-2 mb-4">
        {redovi.map((r, i) => {
          const raz = razlika(r);
          return (
            <div key={r.k + i} className="rounded-xl border border-line p-3">
              <div className="grid grid-cols-[1fr_90px_80px_90px] gap-2 mb-2">
                <label className="text-[12px] text-mute">ARKOD ID<input className={inp} value={r.arkod} onChange={(e) => setRed(i, "arkod", e.target.value)} /></label>
                <label className="text-[12px] text-mute">Šifra sorte<input className={inp} value={r.sifra} onChange={(e) => setRed(i, "sifra", e.target.value)} /></label>
                <label className="text-[12px] text-mute">ha<input className={inp} value={r.ha} onChange={(e) => setRed(i, "ha", e.target.value)} /></label>
                <label className="text-[12px] text-mute">Ubrano (t)<input className={`${inp} font-semibold`} value={r.t} onChange={(e) => setRed(i, "t", e.target.value)} /></label>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-[1.3fr_1fr_1fr_1fr_1fr_1fr] gap-2">
                <label className="text-[12px] text-mute col-span-2 sm:col-span-1">Sorta<input className={inp} value={r.sorta} onChange={(e) => setRed(i, "sorta", e.target.value)} /></label>
                <label className="text-[12px] text-mute">Vlastita proizv. (t)<input className={inp} value={r.vlastito} onChange={(e) => setRed(i, "vlastito", e.target.value)} /></label>
                <label className="text-[12px] text-mute">Zadruga grožđe (t)<input className={inp} value={r.zadrugaT} onChange={(e) => setRed(i, "zadrugaT", e.target.value)} /></label>
                <label className="text-[12px] text-mute">Zadruga mošt (hl)<input className={inp} value={r.zadrugaHl} onChange={(e) => setRed(i, "zadrugaHl", e.target.value)} /></label>
                <label className="text-[12px] text-mute">Prodano grožđe (t)<input className={inp} value={r.prodanoT} onChange={(e) => setRed(i, "prodanoT", e.target.value)} /></label>
                <label className="text-[12px] text-mute">Prodano mošt (hl)<input className={inp} value={r.prodanoHl} onChange={(e) => setRed(i, "prodanoHl", e.target.value)} /></label>
                <label className="text-[12px] text-mute">Ostalo (t)<input className={inp} value={r.ostalo} onChange={(e) => setRed(i, "ostalo", e.target.value)} /></label>
                <label className="text-[12px] text-mute col-span-2 sm:col-span-5">Napomena<input className={inp} value={r.napomena} onChange={(e) => setRed(i, "napomena", e.target.value)} /></label>
              </div>
              {raz !== 0 && <p className="text-[12.5px] text-amber-800 mt-1.5">Odredišta ne zbrajaju ubrano: razlika {num(raz, 3)} t.</p>}
              <button className="text-[12.5px] text-mute underline mt-1" onClick={() => setRedovi(redovi.filter((_, j) => j !== i))}>Makni red</button>
            </div>
          );
        })}
        <button className="underline text-[14px] font-semibold" onClick={() => setRedovi([...redovi, { k: `r${Date.now()}`, arkod: "", sifra: "", sorta: "", ha: "", t: "", vlastito: "", zadrugaT: "", zadrugaHl: "", prodanoT: "", prodanoHl: "", ostalo: "", napomena: "" }])}>+ Dodaj red</button>
      </div>

      <div className="rounded-2xl border border-line p-3 mb-4">
        <div className="font-bold mb-1">Kupci grožđa ili mošta</div>
        <p className="text-[13px] text-mute mb-2">Samo ako si grožđe ili mošt prodao ili isporučio drugome.</p>
        {kupci.map((k, i) => (
          <div key={i} className="grid grid-cols-2 sm:grid-cols-4 gap-2 py-2 border-t border-line">
            {([["naziv", "Naziv / ime i prezime"], ["mibpg", "MIBPG"], ["oib", "OIB"], ["ibk", "IBK"], ["sifra", "Šifra sorte"], ["sorta", "Sorta"], ["kolicina", "Količina (t ili hl)"]] as [keyof Kupac, string][]).map(([f, l]) => (
              <label key={f} className={`text-[12px] text-mute ${f === "naziv" ? "col-span-2" : ""}`}>{l}<input className={inp} value={k[f]} onChange={(e) => setKupci(kupci.map((x, j) => (j === i ? { ...x, [f]: e.target.value } : x)))} /></label>
            ))}
            <button className="text-[12.5px] text-mute underline self-end h-9" onClick={() => setKupci(kupci.filter((_, j) => j !== i))}>Makni</button>
          </div>
        ))}
        <button className="underline text-[14px] font-semibold" onClick={() => setKupci([...kupci, prazanKupac()])}>+ Dodaj kupca</button>
      </div>

      <Field label="Datum popunjavanja" htmlFor="ib-d"><Input id="ib-d" type="date" value={datum} onChange={(e) => setDatum(e.target.value)} /></Field>

      <div className="flex gap-2 sticky bottom-0 bg-white pt-2 pb-1">
        <Btn kind="ghost" className="flex-1" disabled={busy} onClick={() => spremi()}>Spremi</Btn>
        <Btn className="flex-1" disabled={busy} onClick={ispis}><Icon n="ispis" size={18} />Ispiši / PDF</Btn>
      </div>
      <p className="text-[12.5px] text-mute mt-2">Izjava se predaje do 15. siječnja. Ispis je složen po obrascu Agencije za plaćanja.</p>
    </Sheet>
  );
}

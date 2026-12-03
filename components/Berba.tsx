"use client";
import { tr } from "@/lib/i18n";
import { useMemo, useState } from "react";
import { sb } from "@/lib/supabase";
import { useStore } from "@/lib/store";
import { eur, valuta, fd, mn, num, parseNum, today } from "@/lib/format";
import { Btn, Field, Harmonika, Input, Notice, NumInput, Select, Seg, Sheet } from "./ui";
import { dobavljacPoImenu, OtkupTab } from "./Otkup";

export default function BerbaView() {
  const { data, open } = useStore();
  const rows = data.berba.filter((b) => !b.obrisano);
  const godine = [...new Set(rows.map((b) => (b.datum || b.created_at).slice(0, 4)))].sort().reverse();
  const [god, setGod] = useState(godine[0] || String(new Date().getFullYear()));
  const [po, setPo] = useState<"dan" | "tabla">("dan");
  const [tab, setTab] = useState<"dovozi" | "otkup">("dovozi");
  const list = rows.filter((b) => (b.datum || b.created_at).startsWith(god));
  const total = list.reduce((s, b) => s + b.kg, 0);
  const parc = new Map(data.parcele.map((p) => [p.id, p]));

  const bySorta = useMemo(() => {
    const m = new Map<string, number>();
    list.forEach((b) => m.set(b.sorta || "?", (m.get(b.sorta || "?") || 0) + b.kg));
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [list]);
  const max = bySorta[0]?.[1] || 1;

  const byDay = useMemo(() => {
    const m = new Map<string, typeof list>();
    list.forEach((b) => m.set(b.datum || "", [...(m.get(b.datum || "") || []), b]));
    return [...m.entries()].sort((a, b) => (b[0] || "0").localeCompare(a[0] || "0"));
  }, [list]);
  const byTabla = useMemo(() => {
    const m = new Map<string, typeof list>();
    list.forEach((b) => { const k = b.parcela_id ? parc.get(b.parcela_id)?.oznaka || "?" : b.porijeklo === "kupljeno" ? "Kupljeno: " + (b.dobavljac || "?") : b.napomena || tr("Bez table"); m.set(k, [...(m.get(k) || []), b]); });
    return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0], "hr", { numeric: true }));
  }, [list]); // eslint-disable-line react-hooks/exhaustive-deps

  const grupe = po === "dan" ? byDay : byTabla;
  const [otv, setOtv] = useState<Record<string, boolean>>({});
  const sveOtv = grupe.length > 0 && grupe.every(([k], i) => otv[po + k] ?? (i === 0 && po === "dan"));
  const kup = list.filter((b) => b.porijeklo === "kupljeno");
  const kupKg = kup.reduce((s, b) => s + b.kg, 0);

  const Row = ({ b }: { b: (typeof list)[number] }) => {
    const p = b.parcela_id ? parc.get(b.parcela_id) : null;
    return (
      <button onClick={() => open({ kind: "berba", id: b.id })} className="w-full text-left grid grid-cols-[1fr_auto] gap-2 py-2.5 border-t border-line first:border-t-0 hover:bg-stone-50 px-1">
        <div className="min-w-0">
          <div className="font-semibold">{b.sorta || "?"} <span className="font-normal text-mute">· {po === "dan" ? (p ? `tabla ${p.oznaka}` : b.porijeklo === "kupljeno" ? `kupljeno, ${b.dobavljac || "?"}` : b.napomena || "bez table") : fd(b.datum)}</span></div>
          <div className="text-sm text-mute">{b.babo != null ? `Babo ${num(b.babo)} · ` : ""}{b.porijeklo === "kupljeno" && b.cijena_kg != null ? `${eur(b.cijena_kg)}/kg · ` : ""}{b.ime || ""}</div>
        </div>
        <div className="font-cond font-bold text-[22px] tabular whitespace-nowrap">{num(b.kg, 0)} kg</div>
      </button>
    );
  };

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="flex-1" />
        {godine.length > 1 && <Select value={god} onChange={(e) => setGod(e.target.value)} className="!w-auto">{godine.map((g) => <option key={g}>{g}</option>)}</Select>}
        <Btn onClick={() => open({ kind: "berba" })}>{tr("+ Upiši dovoz")}</Btn>
      </div>
      <div role="tablist" aria-label={tr("Berba")} className="flex gap-1 rounded-xl bg-stone-200/70 p-1 mb-4 w-fit">
        {([["dovozi", "Dovozi grožđa"], ["otkup", "Otkup i dobavljači"]] as const).map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`px-4 h-10 rounded-lg text-[15px] font-semibold ${tab === k ? "bg-white shadow-sm" : "text-mute"}`}>{l}</button>
        ))}
      </div>
      {tab === "otkup" ? <OtkupTab god={god} /> : (
      <div className="grid md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] gap-6">
        <section className="rounded-2xl bg-panel p-4 self-start">
          <div className="font-cond font-bold text-[44px] leading-none tabular">{num(total, 0)} kg</div>
          <div className="text-mute mb-4">{tr("ukupno u berbi")}{" "}{god}.{kupKg > 0 ? ` Od toga kupljeno ${num(kupKg, 0)} kg.` : ""}</div>
          <div className="space-y-2">
            {bySorta.map(([s, kg]) => (
              <div key={s}>
                <div className="flex justify-between text-[15px]"><span className="font-semibold">{s}</span><span className="tabular text-mute">{num(kg, 0)} kg · {num((kg / total) * 100, 0)} %</span></div>
                <div className="h-3 rounded-full bg-white overflow-hidden"><div className="h-full bg-wine" style={{ width: (kg / max) * 100 + "%" }} /></div>
              </div>
            ))}
          </div>
        </section>
        <section>
          <Seg value={po} onChange={setPo} options={[["dan", "Po danima"], ["tabla", "Po tablama"]]} />
          {!list.length && <p className="text-mute">{tr("Nema upisanih dovoza za")}{" "}{god}{tr(". Dodirni „Upiši dovoz”.")}</p>}
          {list.length > 0 && (
            <div className="flex items-center mb-2">
              <span className="text-sm text-mute">{mn(grupe.length, po === "dan" ? ["dan", "dana", "dana"] : ["tabla", "table", "tabli"])}{" "}{tr("· dodirni za detalje")}</span>
              <button onClick={() => setOtv(sveOtv ? {} : Object.fromEntries(grupe.map(([k]) => [po + k, true])))} className="ml-auto text-[15px] font-semibold text-wine underline underline-offset-2 min-h-10">{sveOtv ? tr("Zatvori sve") : tr("Otvori sve")}</button>
            </div>
          )}
          {grupe.map(([k, l], i) => {
            const o = otv[po + k] ?? (i === 0 && po === "dan");
            const sorte = new Map<string, number>();
            l.forEach((b) => sorte.set(b.sorta || "?", (sorte.get(b.sorta || "?") || 0) + b.kg));
            return (
              <Harmonika key={po + k} open={o} onToggle={() => setOtv({ ...otv, [po + k]: !o })}
                className="rounded-2xl border border-line mb-2" headClass="px-3 py-2.5"
                naslov={po === "dan" ? fd(k) : k.startsWith("Kupljeno") || k === "Bez table" || !parc.size ? k : `Tabla ${k}`}
                meta={mn(l.length, ["dovoz", "dovoza", "dovoza"])}
                desno={<b className="font-cond text-[19px]">{num(l.reduce((s, b) => s + b.kg, 0), 0)} kg</b>}
                ispod={!o ? <span className="text-[13px] text-mute block truncate">{[...sorte.entries()].sort((a, b) => b[1] - a[1]).map(([x, kg]) => `${x} ${num(kg, 0)}`).join(" · ")}</span> : undefined}>
                <div className="px-3 pb-1">{l.map((b) => <Row key={b.id} b={b} />)}</div>
              </Harmonika>
            );
          })}
        </section>
      </div>)}
    </div>
  );
}

export function BerbaSheet({ id }: { id?: string }) {
  const { data, close, reload, setToast, userId } = useStore();
  const e = id ? data.berba.find((b) => b.id === id) : undefined;
  const parc = data.parcele.filter((p) => p.aktivna);
  const [f, setF] = useState({
    datum: e?.datum || today(), porijeklo: (e?.porijeklo || "vlastito") as "vlastito" | "kupljeno", parcela_id: e?.parcela_id || "", sorta: e?.sorta || "",
    kg: e ? String(e.kg) : "", babo: e?.babo == null ? "" : String(e.babo), dobavljac: e?.dobavljac || "", cijena: e?.cijena_kg == null ? "" : String(e.cijena_kg), napomena: e?.napomena || "",
  });
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const sorte = [...new Set([...data.parcele.map((p) => p.sorta), ...data.berba.map((b) => b.sorta)].filter(Boolean) as string[])].sort((a, b) => a.localeCompare(b, "hr"));
  const setP = (pid: string) => { const p = parc.find((x) => x.id === pid); setF({ ...f, parcela_id: pid, sorta: p?.sorta || f.sorta }); };

  const save = async () => {
    const kg = parseNum(f.kg);
    if (!kg || kg <= 0) return setErr("Upiši koliko je kilograma.");
    if (!f.sorta.trim()) return setErr("Upiši sortu.");
    if (f.porijeklo === "kupljeno" && !f.dobavljac.trim()) return setErr("Upiši od koga je grožđe kupljeno.");
    setBusy(true);
    const row = {
      vinarija_id: data.vinarija.id, datum: f.datum || null, porijeklo: f.porijeklo, parcela_id: f.porijeklo === "vlastito" ? f.parcela_id || null : null, sorta: f.sorta.trim(), kg,
      babo: parseNum(f.babo), dobavljac: f.porijeklo === "kupljeno" ? f.dobavljac.trim() : null, cijena_kg: f.porijeklo === "kupljeno" ? parseNum(f.cijena) : null, napomena: f.napomena.trim() || null,
      dobavljac_id: f.porijeklo === "kupljeno" ? await dobavljacPoImenu(f.dobavljac, data, sb) : null,
    };
    const me = data.clanovi.find((c) => c.user_id === userId);
    const r = e ? await sb.from("podrum_berba").update(row).eq("id", e.id) : await sb.from("podrum_berba").insert({ ...row, ime: me?.ime || null, user_id: userId });
    setBusy(false);
    if (r.error) return setErr("Ne mogu spremiti.");
    await reload(); setToast({ text: `${e ? tr("Ispravljeno") : tr("Upisano")}: ${num(kg, 0)} kg ${f.sorta}` }); close();
  };
  const remove = async () => {
    if (!e) return;
    const { error } = await sb.from("podrum_berba").update({ obrisano: true }).eq("id", e.id);
    if (error) return setErr("Ne mogu obrisati.");
    await reload(); setToast({ text: tr("Dovoz je obrisan. Promjena ostaje zapisana u dnevniku.") }); close();
  };

  return (
    <Sheet open onClose={close} title={e ? tr("Ispravi dovoz") : tr("Upiši dovoz grožđa")}>
      <p className="text-mute mb-4">{tr("Svaki dovoz na vagu je jedan upis. Babo upiši ako si mjerio.")}</p>
      <Field label={tr("Datum")} htmlFor="d"><Input id="d" type="date" value={f.datum || ""} onChange={(x) => setF({ ...f, datum: x.target.value })} /></Field>
      <Field label={tr("Čije je grožđe?")}><Seg value={f.porijeklo} onChange={(v) => setF({ ...f, porijeklo: v })} options={[["vlastito", "Naše"], ["kupljeno", "Kupljeno"]]} /></Field>
      {f.porijeklo === "vlastito" ? (
        <Field label={tr("Tabla")} help={tr("Sorta se popuni sama.")} htmlFor="t">
          <Select id="t" value={f.parcela_id} onChange={(x) => setP(x.target.value)}>
            <option value="">{tr("Bez table")}</option>
            {parc.map((p) => <option key={p.id} value={p.id}>{p.oznaka}{p.sorta ? ` · ${p.sorta}` : ""}</option>)}
          </Select>
        </Field>
      ) : (
        <div className="grid grid-cols-[1fr_8rem] gap-3">
          <Field label={tr("Od koga")} htmlFor="dob"><Input id="dob" list="dobavljaci" value={f.dobavljac} onChange={(x) => { const v = x.target.value; const zadnji = data.berba.find((b) => !b.obrisano && b.dobavljac?.toLowerCase() === v.trim().toLowerCase() && b.cijena_kg != null); setF({ ...f, dobavljac: v, cijena: f.cijena || (zadnji ? String(zadnji.cijena_kg).replace(".", ",") : "") }); }} placeholder={tr("ime vinogradara")} /></Field>
          <datalist id="dobavljaci">{data.dobavljaci.filter((d) => d.aktivan).map((d) => <option key={d.id} value={d.naziv} />)}</datalist>
          <Field label={tr("Cijena")} htmlFor="cj"><NumInput id="cj" value={f.cijena} onChange={(x) => setF({ ...f, cijena: x })} unit={valuta() + "/kg"} /></Field>
        </div>
      )}
      <Field label={tr("Sorta")} htmlFor="s">
        <Input id="s" list="sorte" value={f.sorta} onChange={(x) => setF({ ...f, sorta: x.target.value })} />
        <datalist id="sorte">{sorte.map((s) => <option key={s} value={s} />)}</datalist>
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label={tr("Kilograma")} htmlFor="kg"><NumInput id="kg" value={f.kg} onChange={(x) => setF({ ...f, kg: x })} unit="kg" /></Field>
        <Field label={tr("Šećer")} htmlFor="b"><NumInput id="b" value={f.babo} onChange={(x) => setF({ ...f, babo: x })} unit="°Babo" /></Field>
      </div>
      <Field label={tr("Napomena")} htmlFor="n"><Input id="n" value={f.napomena} onChange={(x) => setF({ ...f, napomena: x.target.value })} placeholder={tr("npr. krajevi, vrhovi, zdravo grožđe")} /></Field>
      {err && <Notice tone="error">{err}</Notice>}
      <Btn className="w-full mb-3" disabled={busy} onClick={save}>{busy ? tr("Spremam…") : e ? tr("Spremi ispravak") : tr("Spremi dovoz")}</Btn>
      {e && <Btn kind="danger" className="w-full" onClick={remove}>{tr("Obriši ovaj dovoz")}</Btn>}
    </Sheet>
  );
}

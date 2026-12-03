"use client";
import { tr } from "@/lib/i18n";
import { useState } from "react";
import { sb } from "@/lib/supabase";
import { arhivaStanje, bocaZaliha, useStore } from "@/lib/store";
import { BOJE, fd, num, posudaIme, vinoIme, mn, prije, dana } from "@/lib/format";
import { analizaVrijednosti, Povijest, zadnjaAnaliza } from "./PosudaSheet";
import { TrosakNaVinu } from "./Troskovi";
import { Btn, Dot, Field, Input, Notice, Select, Sheet , Seg } from "./ui";

export default function Vina() {
  const { data, open } = useStore();
  const [svi, setSvi] = useState(false);
  const [novo, setNovo] = useState(false);
  const zal = bocaZaliha(data);
  const rows = data.vina.map((v) => {
    const ps = data.posude.filter((p) => p.aktivna && p.vino_id === v.id && (p.litara || 0) > 0);
    const l = ps.reduce((s, p) => s + (p.litara || 0), 0);
    const an = zadnjaAnaliza(data.analize, data.operacije, v.id);
    return { v, ps, l, b: zal.get(v.id) || 0, an };
  }).filter((r) => svi || r.l > 0 || r.b > 0).sort((a, b) => b.l - a.l);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="flex-1" />
        <Btn kind="ghost" onClick={() => setNovo(true)}>{tr("+ Novo vino")}</Btn>
      </div>
      <p className="text-mute mb-4">{tr("Dodirni vino da vidiš gdje je, analize i sve što mu se radilo. Zelena točka: analiza u zadnjih 30 dana. Narančasta: analiza je starija ili je nema.")}</p>
      <div className="grid md:grid-cols-2 gap-2">
        {rows.map(({ v, ps, l, b, an }) => {
          const t = ps.filter((p) => p.vrsta === "tank"), bc = ps.filter((p) => p.vrsta === "bacva");
          return (
            <button key={v.id} onClick={() => open({ kind: "vino", id: v.id })} className="text-left rounded-2xl border border-line p-4 hover:bg-stone-50 grid grid-cols-[auto_1fr_auto] gap-x-3 items-center">
              <Dot c={v.boja} size={18} />
              <div className="min-w-0">
                <div className="font-bold text-[17px]">{vinoIme(v)} <span className="text-mute font-normal text-sm">{v.vrsta !== "vino" ? v.vrsta : ""}</span></div>
                <div className="text-sm text-mute truncate">
                  {t.map((p) => p.oznaka).join(", ")}{bc.length ? `${t.length ? ", " : ""}${mn(bc.length, ["bačva", "bačve", "bačava"])}` : ""}{!ps.length ? "nije u posudama" : ""}
                </div>
                {l > 0 && (
                  <div className="text-[13px] mt-0.5 flex items-center gap-1.5 min-w-0">
                    <span className={`inline-block w-2 h-2 rounded-full shrink-0 ${an && (dana(an.datum) ?? 99) <= 30 ? "bg-emerald-500" : "bg-amber-500"}`} />
                    <span className="truncate">{an ? <>{tr("Analiza")}{" "}{prije(an.datum)}<span className="text-mute"> · {analizaVrijednosti(an).slice(0, 3).join(" · ")}</span></> : <span className="text-amber-800">{tr("Još nema analize")}</span>}</span>
                  </div>
                )}
              </div>
              <div className="text-right">
                <div className="font-cond font-bold text-[24px] leading-none tabular whitespace-nowrap">{num(l, 0)} L</div>
                {b > 0 && <div className="text-sm text-mute whitespace-nowrap">{num(b, 0)}{" "}{tr("boca")}</div>}
              </div>
            </button>
          );
        })}
      </div>
      <button onClick={() => setSvi(!svi)} className="underline text-mute mt-4">{svi ? tr("Prikaži samo vina koja imamo") : tr("Prikaži i vina kojih više nema")}</button>
      {novo && <NovoVino onClose={() => setNovo(false)} />}
    </div>
  );
}

function NovoVino({ onClose }: { onClose: () => void }) {
  const { data, reload, setToast } = useStore();
  const [f, setF] = useState({ naziv: "", godiste: String(new Date().getFullYear()), vrsta: "vino" });
  const [err, setErr] = useState<string | null>(null);
  const save = async () => {
    if (!f.naziv.trim()) return setErr("Upiši naziv vina.");
    const { error } = await sb.from("podrum_vina").insert({ vinarija_id: data.vinarija.id, naziv: f.naziv.trim(), godiste: f.godiste ? Number(f.godiste) : null, vrsta: f.vrsta, boja: BOJE[data.vina.length % BOJE.length] });
    if (error) return setErr("Ne mogu spremiti vino.");
    await reload(); setToast({ text: `Dodano vino: ${f.naziv} ${f.godiste}` }); onClose();
  };
  return (
    <Sheet open onClose={onClose} title={tr("Novo vino")}>
      <p className="text-mute mb-4">{tr("Vino dobiva posudu kad ga pretočiš ili upišeš stanje u tanku.")}</p>
      <Field label={tr("Naziv")} htmlFor="n"><Input id="n" value={f.naziv} onChange={(e) => setF({ ...f, naziv: e.target.value })} placeholder={tr("npr. Plavac Mali 1")} autoFocus /></Field>
      <Field label={tr("Godište (berba)")} htmlFor="g"><Input id="g" inputMode="numeric" value={f.godiste} onChange={(e) => setF({ ...f, godiste: e.target.value.replace(/\D/g, "").slice(0, 4) })} /></Field>
      <Field label={tr("Vrsta")} htmlFor="vr"><Select id="vr" value={f.vrsta} onChange={(e) => setF({ ...f, vrsta: e.target.value })}>{["vino", "mošt", "baza za pjenušac", "prošek", "jako alkoholno piće"].map((x) => <option key={x}>{x}</option>)}</Select></Field>
      {err && <Notice tone="error">{err}</Notice>}
      <Btn className="w-full" onClick={save}>{tr("Spremi vino")}</Btn>
    </Sheet>
  );
}

export function VinoSheet({ id }: { id: string }) {
  const { data, vino, open, close, reload, setToast } = useStore();
  const v = vino(id);
  const [edit, setEdit] = useState(false);
  const [f, setF] = useState({ naziv: v?.naziv || "", godiste: v?.godiste ? String(v.godiste) : "", vrsta: v?.vrsta || "vino", boja: v?.boja || BOJE[0], napomena: v?.napomena || "", tip: (v?.tip || "") as "" | "bijelo" | "ruzicasto" | "crno" });
  if (!v) return null;
  const ps = data.posude.filter((p) => p.aktivna && p.vino_id === v.id && (p.litara || 0) > 0);
  const l = ps.reduce((s, p) => s + (p.litara || 0), 0);
  const b = bocaZaliha(data).get(v.id) || 0;
  const arhSt = arhivaStanje(data);
  const arh = data.arhiva.filter((a) => a.aktivna && a.vino_id === v.id).reduce((x, a) => x + Math.max(0, arhSt.get(a.id) || 0), 0);
  const undone = new Set(data.operacije.filter((o) => o.ponistena_s).map((o) => o.id));
  const an = data.analize.filter((a) => a.vino_id === v.id && !undone.has(a.operacija_id || ""));
  const opIds = new Set(data.stavke.filter((s) => s.vino_poslije === v.id || s.vino_prije === v.id).map((s) => s.operacija_id));
  const ops = data.operacije.filter((o) => o.vino_id === v.id || opIds.has(o.id)).sort((a, b) => (b.datum + b.kada).localeCompare(a.datum + a.kada));
  const dod = data.dodaci.filter((d) => ops.some((o) => o.id === d.operacija_id && !o.ponistena_s));

  const save = async () => {
    if (!f.naziv.trim()) return;
    const { error } = await sb.from("podrum_vina").update({ naziv: f.naziv.trim(), godiste: f.godiste ? Number(f.godiste) : null, vrsta: f.vrsta, boja: f.boja, napomena: f.napomena || null, tip: f.tip || null }).eq("id", v.id);
    if (error) return setToast({ text: tr("Ne mogu spremiti."), error: true });
    await reload(); setToast({ text: tr("Spremljeno.") }); setEdit(false);
  };

  return (
    <Sheet open onClose={close} wide title={<span className="inline-flex items-center gap-2"><Dot c={v.boja} size={18} /> {vinoIme(v)}</span>}>
      {!edit ? (
        <>
          <div className="flex flex-wrap gap-6 mb-4">
            <div><div className="font-cond font-bold text-[40px] leading-none tabular">{num(l)} L</div><div className="text-mute text-sm">{tr("u posudama")}</div></div>
            <div><div className="font-cond font-bold text-[40px] leading-none tabular">{num(b, 0)}</div><div className="text-mute text-sm">{tr("boca na zalihi")}</div></div>
            {arh > 0 && <div><div className="font-cond font-bold text-[40px] leading-none tabular">{num(arh, 0)}</div><div className="text-mute text-sm">{tr("boca u arhivi")}</div></div>}
          </div>
          {v.napomena && <Notice>{v.napomena}</Notice>}
          <h3 className="font-bold text-lg mb-2">{tr("Gdje je")}</h3>
          <div className="flex flex-wrap gap-2 mb-5">
            {ps.length ? ps.map((p) => <button key={p.id} onClick={() => open({ kind: "posuda", id: p.id })} className="rounded-xl border border-line px-3 h-11 font-semibold">{posudaIme(p)} · {num(p.litara)} L</button>) : <span className="text-mute">{tr("Nije ni u jednoj posudi.")}</span>}
          </div>
          <TrosakNaVinu id={v.id} />
          <h3 className="font-bold text-lg mb-2">{tr("Analize")}</h3>
          {an.length ? (
            <div className="overflow-x-auto mb-5 -mx-1">
              <table className="w-full text-[15px]">
                <thead><tr className="text-left text-mute text-sm">{["Datum", "Babo", "Ost. šeć.", "Uk. kis.", "pH", "YAN", "Alk.", "SO₂ sl./uk."].map((h) => <th key={h} className="px-1 py-1 font-semibold whitespace-nowrap">{h}</th>)}</tr></thead>
                <tbody>
                  {an.map((a) => (
                    <tr key={a.id} className="border-t border-line align-top">
                      <td className="px-1 py-2 whitespace-nowrap">{fd(a.datum)}<div className="text-xs text-mute">{a.izvor === "laboratorij" ? a.laboratorij || "laboratorij" : "vlastita"}</div></td>
                      {[a.babo, a.ostatak_secera, a.uk_kiselina, a.ph, a.yan, a.alkohol].map((x, i) => <td key={i} className="px-1 py-2 tabular text-right">{x == null ? "–" : num(x)}</td>)}
                      <td className="px-1 py-2 tabular text-right whitespace-nowrap">{a.so2_slobodni == null && a.so2_ukupni == null ? "–" : `${num(a.so2_slobodni)}/${num(a.so2_ukupni)}`}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className="text-mute mb-5">{tr("Još nema analiza. Otvori posudu s ovim vinom i odaberi „Upiši analizu”.")}</p>}
          {dod.length > 0 && (
            <>
              <h3 className="font-bold text-lg mb-2">{tr("Dodana sredstva")}</h3>
              <p className="mb-5">{[...new Set(dod.map((d) => d.sredstvo))].join(", ")}</p>
            </>
          )}
          <h3 className="font-bold text-lg mb-1">{tr("Dnevnik vina")}</h3>
          <div className="mb-5"><Povijest list={[...ops].sort((x, y) => y.datum.localeCompare(x.datum) || y.kada.localeCompare(x.kada))} max={8} /></div>
          <Btn kind="ghost" className="w-full" onClick={() => setEdit(true)}>Uredi vino (naziv, godište, tip, boja)</Btn>
        </>
      ) : (
        <>
          <Field label={tr("Naziv")} htmlFor="n"><Input id="n" value={f.naziv} onChange={(e) => setF({ ...f, naziv: e.target.value })} /></Field>
          <Field label={tr("Godište")} htmlFor="g"><Input id="g" inputMode="numeric" value={f.godiste} onChange={(e) => setF({ ...f, godiste: e.target.value.replace(/\D/g, "").slice(0, 4) })} /></Field>
          <Field label={tr("Vrsta")} htmlFor="vr"><Select id="vr" value={f.vrsta} onChange={(e) => setF({ ...f, vrsta: e.target.value })}>{["vino", "mošt", "baza za pjenušac", "prošek", "jako alkoholno piće"].map((x) => <option key={x}>{x}</option>)}</Select></Field>
          <Field label={tr("Tip (za AGRONET izjave)")}><Seg value={f.tip} onChange={(t) => setF({ ...f, tip: t })} options={[["bijelo", "Bijelo"], ["ruzicasto", "Ružičasto"], ["crno", "Crno"]]} /></Field>
          <Field label={tr("Boja na planu podruma")}>
            <div className="flex flex-wrap gap-2">{BOJE.map((c) => <button key={c} type="button" onClick={() => setF({ ...f, boja: c })} aria-label={c} aria-pressed={f.boja === c} className={`w-10 h-10 rounded-full border-2 ${f.boja === c ? "border-ink ring-2 ring-ink/30" : "border-black/10"}`} style={{ background: c }} />)}</div>
          </Field>
          <Field label={tr("Napomena")} htmlFor="np"><Input id="np" value={f.napomena} onChange={(e) => setF({ ...f, napomena: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-2"><Btn kind="ghost" onClick={() => setEdit(false)}>{tr("Odustani")}</Btn><Btn onClick={save}>{tr("Spremi")}</Btn></div>
        </>
      )}
    </Sheet>
  );
}

"use client";
import { tr } from "@/lib/i18n";
import { useState } from "react";
import { sb } from "@/lib/supabase";
import { useStore } from "@/lib/store";
import { BOJE, FORMATI, num, parseNum, vinoIme } from "@/lib/format";
import { Dot, Field, Input, Select } from "./ui";

export type VinoSel = { id: string; novi: string; god: string };
export const emptyVino = (id = ""): VinoSel => ({ id, novi: "", god: String(new Date().getFullYear()) });

export function VinoPicker({ value, onChange, label = "Koje vino?", help }: { value: VinoSel; onChange: (v: VinoSel) => void; label?: string; help?: string }) {
  const { data } = useStore();
  const vina = data.vina.filter((v) => v.aktivno).sort((a, b) => vinoIme(a).localeCompare(vinoIme(b), "hr"));
  return (
    <>
      <Field label={label} help={help} htmlFor="vp">
        <Select id="vp" value={value.id} onChange={(e) => onChange({ ...value, id: e.target.value })}>
          <option value="">{tr("Odaberi vino…")}</option>
          {vina.map((v) => <option key={v.id} value={v.id}>{vinoIme(v)}</option>)}
          <option value="__novo">{tr("+ Novo vino")}</option>
        </Select>
      </Field>
      {value.id === "__novo" && (
        <div className="grid grid-cols-[1fr_7rem] gap-3">
          <Field label={tr("Naziv novog vina")} htmlFor="vpn"><Input id="vpn" value={value.novi} onChange={(e) => onChange({ ...value, novi: e.target.value })} placeholder={tr("npr. Plavac Mali 1")} /></Field>
          <Field label={tr("Godište")} htmlFor="vpg"><Input id="vpg" inputMode="numeric" value={value.god} onChange={(e) => onChange({ ...value, god: e.target.value.replace(/\D/g, "").slice(0, 4) })} /></Field>
        </div>
      )}
    </>
  );
}

export async function resolveVino(v: VinoSel, vinarija: string, count: number): Promise<{ id: string | null; err?: string }> {
  if (!v.id) return { id: null, err: tr("Odaberi vino.") };
  if (v.id !== "__novo") return { id: v.id };
  if (!v.novi.trim()) return { id: null, err: tr("Upiši naziv novog vina.") };
  const { data, error } = await sb.from("podrum_vina").insert({
    vinarija_id: vinarija, naziv: v.novi.trim(), godiste: v.god ? Number(v.god) : null, boja: BOJE[count % BOJE.length],
  }).select("id").single();
  if (error) return { id: null, err: tr("Ne mogu spremiti novo vino.") };
  return { id: data.id };
}

export type KupacSel = { id: string; novi: string };
export function KupacPicker({ value, onChange }: { value: KupacSel; onChange: (v: KupacSel) => void }) {
  const { data } = useStore();
  const k = data.kupci.filter((x) => x.aktivan);
  return (
    <>
      <Field label={tr("Kupac")} htmlFor="kp">
        <Select id="kp" value={value.id} onChange={(e) => onChange({ ...value, id: e.target.value })}>
          <option value="">{tr("Odaberi kupca…")}</option>
          {k.map((x) => <option key={x.id} value={x.id}>{x.naziv}</option>)}
          <option value="__novi">{tr("+ Novi kupac")}</option>
        </Select>
      </Field>
      {value.id === "__novi" && (
        <Field label={tr("Ime novog kupca")} help={tr("Spremit će se na popis, pa ga drugi put samo odabereš.")} htmlFor="kpn">
          <Input id="kpn" value={value.novi} onChange={(e) => onChange({ ...value, novi: e.target.value })} placeholder={tr("npr. Restoran Čerin")} />
        </Field>
      )}
    </>
  );
}

export async function resolveKupac(k: KupacSel, vinarija: string, list: { id: string; naziv: string }[]): Promise<{ id: string | null; naziv: string; err?: string }> {
  if (!k.id) return { id: null, naziv: "", err: tr("Odaberi kupca.") };
  if (k.id !== "__novi") return { id: k.id, naziv: list.find((x) => x.id === k.id)?.naziv || "" };
  if (!k.novi.trim()) return { id: null, naziv: "", err: tr("Upiši ime kupca.") };
  const { data, error } = await sb.from("podrum_kupci").insert({ vinarija_id: vinarija, naziv: k.novi.trim() }).select("id").single();
  if (error) return { id: null, naziv: "", err: tr("Ne mogu spremiti kupca.") };
  return { id: data.id, naziv: k.novi.trim() };
}

export function OdredistePicker({ value, onChange, exclude, filter, label = "U koju posudu?" }: {
  value: string; onChange: (id: string) => void; exclude?: string; filter?: (p: import("@/lib/types").Posuda) => boolean; label?: string;
}) {
  const { data, vino, posuda } = useStore();
  const [q, setQ] = useState("");
  const [bacve, setBacve] = useState(false);
  const sel = posuda(value);
  if (sel) {
    const v = vino(sel.vino_id);
    return (
      <Field label={label}>
        <div className="flex items-center gap-3 rounded-xl border-2 border-wine bg-wine/5 px-4 min-h-14">
          <span className="font-cond font-bold text-[24px]">{sel.vrsta === "bacva" ? tr("Bačva ") : ""}{sel.oznaka}</span>
          <span className="flex-1 text-[15px] text-mute">{(sel.litara || 0) > 0 ? `${vinoIme(v)}, ${num(sel.litara)} L` : "prazno"}{sel.litraza ? ` · stane ${num(sel.litraza - (sel.litara || 0))} L` : ""}</span>
          <button type="button" onClick={() => onChange("")} className="underline font-semibold text-wine">{tr("Promijeni")}</button>
        </div>
      </Field>
    );
  }
  const qq = q.trim().toLowerCase();
  const list = data.posude.filter((p) => p.aktivna && p.id !== exclude && p.status !== "otpis" && (bacve || p.vrsta === "tank" || !!qq) && (!filter || filter(p)))
    .filter((p) => !qq || p.oznaka.toLowerCase().startsWith(qq) || vinoIme(vino(p.vino_id)).toLowerCase().includes(qq))
    .sort((a, b) => a.redoslijed - b.redoslijed || a.oznaka.localeCompare(b.oznaka, "hr", { numeric: true }));
  return (
    <Field label={label} help={tr("Dodirni posudu. Prazne su bijele, a uz svaku piše koliko još stane.")}>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr("Traži: oznaka ili vino")} aria-label={tr("Traži posudu")}
        className="w-full rounded-xl border border-stone-300 px-4 min-h-12 text-[17px] mb-3 focus:outline-2 focus:outline-wine" />
      <div className="max-h-[46dvh] overflow-y-auto rounded-xl border border-line p-2 bg-panel">
        {data.prostorije.filter((r) => r.aktivna).map((r) => {
          const l = list.filter((p) => p.prostorija_id === r.id);
          if (!l.length) return null;
          return (
            <div key={r.id} className="mb-2">
              <div className="text-sm font-semibold text-mute px-1 mb-1">{r.naziv}</div>
              <div className="grid grid-cols-3 gap-1.5">
                {l.map((p) => {
                  const v = vino(p.vino_id);
                  const pun = (p.litara || 0) > 0;
                  return (
                    <button key={p.id} type="button" onClick={() => onChange(p.id)} className={`text-left rounded-lg border px-2 py-1.5 hover:border-wine ${pun ? "bg-white border-line" : "bg-white border-dashed border-stone-300"}`}>
                      <div className="flex items-center gap-1.5"><span className="font-cond font-bold text-[19px] leading-none">{p.oznaka}</span>{pun && <Dot c={v?.boja || "#999"} size={10} />}</div>
                      <div className="text-[12px] truncate">{pun ? vinoIme(v) : "prazno"}</div>
                      <div className="text-[12px] text-mute tabular">{p.litraza ? `stane ${num(p.litraza - (p.litara || 0), 0)} L` : "?"}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
        {!list.length && <p className="text-mute p-2">{tr("Ništa ne odgovara.")}</p>}
      </div>
      {!qq && <button type="button" onClick={() => setBacve(!bacve)} className="underline text-mute mt-2">{bacve ? tr("Sakrij bačve") : tr("Prikaži i bačve")}</button>}
    </Field>
  );
}

/** Veličina boce: 0,75 L je unaprijed odabrana, ostali formati su iza "Drugi format". */
export function FormatPicker({ value, onChange, dostupno }: { value: number; onChange: (f: number) => void; dostupno?: Map<number, number> }) {
  const [vise, setVise] = useState(value !== 0.75);
  const [drugo, setDrugo] = useState("");
  const lista = dostupno ? FORMATI.filter(([f]) => (dostupno.get(f) || 0) > 0) : FORMATI;
  const ostali = lista.filter(([f]) => f !== 0.75);
  const imaStandard = !dostupno || (dostupno.get(0.75) || 0) > 0;
  const Gumb = ({ f, ime, big }: { f: number; ime: string; big?: boolean }) => (
    <button type="button" role="radio" aria-checked={value === f} onClick={() => onChange(f)}
      className={`rounded-xl border text-left px-3 ${big ? "min-h-14 py-2" : "min-h-12 py-1.5"} ${value === f ? "border-wine bg-wine/10 text-wine ring-1 ring-wine" : "border-stone-300 bg-white"}`}>
      <div className={`font-bold tabular ${big ? "text-[18px]" : "text-[16px]"}`}>{num(f, 3)} L</div>
      {(ime || dostupno) && <div className="text-[12px] leading-tight opacity-80">{[ime, dostupno ? `${num(dostupno.get(f) || 0, 0)} na zalihi` : ""].filter(Boolean).join(" · ")}</div>}
    </button>
  );
  return (
    <div className="mb-4" role="radiogroup" aria-label={tr("Veličina boce")}>
      <div className="font-semibold mb-1.5">{tr("Veličina boce")}</div>
      {imaStandard && <div className="grid mb-2"><Gumb f={0.75} ime="Standardna boca" big /></div>}
      {ostali.length > 0 && (
        <>
          <button type="button" onClick={() => setVise(!vise)} aria-expanded={vise} className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-wine min-h-10">
            <span className={`inline-block transition-transform ${vise ? "rotate-90" : ""}`}>›</span> {vise ? tr("Sakrij ostale formate") : `Drugi format (${ostali.map(([f]) => num(f, 3)).slice(0, 4).join(", ")}${ostali.length > 4 ? " … do " + num(ostali[ostali.length - 1][0], 3) : ""} L)`}
          </button>
          {vise && (
            <div className="grid grid-cols-3 gap-2 mt-1">
              {ostali.map(([f, ime]) => <Gumb key={f} f={f} ime={ime} />)}
              {!dostupno && (
                <div className="col-span-3 flex items-center gap-2 mt-1">
                  <span className="text-[15px] text-mute shrink-0">{tr("Neki drugi:")}</span>
                  <input inputMode="decimal" value={drugo} placeholder={tr("npr. 2")} aria-label={tr("Drugi format u litrama")}
                    onChange={(e) => { setDrugo(e.target.value); const n = parseNum(e.target.value); if (n && n > 0 && n <= 30) onChange(n); }}
                    className="w-24 rounded-xl border border-stone-300 px-3 min-h-11 text-[16px]" />
                  <span className="text-mute">L</span>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

"use client";
import { sb } from "@/lib/supabase";
import { useStore } from "@/lib/store";
import { BOJE, vinoIme } from "@/lib/format";
import { Field, Input, Select } from "./ui";

export type VinoSel = { id: string; novi: string; god: string };
export const emptyVino = (id = ""): VinoSel => ({ id, novi: "", god: String(new Date().getFullYear()) });

export function VinoPicker({ value, onChange, label = "Koje vino?", help }: { value: VinoSel; onChange: (v: VinoSel) => void; label?: string; help?: string }) {
  const { data } = useStore();
  const vina = data.vina.filter((v) => v.aktivno).sort((a, b) => vinoIme(a).localeCompare(vinoIme(b), "hr"));
  return (
    <>
      <Field label={label} help={help} htmlFor="vp">
        <Select id="vp" value={value.id} onChange={(e) => onChange({ ...value, id: e.target.value })}>
          <option value="">Odaberi vino…</option>
          {vina.map((v) => <option key={v.id} value={v.id}>{vinoIme(v)}</option>)}
          <option value="__novo">+ Novo vino</option>
        </Select>
      </Field>
      {value.id === "__novo" && (
        <div className="grid grid-cols-[1fr_7rem] gap-3">
          <Field label="Naziv novog vina" htmlFor="vpn"><Input id="vpn" value={value.novi} onChange={(e) => onChange({ ...value, novi: e.target.value })} placeholder="npr. Plavac Mali 1" /></Field>
          <Field label="Godište" htmlFor="vpg"><Input id="vpg" inputMode="numeric" value={value.god} onChange={(e) => onChange({ ...value, god: e.target.value.replace(/\D/g, "").slice(0, 4) })} /></Field>
        </div>
      )}
    </>
  );
}

export async function resolveVino(v: VinoSel, vinarija: string, count: number): Promise<{ id: string | null; err?: string }> {
  if (!v.id) return { id: null, err: "Odaberi vino." };
  if (v.id !== "__novo") return { id: v.id };
  if (!v.novi.trim()) return { id: null, err: "Upiši naziv novog vina." };
  const { data, error } = await sb.from("podrum_vina").insert({
    vinarija_id: vinarija, naziv: v.novi.trim(), godiste: v.god ? Number(v.god) : null, boja: BOJE[count % BOJE.length],
  }).select("id").single();
  if (error) return { id: null, err: "Ne mogu spremiti novo vino." };
  return { id: data.id };
}

export type KupacSel = { id: string; novi: string };
export function KupacPicker({ value, onChange }: { value: KupacSel; onChange: (v: KupacSel) => void }) {
  const { data } = useStore();
  const k = data.kupci.filter((x) => x.aktivan);
  return (
    <>
      <Field label="Kupac" htmlFor="kp">
        <Select id="kp" value={value.id} onChange={(e) => onChange({ ...value, id: e.target.value })}>
          <option value="">Odaberi kupca…</option>
          {k.map((x) => <option key={x.id} value={x.id}>{x.naziv}</option>)}
          <option value="__novi">+ Novi kupac</option>
        </Select>
      </Field>
      {value.id === "__novi" && (
        <Field label="Ime novog kupca" help="Spremit će se na popis, pa ga drugi put samo odabereš." htmlFor="kpn">
          <Input id="kpn" value={value.novi} onChange={(e) => onChange({ ...value, novi: e.target.value })} placeholder="npr. Restoran Čerin" />
        </Field>
      )}
    </>
  );
}

export async function resolveKupac(k: KupacSel, vinarija: string, list: { id: string; naziv: string }[]): Promise<{ id: string | null; naziv: string; err?: string }> {
  if (!k.id) return { id: null, naziv: "", err: "Odaberi kupca." };
  if (k.id !== "__novi") return { id: k.id, naziv: list.find((x) => x.id === k.id)?.naziv || "" };
  if (!k.novi.trim()) return { id: null, naziv: "", err: "Upiši ime kupca." };
  const { data, error } = await sb.from("podrum_kupci").insert({ vinarija_id: vinarija, naziv: k.novi.trim() }).select("id").single();
  if (error) return { id: null, naziv: "", err: "Ne mogu spremiti kupca." };
  return { id: data.id, naziv: k.novi.trim() };
}

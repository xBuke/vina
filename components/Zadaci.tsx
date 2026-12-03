"use client";
import { tr } from "@/lib/i18n";
import { useState } from "react";
import { mojeIme, useStore } from "@/lib/store";
import { dana, fd, kadaTekst, mn, today } from "@/lib/format";
import type { Zadatak } from "@/lib/types";
import { Btn, Field, Input, Notice, Select, Seg, Sheet, Textarea } from "./ui";
import Icon from "./Icon";

const PODRUCJA: [Zadatak["podrucje"], string][] = [["podrum", "Podrum"], ["vinograd", "Vinograd"], ["berba", "Berba"], ["ostalo", "Ostalo"]];
const PRIO: Record<number, [string, string]> = { 1: ["Hitno", "bg-red-100 text-red-800"], 2: ["Normalno", "bg-stone-100 text-stone-700"], 3: ["Može čekati", "bg-sky-50 text-sky-800"] };

function rokTekst(rok: string | null) {
  if (!rok) return null;
  const n = dana(rok) ?? 0; // pozitivno = prošlo
  if (n === 0) return ["danas", "text-amber-800 bg-amber-100"];
  if (n === -1) return ["sutra", "text-stone-700 bg-stone-100"];
  if (n > 0) return [`kasni ${n} ${n === 1 ? "dan" : "dana"}`, "text-red-800 bg-red-100"];
  return [fd(rok).replace(/ \d{4}\.$/, ""), "text-stone-700 bg-stone-100"];
}

/** Jedan red zadatka s kvačicom za "gotovo". */
export function ZadatakRed({ z }: { z: Zadatak }) {
  const { data, save, open, userId } = useStore();
  const [busy, setBusy] = useState(false);
  const gotov = z.status === "gotov";
  const r = !gotov ? rokTekst(z.rok) : null;
  const veza = z.posuda_id ? data.posude.find((p) => p.id === z.posuda_id)?.oznaka : z.parcela_id ? data.parcele.find((p) => p.id === z.parcela_id)?.oznaka : null;
  const toggle = async () => {
    setBusy(true);
    await save("podrum_zadaci", gotov ? { status: "otvoren", zavrseno_kada: null, zavrsio_ime: null } : { status: "gotov", zavrseno_kada: new Date().toISOString(), zavrsio_ime: mojeIme(data, userId) }, z.id, gotov ? tr("Zadatak je ponovo otvoren.") : `Gotovo: ${z.naslov}`);
    setBusy(false);
  };
  return (
    <li className="flex items-start gap-3 py-2.5">
      <button onClick={toggle} disabled={busy} aria-label={gotov ? `Vrati zadatak ${z.naslov}` : `Označi gotovim: ${z.naslov}`} aria-pressed={gotov}
        className={`mt-0.5 w-7 h-7 rounded-lg border-2 grid place-items-center shrink-0 transition ${gotov ? "bg-emerald-600 border-emerald-600 text-white" : "border-stone-300 hover:border-emerald-600 bg-white"}`}>
        {gotov && <Icon n="kvacica" size={16} stroke={3} />}
      </button>
      <button onClick={() => open({ kind: "zadatak", id: z.id })} className="flex-1 min-w-0 text-left">
        <div className={`font-semibold text-[15.5px] leading-snug ${gotov ? "line-through text-mute" : ""}`}>{z.naslov}</div>
        <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[12.5px]">
          {r && <span className={`rounded-md px-1.5 py-0.5 font-semibold ${r[1]}`}>{r[0]}</span>}
          {z.prioritet === 1 && !gotov && <span className={`rounded-md px-1.5 py-0.5 font-semibold ${PRIO[1][1]}`}>{tr("Hitno")}</span>}
          {veza && <span className="rounded-md px-1.5 py-0.5 bg-panel text-ink/80">{veza}</span>}
          <span className="text-mute">{z.dodijeljeno_ime ? `→ ${z.dodijeljeno_ime}` : "svi"}</span>
          {gotov && z.zavrsio_ime && <span className="text-mute">{tr("· napravio")}{" "}{z.zavrsio_ime}</span>}
        </div>
      </button>
    </li>
  );
}

export default function Zadaci() {
  const { data, open, userId } = useStore();
  const [tko, setTko] = useState<"moji" | "svi">("svi");
  const [st, setSt] = useState<"otvoreni" | "gotovi">("otvoreni");
  const [pod, setPod] = useState<string>("");
  const list = data.zadaci
    .filter((z) => (st === "otvoreni" ? z.status === "otvoren" || z.status === "u_tijeku" : z.status === "gotov"))
    .filter((z) => tko === "svi" || !z.dodijeljeno || z.dodijeljeno === userId)
    .filter((z) => !pod || z.podrucje === pod)
    .sort((a, b) => st === "gotovi" ? (b.zavrseno_kada || "").localeCompare(a.zavrseno_kada || "") : (a.rok || "9999").localeCompare(b.rok || "9999") || a.prioritet - b.prioritet);
  const danas = today();
  const grupe: [string, Zadatak[]][] = st === "gotovi" ? [["Napravljeno", list]] : [
    ["Kasni", list.filter((z) => z.rok && z.rok < danas)],
    ["Danas", list.filter((z) => z.rok === danas)],
    ["Uskoro", list.filter((z) => z.rok && z.rok > danas)],
    ["Bez roka", list.filter((z) => !z.rok)],
  ];

  return (
    <div className="max-w-3xl">
      <div className="flex flex-wrap items-center gap-3 mb-2">
        <p className="text-mute flex-1 min-w-[240px]">{tr("Radni nalozi: tko, što i do kada. Podrumar na mobitelu vidi svoje i označi kad je gotovo.")}</p>
        <Btn onClick={() => open({ kind: "zadatak" })}><Icon n="plus" size={18} />{tr("Novi zadatak")}</Btn>
      </div>
      <div className="flex flex-wrap gap-2 mb-4">
        <div role="radiogroup" aria-label={tr("Čiji zadaci")} className="flex rounded-xl bg-stone-200/70 p-1">
          {([["svi", "Svi"], ["moji", "Moji"]] as const).map(([k, l]) => (
            <button key={k} role="radio" aria-checked={tko === k} onClick={() => setTko(k)} className={`px-4 h-9 rounded-lg text-[15px] font-semibold ${tko === k ? "bg-white shadow-sm" : "text-mute"}`}>{l}</button>
          ))}
        </div>
        <div role="radiogroup" aria-label={tr("Status")} className="flex rounded-xl bg-stone-200/70 p-1">
          {([["otvoreni", "Otvoreni"], ["gotovi", "Gotovi"]] as const).map(([k, l]) => (
            <button key={k} role="radio" aria-checked={st === k} onClick={() => setSt(k)} className={`px-4 h-9 rounded-lg text-[15px] font-semibold ${st === k ? "bg-white shadow-sm" : "text-mute"}`}>{l}</button>
          ))}
        </div>
        <Select value={pod} onChange={(e) => setPod(e.target.value)} aria-label={tr("Područje")} className="!w-auto !min-h-11">
          <option value="">{tr("Sva područja")}</option>
          {PODRUCJA.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </Select>
      </div>
      {grupe.filter(([, l]) => l.length).map(([g, l]) => (
        <section key={g} className="rounded-2xl border border-line bg-white px-4 mb-3">
          <h2 className={`pt-3 font-bold text-[15px] ${g === "Kasni" ? "text-red-700" : ""}`}>{g} <span className="text-mute font-normal">{l.length}</span></h2>
          <ul className="divide-y divide-line">{l.map((z) => <ZadatakRed key={z.id} z={z} />)}</ul>
        </section>
      ))}
      {!list.length && <p className="text-mute text-center py-10">{st === "gotovi" ? tr("Još nema napravljenih zadataka.") : tr("Nema otvorenih zadataka.")}</p>}
    </div>
  );
}

export function ZadatakSheet({ id, posuda, parcela, vino }: { id?: string; posuda?: string; parcela?: string; vino?: string }) {
  const { data, save, close, userId } = useStore();
  const z = id ? data.zadaci.find((x) => x.id === id) : undefined;
  const pred = new Date(); const sutra = new Date(pred.getTime() + 864e5).toISOString().slice(0, 10);
  const tjedan = new Date(pred.getTime() + 7 * 864e5).toISOString().slice(0, 10);
  const [f, setF] = useState({
    naslov: z?.naslov || "", opis: z?.opis || "", rok: z?.rok || "", prioritet: String(z?.prioritet || 2) as "1" | "2" | "3",
    podrucje: z?.podrucje || (parcela ? "vinograd" : "podrum"), dodijeljeno: z?.dodijeljeno || "",
    posuda_id: z?.posuda_id || posuda || "", parcela_id: z?.parcela_id || parcela || "",
  });
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const spremi = async () => {
    if (!f.naslov.trim()) return setErr("Upiši što treba napraviti.");
    setBusy(true);
    const clan = data.clanovi.find((c) => c.user_id === f.dodijeljeno);
    const row: any = {
      naslov: f.naslov.trim(), opis: f.opis.trim() || null, rok: f.rok || null, prioritet: Number(f.prioritet), podrucje: f.podrucje,
      dodijeljeno: f.dodijeljeno || null, dodijeljeno_ime: clan?.ime || null,
      posuda_id: f.posuda_id || null, parcela_id: f.parcela_id || null, vino_id: z?.vino_id || vino || null,
    };
    if (!z) row.ime = mojeIme(data, userId);
    const r = await save("podrum_zadaci", row, z?.id, z ? tr("Zadatak spremljen.") : `Novi zadatak: ${row.naslov}`);
    setBusy(false);
    if (r) close();
  };
  const status = async (s: Zadatak["status"]) => {
    if (!z) return;
    await save("podrum_zadaci", s === "gotov" ? { status: s, zavrseno_kada: new Date().toISOString(), zavrsio_ime: mojeIme(data, userId) } : { status: s, zavrseno_kada: null, zavrsio_ime: null }, z.id, s === "otkazan" ? tr("Zadatak otkazan.") : s === "gotov" ? tr("Gotovo.") : tr("Zadatak ponovo otvoren."));
    close();
  };
  const posude = data.posude.filter((p) => p.aktivna).sort((a, b) => a.oznaka.localeCompare(b.oznaka, "hr", { numeric: true }));

  return (
    <Sheet open onClose={close} title={z ? tr("Zadatak") : tr("Novi zadatak")}>
      {z && <p className="text-[13px] text-mute mb-3">{tr("Zadao")}{" "}{z.ime || "?"} · {kadaTekst(z.created_at)}{z.zavrsio_ime ? ` · napravio ${z.zavrsio_ime} ${kadaTekst(z.zavrseno_kada!)}` : ""}</p>}
      <Field label={tr("Što treba napraviti?")} htmlFor="zn"><Input id="zn" value={f.naslov} onChange={(e) => setF({ ...f, naslov: e.target.value })} placeholder={tr("npr. Dodati SO₂ u B4, 4 g/hL")} autoFocus={!z} /></Field>
      <Field label={tr("Detalji (nije obavezno)")} htmlFor="zo"><Textarea id="zo" value={f.opis} onChange={(e) => setF({ ...f, opis: e.target.value })} placeholder={tr("Upute, količine, napomene…")} /></Field>
      <div className="font-semibold mb-1.5">{tr("Do kada?")}</div>
      <div className="flex flex-wrap gap-2 mb-2">
        {([["Danas", today()], ["Sutra", sutra], ["Za tjedan", tjedan], ["Bez roka", ""]] as [string, string][]).map(([l, d]) => (
          <button key={l} type="button" onClick={() => setF({ ...f, rok: d })} className={`rounded-xl border px-3 h-10 font-semibold text-[15px] ${f.rok === d ? "border-wine bg-wine/10 text-wine" : "border-stone-300 bg-white"}`}>{l}</button>
        ))}
      </div>
      <Field label={tr("ili datum")} htmlFor="zr"><Input id="zr" type="date" value={f.rok} onChange={(e) => setF({ ...f, rok: e.target.value })} /></Field>
      <div className="font-semibold mb-1.5">{tr("Važnost")}</div>
      <Seg value={f.prioritet} onChange={(v) => setF({ ...f, prioritet: v })} options={[["1", "Hitno"], ["2", "Normalno"], ["3", "Može čekati"]]} />
      <div className="font-semibold mb-1.5">{tr("Gdje?")}</div>
      <Seg value={f.podrucje} onChange={(v) => setF({ ...f, podrucje: v })} options={PODRUCJA} />
      <Field label={tr("Tko to radi?")} htmlFor="zd">
        <Select id="zd" value={f.dodijeljeno} onChange={(e) => setF({ ...f, dodijeljeno: e.target.value })}>
          <option value="">{tr("Bilo tko")}</option>
          {data.clanovi.map((c) => <option key={c.user_id} value={c.user_id}>{c.ime}{c.user_id === userId ? " (ja)" : ""}</option>)}
        </Select>
      </Field>
      {f.podrucje === "vinograd" ? (
        <Field label={tr("Tabla (nije obavezno)")} htmlFor="zp">
          <Select id="zp" value={f.parcela_id} onChange={(e) => setF({ ...f, parcela_id: e.target.value })}>
            <option value="">—</option>
            {data.parcele.filter((p) => p.aktivna).map((p) => <option key={p.id} value={p.id}>{p.oznaka}{p.sorta ? ` · ${p.sorta}` : ""}</option>)}
          </Select>
        </Field>
      ) : (
        <Field label={tr("Posuda (nije obavezno)")} htmlFor="zpo">
          <Select id="zpo" value={f.posuda_id} onChange={(e) => setF({ ...f, posuda_id: e.target.value })}>
            <option value="">—</option>
            {posude.map((p) => <option key={p.id} value={p.id}>{p.oznaka}</option>)}
          </Select>
        </Field>
      )}
      {err && <Notice tone="error">{err}</Notice>}
      <Btn className="w-full mb-2" disabled={busy} onClick={spremi}>{busy ? tr("Spremam…") : z ? tr("Spremi") : tr("Zadaj zadatak")}</Btn>
      {z && z.status !== "gotov" && <Btn kind="soft" className="w-full mb-2" onClick={() => status("gotov")}><Icon n="kvacica" size={18} />{tr("Označi gotovim")}</Btn>}
      {z && z.status === "gotov" && <Btn kind="soft" className="w-full mb-2" onClick={() => status("otvoren")}>{tr("Vrati u otvorene")}</Btn>}
      {z && z.status !== "otkazan" && z.status !== "gotov" && <Btn kind="danger" className="w-full" onClick={() => status("otkazan")}>{tr("Otkaži zadatak")}</Btn>}
      {z && <p className="text-[12.5px] text-mute mt-3">{tr("Svaka promjena ostaje zapisana u Dnevniku.")}</p>}
    </Sheet>
  );
}

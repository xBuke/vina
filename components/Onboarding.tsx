"use client";
import { tr } from "@/lib/i18n";
import { useState } from "react";
import { sb } from "@/lib/supabase";
import { cleanErr } from "@/lib/store";
import { Btn, Field, Input, Notice } from "./ui";
import KoraciKupnje, { odabraniPlan } from "./KoraciKupnje";

export default function Onboarding({ onDone }: { onDone: (vid: string) => void }) {
  const [mode, setMode] = useState<"join" | "new">(() => { try { return localStorage.getItem("podrum-plan") ? "new" : "join"; } catch { return "join"; } });
  const [plan] = useState(() => odabraniPlan());
  const [ime, setIme] = useState("");
  const [kod, setKod] = useState("");
  const [naziv, setNaziv] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const go = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    if (!ime.trim()) return setErr("Upiši svoje ime. Ono se prikazuje uz svaki tvoj unos.");
    setBusy(true);
    const r = mode === "join"
      ? await sb.rpc("podrum_pridruzi", { p_kod: kod, p_ime: ime })
      : await sb.rpc("podrum_nova_vinarija", { p_naziv: naziv, p_ime: ime });
    setBusy(false);
    if (r.error) return setErr(cleanErr(r.error.message));
    onDone(r.data as string);
  };

  return (
    <main className="min-h-dvh bg-panel px-4 py-10">
      <form onSubmit={go} className="max-w-md mx-auto bg-white rounded-3xl shadow-xl p-6">
        {plan && <KoraciKupnje plan={plan} korak={2} />}
        <h1 className="text-3xl font-bold leading-tight mb-2">{plan ? "2. Naziv vinarije" : tr("Dobro došao!")}</h1>
        <p className="text-mute mb-5">{plan ? tr("Upiši svoje ime i naziv vinarije. Odmah nakon toga ideš na plaćanje karticom.") : tr("Još samo dva koraka i ulaziš.")}</p>
        <Field label={tr("Kako se zoveš?")} help={tr("Prikazuje se uz svaki tvoj unos, npr. „Ivan” ili „Ivan, podrumar”.")} htmlFor="ime">
          <Input id="ime" value={ime} onChange={(e) => setIme(e.target.value)} autoFocus />
        </Field>
        <p className="font-semibold mb-2">{tr("Što želiš?")}</p>
        <div className="grid gap-2 mb-4" role="radiogroup">
          {([["join", "Pridružujem se vinariji", "Netko iz vinarije mi je dao kod od 8 znakova."], ["new", "Otvaram svoju vinariju", "Pretplata 49 € mjesečno ili 499 € godišnje, plaćaš karticom u sljedećem koraku."]] as const).map(([k, t, d]) => (
            <button key={k} type="button" role="radio" aria-checked={mode === k} onClick={() => setMode(k)}
              className={`text-left rounded-2xl border-2 px-4 py-3 ${mode === k ? "border-wine bg-wine/5" : "border-line"}`}>
              <div className="font-bold text-[17px]">{t}</div><div className="text-mute text-[15px]">{d}</div>
            </button>
          ))}
        </div>
        {mode === "join" ? (
          <Field label={tr("Kod vinarije")} help={tr("Kod od 8 znakova. Vlasnik ga vidi u Postavkama.")} htmlFor="kod">
            <Input id="kod" value={kod} onChange={(e) => setKod(e.target.value.toUpperCase())} className="uppercase tracking-widest text-center text-xl font-semibold" placeholder={tr("npr. AB12CD34")} />
          </Field>
        ) : (
          <Field label={tr("Naziv vinarije")} help={tr("Prostorije, tankove i bačve dodaješ poslije u Postavkama.")} htmlFor="naz">
            <Input id="naz" value={naziv} onChange={(e) => setNaziv(e.target.value)} placeholder={tr("npr. Vinarija Primjer")} />
          </Field>
        )}
        {err && <Notice tone="error">{err}</Notice>}
        <Btn className="w-full" disabled={busy}>{busy ? tr("Spremam…") : mode === "join" ? tr("Pridruži se") : plan ? tr("Napravi vinariju i idi na plaćanje") : tr("Napravi vinariju")}</Btn>
        <button type="button" onClick={() => sb.auth.signOut()} className="block mx-auto mt-5 underline text-mute">{tr("Odjava")}</button>
      </form>
    </main>
  );
}

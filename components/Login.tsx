"use client";
import { useState } from "react";
import { sb } from "@/lib/supabase";
import { Btn, Field, Input, Notice } from "./ui";
import { T, type Jezik } from "@/lib/jezici";
import KoraciKupnje, { odabraniPlan, type Plan } from "./KoraciKupnje";

export default function Login({ jezik = "hr", onBack }: { jezik?: Jezik; onBack?: () => void }) {
  const L = T[jezik].login;
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"email" | "code">("email");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ t: string; tone: "error" | "ok" } | null>(null);
  const [plan] = useState<Plan | null>(() => odabraniPlan());
  const [demo] = useState(() => { try { return !!localStorage.getItem("podrum-demo-token") || location.search.includes("demo="); } catch { return false; } });

  const send = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const m = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(m)) return setMsg({ t: L.krivEmail, tone: "error" });
    setBusy(true); setMsg(null);
    const { error } = await sb.auth.signInWithOtp({ email: m, options: { shouldCreateUser: true, emailRedirectTo: window.location.origin, data: { app: "podrum" } } });
    setBusy(false);
    if (error) return setMsg({ t: /rate|seconds/i.test(error.message) ? L.pricekaj : L.neMogu + error.message, tone: "error" });
    setStep("code");
    setMsg({ t: L.poslano(m), tone: "ok" });
  };

  const verify = async (e: React.FormEvent) => {
    e.preventDefault();
    const t = code.replace(/\D/g, "");
    if (t.length < 6) return setMsg({ t: L.kratakKod, tone: "error" });
    setBusy(true); setMsg(null);
    const { error } = await sb.auth.verifyOtp({ email: email.trim().toLowerCase(), token: t, type: "email" });
    setBusy(false);
    if (error) setMsg({ t: L.krivKod, tone: "error" });
  };

  return (
    <main className="min-h-dvh bg-panel">
      <div className="bg-wine text-white px-6 pt-14 pb-24">
        <div className="max-w-md mx-auto">
          {onBack && <button type="button" onClick={onBack} className="mb-6 -ml-1 min-h-10 px-1 text-white/85 underline">← {L.natrag}</button>}
          <img src="/icon.svg" alt="" className="w-14 h-14 rounded-2xl mb-5 ring-2 ring-white/30" />
          <h1 className="text-[40px] font-bold leading-[1.05] tracking-tight">Podrum</h1>
          <p className="text-white/85 text-lg mt-2">{L.podslogan}</p>
        </div>
      </div>
      <div className="max-w-md mx-auto px-4 -mt-14">
        <div className="bg-white rounded-3xl shadow-xl p-6">
          {step === "email" ? (
            <form onSubmit={send}>
              {plan && !demo && <KoraciKupnje plan={plan} korak={1} />}
              <h2 className="text-2xl font-bold mb-1">{demo ? L.demoNaslov : plan ? `1. ${T[jezik].kupnja.koraci[0]}` : L.naslov}</h2>
              <p className="text-mute mb-5">{demo ? L.demoOpis : plan ? T[jezik].kupnja.opis : L.opis}</p>
              <Field label={L.email} htmlFor="em">
                <Input id="em" type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ime@primjer.hr" autoFocus />
              </Field>
              {msg && <Notice tone={msg.tone}>{msg.t}</Notice>}
              <Btn className="w-full" disabled={busy}>{busy ? L.saljem : L.posalji}</Btn>
            </form>
          ) : (
            <form onSubmit={verify}>
              {plan && !demo && <KoraciKupnje plan={plan} korak={1} />}
              <h2 className="text-2xl font-bold mb-1">{L.kodNaslov}</h2>
              {msg && <Notice tone={msg.tone}>{msg.t}</Notice>}
              <Field label={L.kodPolje} htmlFor="code">
                <Input id="code" inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="123456" autoFocus className="text-center text-2xl tracking-[0.3em] font-semibold" />
              </Field>
              <Btn className="w-full" disabled={busy}>{busy ? L.provjeravam : L.udji}</Btn>
              <div className="flex justify-between mt-4 text-[15px]">
                <button type="button" className="underline text-mute" onClick={() => { setStep("email"); setCode(""); setMsg(null); }}>{L.drugiEmail}</button>
                <button type="button" className="underline text-mute" disabled={busy} onClick={() => send()}>{L.noviKod}</button>
              </div>
              <p className="text-sm text-mute mt-4">{L.poveznica}</p>
            </form>
          )}
        </div>
        <p className="text-center text-sm text-mute mt-6 mb-10">{T[jezik].podnozje}</p>
      </div>
    </main>
  );
}

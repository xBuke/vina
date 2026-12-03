"use client";
import { useState } from "react";
import { sb } from "@/lib/supabase";
import { Btn, Field, Input, Notice } from "./ui";

export default function Login() {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"email" | "code">("email");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ t: string; tone: "error" | "ok" } | null>(null);
  const [demo] = useState(() => { try { return !!localStorage.getItem("podrum-demo-token") || location.search.includes("demo="); } catch { return false; } });

  const send = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const m = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(m)) return setMsg({ t: "Upiši ispravnu e-mail adresu.", tone: "error" });
    setBusy(true); setMsg(null);
    const { error } = await sb.auth.signInWithOtp({ email: m, options: { shouldCreateUser: true, emailRedirectTo: window.location.origin, data: { app: "podrum" } } });
    setBusy(false);
    if (error) return setMsg({ t: /rate|seconds/i.test(error.message) ? "Pričekaj minutu pa pokušaj ponovo." : "Ne mogu poslati kod: " + error.message, tone: "error" });
    setStep("code");
    setMsg({ t: `Poslali smo kod na ${m}. Provjeri i neželjenu poštu (spam).`, tone: "ok" });
  };

  const verify = async (e: React.FormEvent) => {
    e.preventDefault();
    const t = code.replace(/\D/g, "");
    if (t.length < 6) return setMsg({ t: "Kod ima barem 6 brojeva.", tone: "error" });
    setBusy(true); setMsg(null);
    const { error } = await sb.auth.verifyOtp({ email: email.trim().toLowerCase(), token: t, type: "email" });
    setBusy(false);
    if (error) setMsg({ t: "Kod nije ispravan ili je istekao. Zatraži novi.", tone: "error" });
  };

  return (
    <main className="min-h-dvh bg-panel">
      <div className="bg-wine text-white px-6 pt-14 pb-24">
        <div className="max-w-md mx-auto">
          <img src="/icon.svg" alt="" className="w-14 h-14 rounded-2xl mb-5 ring-2 ring-white/30" />
          <h1 className="text-[40px] font-bold leading-[1.05] tracking-tight">Podrum</h1>
          <p className="text-white/85 text-lg mt-2">Tankovi, bačve, berba i prodaja na jednom mjestu.</p>
        </div>
      </div>
      <div className="max-w-md mx-auto px-4 -mt-14">
        <div className="bg-white rounded-3xl shadow-xl p-6">
          {step === "email" ? (
            <form onSubmit={send}>
              <h2 className="text-2xl font-bold mb-1">{demo ? "Otvori demo podruma" : "Prijava"}</h2>
              <p className="text-mute mb-5">{demo ? "Upiši svoj e-mail i dobit ćeš kod za ulaz. Dobivaš vlastitu kopiju demo podruma: slobodno pretači, puni boce i prodaj, nitko drugi to ne vidi." : "Upiši svoj e-mail. Poslat ćemo ti kod za ulaz, bez lozinke. Ako prvi put ulaziš, profil se napravi sam."}</p>
              <Field label="E-mail" htmlFor="em">
                <Input id="em" type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ime@primjer.hr" autoFocus />
              </Field>
              {msg && <Notice tone={msg.tone}>{msg.t}</Notice>}
              <Btn className="w-full" disabled={busy}>{busy ? "Šaljem…" : "Pošalji mi kod"}</Btn>
            </form>
          ) : (
            <form onSubmit={verify}>
              <h2 className="text-2xl font-bold mb-1">Upiši kod</h2>
              {msg && <Notice tone={msg.tone}>{msg.t}</Notice>}
              <Field label="Kod iz e-maila" htmlFor="code">
                <Input id="code" inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="123456" autoFocus className="text-center text-2xl tracking-[0.3em] font-semibold" />
              </Field>
              <Btn className="w-full" disabled={busy}>{busy ? "Provjeravam…" : "Uđi"}</Btn>
              <div className="flex justify-between mt-4 text-[15px]">
                <button type="button" className="underline text-mute" onClick={() => { setStep("email"); setCode(""); setMsg(null); }}>Drugi e-mail</button>
                <button type="button" className="underline text-mute" disabled={busy} onClick={() => send()}>Pošalji novi kod</button>
              </div>
              <p className="text-sm text-mute mt-4">Ako u mailu umjesto koda vidiš poveznicu, samo klikni na nju na ovom uređaju.</p>
            </form>
          )}
        </div>
        <p className="text-center text-sm text-mute mt-6 mb-10">Izrada i održavanje: MangAI</p>
      </div>
    </main>
  );
}

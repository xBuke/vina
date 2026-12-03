"use client";
import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { sb } from "@/lib/supabase";
import { loadData, Store } from "@/lib/store";
import type { Data } from "@/lib/types";
import Login from "@/components/Login";
import Landing from "@/components/Landing";
import { pocetniJezik, spremiJezik, type Jezik } from "@/lib/jezici";

// Link za demo s naslovne stranice. Novi link se radi u predlošku demoa (Postavke) ili u bazi.
const DEMO_TOKEN = process.env.NEXT_PUBLIC_DEMO_TOKEN || "8c53d4f9346ad5754a0415db";
import Onboarding from "@/components/Onboarding";
import Main from "@/components/Main";
import Pretplata from "@/components/Pretplata";
import { placeno } from "@/lib/pretplata";

type Clanstvo = { vinarija_id: string; ime: string; podrum_vinarije: { naziv: string; je_demo: boolean; pretplata: string | null; pretplata_do: string | null; stripe?: boolean } | null };

export default function Page() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [clanstva, setClanstva] = useState<Clanstvo[] | null>(null);
  const [vid, setVid] = useState<string | null>(null);
  const [data, setData] = useState<Data | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [jeAdmin, setJeAdmin] = useState(false);
  const [jezik, setJezikS] = useState<Jezik>("hr");
  const [prikaz, setPrikaz] = useState<"naslovna" | "prijava">("naslovna");
  const setJezik = (j: Jezik) => { setJezikS(j); spremiJezik(j); };

  useEffect(() => {
    try {
      const u = new URL(location.href);
      const d = u.searchParams.get("demo");
      if (d) { localStorage.setItem("podrum-demo-token", d); u.searchParams.delete("demo"); history.replaceState(null, "", u.pathname + u.search + u.hash); }
      if (d || u.searchParams.has("prijava") || localStorage.getItem("podrum-demo-token")) setPrikaz("prijava");
    } catch {}
    const j = pocetniJezik(); setJezikS(j); try { document.documentElement.lang = j; } catch {}
    sb.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = sb.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  const loadClanstva = async () => {
    const { data, error } = await sb.from("podrum_clanovi").select("vinarija_id, ime, podrum_vinarije(naziv, je_demo, pretplata, pretplata_do)").eq("user_id", session!.user.id);
    if (error) return setErr("Ne mogu učitati podatke. Provjeri internet i osvježi stranicu.");
    let list = (data || []) as unknown as Clanstvo[];
    let demo: string | null = null;
    try { demo = localStorage.getItem("podrum-demo-token"); } catch {}
    if (demo) {
      const r = await sb.rpc("podrum_demo_kopija", { p_token: demo });
      try { localStorage.removeItem("podrum-demo-token"); } catch {}
      if (r.error) { setErr(r.error.message.replace(/^.*?ERROR:\s*/, "")); return; }
      try { localStorage.setItem("podrum-vinarija", r.data as string); } catch {}
      const again = await sb.from("podrum_clanovi").select("vinarija_id, ime, podrum_vinarije(naziv, je_demo, pretplata, pretplata_do)").eq("user_id", session!.user.id);
      list = (again.data || []) as unknown as Clanstvo[];
    }
    setClanstva(list);
    let saved: string | null = null;
    try { saved = localStorage.getItem("podrum-vinarija"); } catch {}
    const pick = list.find((c) => c.vinarija_id === saved) || list[0];
    setVid(pick ? pick.vinarija_id : null);
  };

  useEffect(() => {
    if (session) sb.rpc("podrum_je_admin").then(({ data }) => setJeAdmin(data === true));
    if (session) loadClanstva();
    else { setClanstva(null); setVid(null); setData(null); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.user.id]);

  const odabrana = clanstva?.find((c) => c.vinarija_id === vid);
  const zakljucano = !!odabrana && !jeAdmin && !placeno(odabrana.podrum_vinarije);

  useEffect(() => {
    if (!vid || zakljucano) return;
    setData(null);
    try { localStorage.setItem("podrum-vinarija", vid); } catch {}
    loadData(vid).then(setData).catch(() => setErr("Ne mogu učitati podatke. Provjeri internet i osvježi stranicu."));
  }, [vid, zakljucano]);

  if (err) return <Center><p className="text-lg max-w-sm">{err}</p><button className="mt-4 underline" onClick={() => { setErr(null); location.reload(); }}>Nastavi</button></Center>;
  if (session === undefined) return <Center><Loading /></Center>;
  if (!session) {
    if (prikaz === "naslovna") return (
      <Landing jezik={jezik} setJezik={setJezik}
        onDemo={() => { try { localStorage.setItem("podrum-demo-token", DEMO_TOKEN); } catch {} setPrikaz("prijava"); window.scrollTo(0, 0); }}
        onPrijava={() => { try { localStorage.removeItem("podrum-demo-token"); } catch {} setPrikaz("prijava"); window.scrollTo(0, 0); }} />
    );
    return <Login key={String(prikaz) + jezik} jezik={jezik} onBack={() => { try { localStorage.removeItem("podrum-demo-token"); } catch {} setPrikaz("naslovna"); }} />;
  }
  if (clanstva === null) return <Center><Loading /></Center>;
  if (!vid) return <Onboarding onDone={(id) => { loadClanstva().then(() => setVid(id)); }} />;
  if (zakljucano && odabrana) return (
    <Pretplata
      v={{ id: vid, naziv: odabrana.podrum_vinarije?.naziv || "Vinarija", ...odabrana.podrum_vinarije }}
      email={session.user.email || ""}
      druge={clanstva.filter((c) => c.vinarija_id !== vid).map((c) => ({ id: c.vinarija_id, naziv: c.podrum_vinarije?.naziv || "Vinarija" }))}
      onSwitch={(id) => setVid(id)}
      onOtvoreno={() => loadClanstva().then(() => setVid(vid))}
    />
  );
  if (!data) return <Center><Loading text="Učitavam podrum…" /></Center>;
  return (
    <Store key={vid} vid={vid} userId={session.user.id} initial={data}>
      <Main
        email={session.user.email || ""}
        vinarije={clanstva.map((c) => ({ id: c.vinarija_id, naziv: c.podrum_vinarije?.naziv || "Vinarija" }))}
        onSwitch={(id) => setVid(id)}
        onNew={() => setVid(null)}
        onReload={(id) => loadClanstva().then(() => setVid(id))}
      />
    </Store>
  );
}

function Center({ children }: { children: React.ReactNode }) {
  return <div className="min-h-dvh grid place-items-center p-6 text-center"><div>{children}</div></div>;
}
function Loading({ text = "Učitavam…" }: { text?: string }) {
  return <div className="flex flex-col items-center gap-3 text-mute"><div className="w-10 h-10 rounded-full border-4 border-stone-200 border-t-wine animate-spin" />{text}</div>;
}

"use client";
import { useEffect, useRef, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { sb } from "@/lib/supabase";
import { loadData, Store } from "@/lib/store";
import type { Data } from "@/lib/types";
import Login from "@/components/Login";
import Landing from "@/components/Landing";
import { odabraniJezik, pocetniJezik, spremiJezik, T, type Jezik } from "@/lib/jezici";
import { postaviJezikApp, tr } from "@/lib/i18n";
import { PODRAZUMIJEVANO, spremiTrziste, spremljenoTrziste, trziste as profilTrzista, trzisteIzMreze, trzisteIzPoveznice, trzisteIzPreglednika, type Trziste } from "@/lib/trzista";
import { PREDLOSCI, predlozakPoTokenu } from "@/lib/predlosci";
import Onboarding from "@/components/Onboarding";
import Main from "@/components/Main";
import Pretplata from "@/components/Pretplata";
import { placeno } from "@/lib/pretplata";
import { jeMrezna, obrisiSnimke, spremiZadnjeg, ucitajSnimku, zaboraviZadnjeg, zadnji, type Zadnji } from "@/lib/offline";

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
  // Tržište: 1) izričito iz poveznice (?market=rs), 2) raniji ručni izbor, 3) nenametljiv prijedlog prema signalu države.
  const [trz, setTrz] = useState<Trziste>(PODRAZUMIJEVANO);
  const [prijedlog, setPrijedlog] = useState<Trziste | null>(null);
  const [pitajDrzavu, setPitajDrzavu] = useState(false);
  const [demoNema, setDemoNema] = useState<string | null>(null);
  const [otvaramDemo, setOtvaramDemo] = useState(false);
  // rad bez interneta: podaci su iz snimke na uređaju; bezPrijave = prijava se nije mogla osvježiti jer nema veze
  const [izSnimke, setIzSnimke] = useState(false);
  const [bezPrijave, setBezPrijave] = useState<Zadnji | null>(null);
  const cuvajSnimku = useRef(false);
  const nemaVeze = () => typeof navigator !== "undefined" && navigator.onLine === false;
  const odaberiTrziste = (k: Trziste) => {
    setTrz(k); spremiTrziste(k); setPrijedlog(null); setPitajDrzavu(false);
    // poveznica prati izbor, da se može kopirati i poslati
    try { const u = new URL(location.href); u.searchParams.set("market", k); history.replaceState(null, "", u.pathname + u.search + u.hash); } catch {}
  };

  useEffect(() => {
    try {
      const u = new URL(location.href);
      const d = u.searchParams.get("demo");
      if (d) { localStorage.setItem("podrum-demo-token", d); u.searchParams.delete("demo"); history.replaceState(null, "", u.pathname + u.search + u.hash); }
      if (d || u.searchParams.has("prijava") || localStorage.getItem("podrum-demo-token")) setPrikaz("prijava");
    } catch {}
    const izLinka = trzisteIzPoveznice(location.search), spremljeno = spremljenoTrziste();
    const pocetno = izLinka || spremljeno || PODRAZUMIJEVANO;
    setTrz(pocetno);
    if (!izLinka && !spremljeno) {
      trzisteIzMreze().then((m) => {
        const p = m || trzisteIzPreglednika();
        if (p) setPrijedlog(p); else setPitajDrzavu(true);
      });
    }
    // jezik: vlastiti izbor, pa jezik preglednika; jezik tržišta predlažemo samo kad je tržište izričito u poveznici
    const j = pocetniJezik(izLinka ? profilTrzista(izLinka)!.jezik : undefined); setJezikS(j); try { document.documentElement.lang = j; } catch {}
    const prijava = () => sb.auth.getSession().then(async ({ data, error }) => {
      if (data.session) { cuvajSnimku.current = false; setBezPrijave(null); setSession(data.session); return; }
      // prijava je istekla, a nema veze da se osvježi: otvori zadnju vinariju iz snimke, unosi idu u red na uređaju
      const z = zadnji();
      if (z && (nemaVeze() || jeMrezna(error?.message))) {
        const s = await ucitajSnimku(z.vid);
        if (s && s.userId === z.userId) { cuvajSnimku.current = true; setData(s.data); setBezPrijave(z); }
      }
      setSession(null);
    }).catch(() => setSession(null));
    prijava();
    const { data: sub } = sb.auth.onAuthStateChange((e, s) => {
      if (e === "SIGNED_OUT") { zaboraviZadnjeg(); obrisiSnimke(); setBezPrijave(null); }
      setSession(s);
    });
    window.addEventListener("online", prijava);
    if ("serviceWorker" in navigator && location.hostname !== "localhost") {
      // ljuska aplikacije ostaje na uređaju, pa se Podrum otvara i bez signala
      navigator.serviceWorker.register("/sw.js").then(() => navigator.serviceWorker.ready).then((reg) => {
        const urls = ["/", ...performance.getEntriesByType("resource").map((r) => r.name).filter((n) => n.startsWith(location.origin + "/_next/static/") || /fonts\.(googleapis|gstatic)\.com/.test(n))];
        reg.active?.postMessage({ spremi: urls });
      }).catch(() => {});
    }
    return () => { sub.subscription.unsubscribe(); window.removeEventListener("online", prijava); };
  }, []);

  const loadClanstva = async () => {
    const { data, error } = await sb.from("podrum_clanovi").select("vinarija_id, ime, podrum_vinarije(naziv, je_demo, pretplata, pretplata_do)").eq("user_id", session!.user.id);
    if (error) {
      const z = zadnji();
      if (z && z.userId === session!.user.id && (nemaVeze() || jeMrezna(error.message))) { setClanstva(z.clanstva); setVid(z.vid); return; }
      return setErr("Ne mogu učitati podatke. Provjeri internet i osvježi stranicu.");
    }
    let list = (data || []) as unknown as Clanstvo[];
    let demo: string | null = null;
    try { demo = localStorage.getItem("podrum-demo-token"); } catch {}
    if (demo) {
      const r = await sb.rpc("podrum_demo_kopija", { p_token: demo });
      try { localStorage.removeItem("podrum-demo-token"); } catch {}
      if (r.error) {
        // regionalni predložak još nije upisan u bazu: reci to jasno i ponudi zajednički demo
        const pr = predlozakPoTokenu(demo);
        if (pr && pr.kljuc !== "zajednicki" && /ne vrijedi/i.test(r.error.message)) { setDemoNema(pr.naziv); setClanstva(list); return; }
        setErr(r.error.message.replace(/^.*?ERROR:\s*/, "")); return;
      }
      try { localStorage.setItem("podrum-vinarija", r.data as string); } catch {}
      const again = await sb.from("podrum_clanovi").select("vinarija_id, ime, podrum_vinarije(naziv, je_demo, pretplata, pretplata_do)").eq("user_id", session!.user.id);
      list = (again.data || []) as unknown as Clanstvo[];
    }
    setClanstva(list);
    let saved: string | null = null;
    try { saved = localStorage.getItem("podrum-vinarija"); } catch {}
    // došao je s naslovnice gumbom „Kreni mjesečno/godišnje”: vodi ga na vinariju koja čeka plaćanje, a ako je nema, na otvaranje nove
    let plan: string | null = null;
    try { plan = localStorage.getItem("podrum-plan"); } catch {}
    if (plan && !demo) {
      const neplacena = list.find((c) => c.podrum_vinarije && !c.podrum_vinarije.je_demo && !placeno(c.podrum_vinarije));
      const prava = list.find((c) => c.podrum_vinarije && !c.podrum_vinarije.je_demo);
      if (neplacena) { setVid(neplacena.vinarija_id); return; }
      if (!prava) { setVid(null); return; }
      try { localStorage.removeItem("podrum-plan"); } catch {} // već ima plaćenu vinariju
    }
    const pick = list.find((c) => c.vinarija_id === saved) || list[0];
    setVid(pick ? pick.vinarija_id : null);
  };

  useEffect(() => {
    if (session) sb.rpc("podrum_je_admin").then(({ data }) => setJeAdmin(data === true));
    if (session) loadClanstva();
    else { setClanstva(null); setVid(null); if (!cuvajSnimku.current) setData(null); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.user.id]);

  const gost = !!session?.user.is_anonymous;
  /** Iz dema na kupnju: gost nema e-mail, pa se odjavljuje i ide na tri koraka (e-mail, naziv vinarije, plaćanje). */
  const kupi = (plan: "mjesecno" | "godisnje") => {
    try { localStorage.setItem("podrum-plan", plan); localStorage.removeItem("podrum-demo-token"); localStorage.removeItem("podrum-vinarija"); } catch {}
    setPrikaz("prijava"); sb.auth.signOut(); window.scrollTo(0, 0);
  };
  const izadjiIzDema = () => { try { localStorage.removeItem("podrum-vinarija"); } catch {} setPrikaz("naslovna"); sb.auth.signOut(); };
  // gost koji je ostao bez demo vinarije ne ide na otvaranje prave vinarije (nema e-mail), nego natrag na naslovnicu
  useEffect(() => {
    if (gost && clanstva !== null && !vid && !demoNema) izadjiIzDema();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gost, clanstva, vid, demoNema]);
  const odabrana = clanstva?.find((c) => c.vinarija_id === vid);
  const zakljucano = !!odabrana && !jeAdmin && !placeno(odabrana.podrum_vinarije);

  useEffect(() => {
    if (!vid || zakljucano) return;
    setData(null);
    try { localStorage.setItem("podrum-vinarija", vid); } catch {}
    loadData(vid).then((d) => {
      setIzSnimke(false); setData(d);
      if (session && clanstva) spremiZadnjeg({ userId: session.user.id, email: session.user.email || "", vid, clanstva });
    }).catch(async () => {
      const s = await ucitajSnimku(vid);
      if (s && s.userId === session?.user.id) { setIzSnimke(true); setData(s.data); }
      else setErr("Ne mogu učitati podatke. Provjeri internet i osvježi stranicu.");
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vid, zakljucano]);

  // iza prijave vrijedi samo jezik koji je korisnik sam odabrao; inače hrvatski (postojeći korisnici ne mijenjaju jezik zbog preglednika)
  const jezikA: Jezik = session ? (odabraniJezik() || "hr") : jezik;
  postaviJezikApp(jezikA);
  if (demoNema && session) return (
    <Center>
      <h1 className="text-2xl font-bold mb-2">{T[jezik].demoNema.naslov}</h1>
      <p className="text-lg max-w-md mx-auto mb-5">{T[jezik].demoNema.tekst(demoNema)}</p>
      <div className="flex flex-wrap gap-3 justify-center">
        <button className="rounded-xl bg-wine text-white font-semibold px-5 min-h-12" onClick={() => { try { localStorage.setItem("podrum-demo-token", PREDLOSCI.zajednicki.token); } catch {} setDemoNema(null); setClanstva(null); loadClanstva(); }}>{T[jezik].demoNema.zajednicki}</button>
        <button className="rounded-xl border border-line font-semibold px-5 min-h-12" onClick={() => { setDemoNema(null); sb.auth.signOut(); }}>{T[jezik].demoNema.natrag}</button>
      </div>
    </Center>
  );
  if (err) return <Center><p className="text-lg max-w-sm">{err}</p><button className="mt-4 underline" onClick={() => { setErr(null); location.reload(); }}>Nastavi</button></Center>;
  if (session === undefined) return <Center><Loading /></Center>;
  if (!session && bezPrijave && data) return (
    <Store key={"snimka-" + bezPrijave.vid} vid={bezPrijave.vid} userId={bezPrijave.userId} initial={data} bezVeze>
      <Main jezik={odabraniJezik() || "hr"} setJezik={setJezik} email={bezPrijave.email}
        vinarije={[{ id: bezPrijave.vid, naziv: data.vinarija.naziv }]} onSwitch={() => {}} onNew={() => {}} onReload={() => {}} />
    </Store>
  );
  if (!session) {
    if (otvaramDemo) return <Center><Loading text={tr("Otvaram demo…")} /></Center>;
    if (prikaz === "naslovna") return (
      <Landing jezik={jezik} setJezik={setJezik} trziste={trz} setTrziste={odaberiTrziste}
        prijedlog={prijedlog} odbaciPrijedlog={() => { setPrijedlog(null); spremiTrziste(trz); }} pitajDrzavu={pitajDrzavu}
        onDemo={async () => {
          spremiJezik(jezik); spremiTrziste(trz);
          try { localStorage.removeItem("podrum-plan"); localStorage.setItem("podrum-demo-token", PREDLOSCI[profilTrzista(trz)!.predlozak].token); } catch {}
          window.scrollTo(0, 0);
          // demo se otvara odmah, kao gost, bez e-maila. Ako gostujuća prijava nije uključena u Supabaseu, ostaje prijava kodom na e-mail.
          setOtvaramDemo(true);
          const r = await sb.auth.signInAnonymously({ options: { data: { app: "podrum", gost: true } } });
          setOtvaramDemo(false);
          if (r.error) setPrikaz("prijava");
        }}
        onPlan={(plan) => { spremiJezik(jezik); try { localStorage.removeItem("podrum-demo-token"); localStorage.setItem("podrum-plan", plan); } catch {} setPrikaz("prijava"); window.scrollTo(0, 0); }}
        onPrijava={() => { spremiJezik(jezik); try { localStorage.removeItem("podrum-plan"); localStorage.removeItem("podrum-demo-token"); } catch {} setPrikaz("prijava"); window.scrollTo(0, 0); }} />
    );
    return <Login key={String(prikaz) + jezik} jezik={jezik} onBack={() => { try { localStorage.removeItem("podrum-demo-token"); } catch {} setPrikaz("naslovna"); }} />;
  }
  if (clanstva === null) return <Center><Loading /></Center>;
  if (!vid && gost) return <Center><Loading /></Center>; // gost bez dema: efekt ispod ga vraća na naslovnicu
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
    <Store key={vid} vid={vid} userId={session.user.id} initial={data} bezVeze={izSnimke}>
      <Main
        jezik={jezikA} setJezik={setJezik} gost={gost} onKupi={kupi} onIzlaz={izadjiIzDema}
        email={session.user.email || ""}
        vinarije={clanstva.map((c) => ({ id: c.vinarija_id, naziv: c.podrum_vinarije?.naziv || "Vinarija" }))}
        onSwitch={(id) => setVid(id)}
        onNew={() => (gost ? izadjiIzDema() : setVid(null))}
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

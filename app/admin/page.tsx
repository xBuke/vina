"use client";
import { useEffect, useMemo, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { sb } from "@/lib/supabase";
import Login from "@/components/Login";

type Clan = { ime: string; uloga: string; email: string; user_id: string; zadnja_prijava: string | null; od: string };
type Dog = { kada: string; izvor: string; status: string | null; plan: string | null; do: string | null; napomena: string | null; vinarija_id?: string; naziv?: string; customer?: string };
type V = {
  id: string; naziv: string; kod: string; created_at: string; je_demo: boolean; kopija_od: string | null;
  pretplata: string; pretplata_do: string | null; plan: string | null; stripe_customer: string | null; stripe_subscription: string | null; placeno: boolean;
  vlasnik: string | null; podaci: any; clanovi: Clan[]; posuda: number; litara: number; vina: number; parcela: number; na_karti: number; berba_kg: number;
  upisa: number; upisa_7: number; zadnji_upis: string | null; boca: number; zadataka: number; etiketa: number; dogadaji: Dog[];
};
type K = { id: string; email: string; created_at: string; zadnja_prijava: string | null; potvrden: boolean; vinarije: { id: string; naziv: string; je_demo: boolean }[] };
type P = { vinarije: V[]; korisnici: K[]; dogadaji: Dog[]; sada: string };

const n = (x: number, d = 0) => Number(x || 0).toLocaleString("hr-HR", { maximumFractionDigits: d, minimumFractionDigits: d });
const dt = (s: string | null | undefined) => (s ? new Date(s).toLocaleDateString("hr-HR", { day: "numeric", month: "numeric", year: "numeric" }) : "–");
const dtv = (s: string | null | undefined) => (s ? new Date(s).toLocaleString("hr-HR", { day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" }) : "–");
const prije = (s: string | null | undefined) => {
  if (!s) return "nikad";
  const m = (Date.now() - new Date(s).getTime()) / 60000;
  if (m < 60) return `prije ${Math.max(1, Math.round(m))} min`;
  if (m < 1440) return `prije ${Math.round(m / 60)} h`;
  const d = Math.round(m / 1440);
  return d === 1 ? "jučer" : `prije ${d} dana`;
};
const STATUS: Record<string, [string, string]> = {
  aktivna: ["Plaća", "bg-emerald-100 text-emerald-900"],
  ceka: ["Čeka plaćanje", "bg-amber-100 text-amber-900"],
  istekla: ["Istekla", "bg-red-100 text-red-900"],
  besplatno: ["Besplatno", "bg-sky-100 text-sky-900"],
  demo: ["Demo", "bg-stone-100 text-stone-700"],
};
const status = (v: V) => (v.je_demo ? "demo" : v.pretplata === "aktivna" && !v.placeno ? "istekla" : v.pretplata);
const Pill = ({ s }: { s: string }) => <span className={`inline-block rounded-md px-2 py-0.5 text-[12.5px] font-semibold whitespace-nowrap ${STATUS[s]?.[1] || "bg-stone-100"}`}>{STATUS[s]?.[0] || s}</span>;

export default function Admin() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [p, setP] = useState<P | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [tab, setTab] = useState<"vinarije" | "demo" | "korisnici" | "dogadaji">("vinarije");
  const [filt, setFilt] = useState("sve");
  const [q, setQ] = useState("");
  const [otv, setOtv] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    sb.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: s } = sb.auth.onAuthStateChange((_e, x) => setSession(x));
    return () => s.subscription.unsubscribe();
  }, []);
  const ucitaj = async () => {
    const { data, error } = await sb.rpc("podrum_admin_pregled");
    if (error) setErr(error.message.includes("pristup") ? "Nemaš pristup administraciji." : "Ne mogu učitati podatke.");
    else { setErr(null); setP(data as P); }
  };
  useEffect(() => { if (session) ucitaj(); }, [session?.user.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const akcija = async (id: string, a: string, dana?: number) => {
    setBusy(true);
    const { error } = await sb.rpc("podrum_admin_akcija", { p_vinarija: id, p_akcija: a, p_dana: dana ?? null });
    setBusy(false);
    if (error) alert(error.message.replace(/^.*?ERROR:\s*/, ""));
    await ucitaj();
  };

  const prave = useMemo(() => (p?.vinarije || []).filter((v) => !v.je_demo), [p]);
  const demo = useMemo(() => (p?.vinarije || []).filter((v) => v.je_demo && v.kopija_od), [p]);
  const stat = useMemo(() => {
    const placaju = prave.filter((v) => v.pretplata === "aktivna" && v.placeno);
    const mrr = placaju.reduce((s, v) => s + (v.plan === "godisnje" ? 499 / 12 : 49), 0);
    const tjedan = Date.now() - 7 * 864e5;
    return {
      placaju: placaju.length, mj: placaju.filter((v) => v.plan !== "godisnje").length, god: placaju.filter((v) => v.plan === "godisnje").length,
      ceka: prave.filter((v) => v.pretplata === "ceka").length, istekle: prave.filter((v) => status(v) === "istekla").length, besplatne: prave.filter((v) => v.pretplata === "besplatno").length,
      mrr, arr: mrr * 12,
      korisnika: p?.korisnici.length || 0, noviKor: (p?.korisnici || []).filter((k) => new Date(k.created_at).getTime() > tjedan).length,
      aktivniKor: (p?.korisnici || []).filter((k) => k.zadnja_prijava && new Date(k.zadnja_prijava).getTime() > tjedan).length,
      demoKopija: demo.length, demoAktivnih: demo.filter((v) => v.upisa_7 > 0).length,
      konverzija: demo.length ? (placaju.length / demo.length) * 100 : 0,
    };
  }, [prave, demo, p]);

  // registracije zadnjih 30 dana
  const graf = useMemo(() => {
    const dani = Array.from({ length: 30 }, (_, i) => { const d = new Date(Date.now() - (29 - i) * 864e5); return d.toISOString().slice(0, 10); });
    const kor = new Map<string, number>(), vin = new Map<string, number>(), dem = new Map<string, number>();
    (p?.korisnici || []).forEach((k) => { const d = k.created_at.slice(0, 10); kor.set(d, (kor.get(d) || 0) + 1); });
    prave.forEach((v) => { const d = v.created_at.slice(0, 10); vin.set(d, (vin.get(d) || 0) + 1); });
    demo.forEach((v) => { const d = v.created_at.slice(0, 10); dem.set(d, (dem.get(d) || 0) + 1); });
    return dani.map((d) => ({ d, k: kor.get(d) || 0, v: vin.get(d) || 0, dm: dem.get(d) || 0 }));
  }, [p, prave, demo]);

  if (session === undefined) return <Centar>Učitavam…</Centar>;
  if (!session) return <Login />;
  if (err) return <Centar><p className="text-lg mb-3">{err}</p><p className="text-mute mb-4">Prijavljen si kao {session.user.email}.</p><button className="underline" onClick={() => sb.auth.signOut()}>Odjava</button></Centar>;
  if (!p) return <Centar>Učitavam…</Centar>;

  const lista = (tab === "demo" ? demo : prave)
    .filter((v) => filt === "sve" || status(v) === filt)
    .filter((v) => !q || `${v.naziv} ${v.vlasnik} ${v.clanovi.map((c) => c.email + " " + c.ime).join(" ")} ${v.kod} ${v.podaci?.mibpg || ""} ${v.podaci?.oib || ""}`.toLowerCase().includes(q.toLowerCase()));
  const o = p.vinarije.find((v) => v.id === otv);
  const maxG = Math.max(1, ...graf.map((g) => g.k + g.dm));

  return (
    <div className="min-h-dvh bg-[#f6f3ef]">
      <header className="bg-white border-b border-line sticky top-0 z-20">
        <div className="max-w-[1400px] mx-auto px-4 md:px-8 h-16 flex items-center gap-3">
          <img src="/icon.svg" alt="" className="w-8 h-8 rounded-lg" />
          <div className="flex-1"><b className="text-lg">Podrum</b> <span className="text-mute">· administracija</span></div>
          <button onClick={ucitaj} className="rounded-lg border border-line px-3 h-9 font-semibold text-[14px]">Osvježi</button>
          <a href="/" className="rounded-lg border border-line px-3 h-9 font-semibold text-[14px] grid place-items-center">Aplikacija</a>
          <span className="hidden md:inline text-mute text-[14px]">{session.user.email}</span>
        </div>
      </header>

      <main className="max-w-[1400px] mx-auto px-4 md:px-8 py-6">
        <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-8 gap-3 mb-6">
          <Kpi l="Prihod mjesečno (MRR)" v={`${n(stat.mrr, 2)} €`} s={`${n(stat.arr, 0)} € godišnje`} jak />
          <Kpi l="Plaćaju" v={n(stat.placaju)} s={`${stat.mj} mj. · ${stat.god} god.`} />
          <Kpi l="Čekaju plaćanje" v={n(stat.ceka)} s="napravili vinariju" ton={stat.ceka ? "amber" : undefined} />
          <Kpi l="Istekle" v={n(stat.istekle)} s="zaključane" ton={stat.istekle ? "red" : undefined} />
          <Kpi l="Besplatne" v={n(stat.besplatne)} s="dao si pristup" />
          <Kpi l="Korisnika" v={n(stat.korisnika)} s={`+${stat.noviKor} ovaj tjedan`} />
          <Kpi l="Aktivni (7 dana)" v={n(stat.aktivniKor)} s="prijavili se" />
          <Kpi l="Demo kopija" v={n(stat.demoKopija)} s={`${stat.demoAktivnih} isprobavaju · konv. ${n(stat.konverzija, 0)} %`} />
        </div>

        <section className="rounded-2xl bg-white border border-line p-4 md:p-5 mb-6">
          <div className="flex flex-wrap items-center gap-4 mb-3">
            <b className="flex-1">Zadnjih 30 dana</b>
            <span className="flex items-center gap-1.5 text-[13px]"><span className="w-3 h-3 rounded-sm bg-[#7d1631]" />novi korisnici</span>
            <span className="flex items-center gap-1.5 text-[13px]"><span className="w-3 h-3 rounded-sm bg-[#d8b4a0]" />otvorili demo</span>
            <span className="flex items-center gap-1.5 text-[13px]"><span className="w-3 h-3 rounded-full bg-emerald-600" />nova prava vinarija</span>
          </div>
          <div className="flex items-end gap-[3px] h-32">
            {graf.map((g) => (
              <div key={g.d} className="flex-1 flex flex-col justify-end items-center gap-[2px] h-full group relative" title={`${dt(g.d)}: ${g.k} korisnika, ${g.dm} demo, ${g.v} vinarija`}>
                {g.v > 0 && <span className="w-2 h-2 rounded-full bg-emerald-600 mb-0.5" />}
                <div className="w-full rounded-t bg-[#d8b4a0]" style={{ height: `${(g.dm / maxG) * 100}%` }} />
                <div className="w-full rounded-t bg-[#7d1631]" style={{ height: `${(g.k / maxG) * 100}%` }} />
              </div>
            ))}
          </div>
          <div className="flex justify-between text-[12px] text-mute mt-1"><span>{dt(graf[0].d)}</span><span>danas</span></div>
        </section>

        <div className="flex flex-wrap items-center gap-2 mb-3">
          <div className="flex gap-1 rounded-xl bg-stone-200/70 p-1">
            {([["vinarije", `Vinarije (${prave.length})`], ["demo", `Demo kopije (${demo.length})`], ["korisnici", `Korisnici (${p.korisnici.length})`], ["dogadaji", "Uplate i promjene"]] as const).map(([k, l]) => (
              <button key={k} onClick={() => { setTab(k); setFilt("sve"); }} className={`px-3.5 h-9 rounded-lg text-[14px] font-semibold ${tab === k ? "bg-white shadow-sm" : "text-mute"}`}>{l}</button>
            ))}
          </div>
          {tab === "vinarije" && (
            <select value={filt} onChange={(e) => setFilt(e.target.value)} className="rounded-lg border border-line h-10 px-2 bg-white">
              <option value="sve">Svi statusi</option><option value="aktivna">Plaćaju</option><option value="ceka">Čekaju plaćanje</option><option value="istekla">Istekle</option><option value="besplatno">Besplatne</option>
            </select>
          )}
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Traži naziv, e-mail, kod, MIBPG, OIB…" className="flex-1 min-w-[220px] rounded-lg border border-line h-10 px-3 bg-white" />
        </div>

        {(tab === "vinarije" || tab === "demo") && (
          <div className="rounded-2xl bg-white border border-line overflow-x-auto">
            <table className="w-full text-[14px] min-w-[1000px]">
              <thead><tr className="text-left text-mute text-[12.5px] border-b border-line">
                <th className="px-4 py-2.5 font-semibold">Vinarija</th><th className="font-semibold">Status</th><th className="font-semibold">Plan / naplata</th><th className="font-semibold">Otvorena</th>
                <th className="font-semibold">Ljudi</th><th className="font-semibold text-right">Posuda</th><th className="font-semibold text-right">Litara</th><th className="font-semibold text-right">Tabli</th><th className="font-semibold text-right">Upisa</th><th className="font-semibold pl-6 pr-4">Zadnji upis</th>
              </tr></thead>
              <tbody>
                {lista.map((v) => (
                  <tr key={v.id} onClick={() => setOtv(v.id)} className="border-b border-line last:border-0 hover:bg-stone-50 cursor-pointer">
                    <td className="px-4 py-2.5"><b className="block">{v.naziv}</b><span className="text-mute text-[12.5px]">{v.vlasnik || v.clanovi[0]?.email || "–"}</span></td>
                    <td><Pill s={status(v)} /></td>
                    <td>{v.je_demo ? "–" : v.plan ? <>{v.plan === "godisnje" ? "499 €/god" : "49 €/mj"}<span className="block text-mute text-[12.5px]">{v.pretplata_do ? `do ${dt(v.pretplata_do)}` : ""}</span></> : <span className="text-mute">–</span>}</td>
                    <td className="whitespace-nowrap">{dt(v.created_at)}<span className="block text-mute text-[12.5px]">{prije(v.created_at)}</span></td>
                    <td>{v.clanovi.length}</td>
                    <td className="text-right tabular">{n(v.posuda)}</td>
                    <td className="text-right tabular">{n(v.litara)}</td>
                    <td className="text-right tabular">{n(v.parcela)}{v.na_karti ? <span className="text-mute"> ({v.na_karti})</span> : ""}</td>
                    <td className="text-right tabular">{n(v.upisa)}{v.upisa_7 ? <span className="text-emerald-700"> +{v.upisa_7}</span> : ""}</td>
                    <td className="pl-6 pr-4 whitespace-nowrap">{prije(v.zadnji_upis)}</td>
                  </tr>
                ))}
                {!lista.length && <tr><td colSpan={10} className="px-4 py-8 text-center text-mute">Ništa za prikaz.</td></tr>}
              </tbody>
            </table>
          </div>
        )}

        {tab === "korisnici" && (
          <div className="rounded-2xl bg-white border border-line overflow-x-auto">
            <table className="w-full text-[14px] min-w-[800px]">
              <thead><tr className="text-left text-mute text-[12.5px] border-b border-line"><th className="px-4 py-2.5 font-semibold">E-mail</th><th className="font-semibold">Registriran</th><th className="font-semibold">Zadnja prijava</th><th className="font-semibold pr-4">Vinarije</th></tr></thead>
              <tbody>
                {p.korisnici.filter((k) => !q || `${k.email} ${k.vinarije.map((v) => v.naziv).join(" ")}`.toLowerCase().includes(q.toLowerCase())).map((k) => (
                  <tr key={k.id} className="border-b border-line last:border-0">
                    <td className="px-4 py-2.5"><b>{k.email}</b>{!k.potvrden && <span className="ml-2 text-[12px] text-amber-800">nije potvrdio mail</span>}</td>
                    <td className="whitespace-nowrap">{dtv(k.created_at)}</td>
                    <td className="whitespace-nowrap">{prije(k.zadnja_prijava)}</td>
                    <td className="pr-4">{k.vinarije.length ? k.vinarije.map((v, i) => <span key={v.id}>{i ? ", " : ""}<button className="underline" onClick={() => setOtv(v.id)}>{v.naziv}</button>{v.je_demo ? <span className="text-mute"> (demo)</span> : ""}</span>) : <span className="text-mute">još nema vinariju</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === "dogadaji" && (
          <div className="rounded-2xl bg-white border border-line overflow-x-auto">
            <table className="w-full text-[14px] min-w-[800px]">
              <thead><tr className="text-left text-mute text-[12.5px] border-b border-line"><th className="px-4 py-2.5 font-semibold">Kada</th><th className="font-semibold">Vinarija</th><th className="font-semibold">Izvor</th><th className="font-semibold">Status</th><th className="font-semibold">Plan</th><th className="font-semibold">Plaćeno do</th><th className="font-semibold pr-4">Napomena</th></tr></thead>
              <tbody>
                {p.dogadaji.map((d, i) => (
                  <tr key={i} className="border-b border-line last:border-0">
                    <td className="px-4 py-2.5 whitespace-nowrap">{dtv(d.kada)}</td>
                    <td>{d.vinarija_id ? <button className="underline" onClick={() => setOtv(d.vinarija_id!)}>{d.naziv}</button> : <span className="text-mute">nepoznata</span>}</td>
                    <td>{d.izvor === "stripe" ? "Stripe" : "Ti (admin)"}</td>
                    <td>{d.status || "–"}</td><td>{d.plan || "–"}</td><td>{dt(d.do)}</td><td className="pr-4 text-mute">{d.napomena || ""}</td>
                  </tr>
                ))}
                {!p.dogadaji.length && <tr><td colSpan={7} className="px-4 py-8 text-center text-mute">Još nema uplata ni promjena.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </main>

      {o && (
        <div className="fixed inset-0 z-40 flex justify-end" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-stone-900/40" onClick={() => setOtv(null)} />
          <div className="relative w-full max-w-xl h-full bg-white overflow-y-auto shadow-2xl">
            <div className="sticky top-0 bg-white border-b border-line px-5 py-3 flex items-center gap-3">
              <div className="flex-1 min-w-0"><b className="text-lg block truncate">{o.naziv}</b><span className="text-mute text-[13px]">kod {o.kod} · otvorena {dtv(o.created_at)}</span></div>
              <Pill s={status(o)} />
              <button onClick={() => setOtv(null)} className="w-9 h-9 rounded-full hover:bg-stone-100" aria-label="Zatvori">✕</button>
            </div>
            <div className="p-5 space-y-5">
              {!o.je_demo && (
                <div className="rounded-2xl bg-panel p-4">
                  <div className="font-bold mb-1">Pretplata</div>
                  <p className="text-[14.5px] mb-3">{o.plan ? (o.plan === "godisnje" ? "Godišnja, 499 €" : "Mjesečna, 49 €") : "Plan nije odabran"}{o.pretplata_do ? ` · plaćeno do ${dt(o.pretplata_do)}` : ""}{o.stripe_customer ? <> · <a className="underline" href={`https://dashboard.stripe.com/customers/${o.stripe_customer}`} target="_blank" rel="noopener">Stripe kupac</a></> : ""}</p>
                  <div className="flex flex-wrap gap-2">
                    <Akc d={busy} onClick={() => confirm(`Dati ${o.naziv} besplatan pristup?`) && akcija(o.id, "besplatno")}>Besplatan pristup</Akc>
                    <Akc d={busy} onClick={() => { const x = prompt("Za koliko dana produžiti pristup?", "30"); if (x) akcija(o.id, "produzi", Number(x)); }}>Produži za…</Akc>
                    <Akc d={busy} onClick={() => confirm(`Zaključati ${o.naziv}? Neće moći ući dok ne plate.`) && akcija(o.id, "zakljucaj")}>Zaključaj</Akc>
                    {o.pretplata !== "ceka" && <Akc d={busy} onClick={() => confirm("Vratiti na 'čeka plaćanje'?") && akcija(o.id, "na_cekanje")}>Vrati na čekanje</Akc>}
                  </div>
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                {o.clanovi.some((c) => c.user_id === session.user.id)
                  ? <>
                      <a href="/" onClick={() => { try { localStorage.setItem("podrum-vinarija", o.id); } catch { /* */ } }} className="rounded-xl bg-[#7d1631] text-white px-4 h-11 font-semibold grid place-items-center">Otvori vinariju</a>
                      {o.clanovi.find((c) => c.user_id === session.user.id)?.uloga === "podrska" && <Akc d={busy} onClick={() => akcija(o.id, "izadi")}>Izađi iz vinarije</Akc>}
                    </>
                  : <Akc d={busy} onClick={() => confirm(`Ući u ${o.naziv} kao podrška? Vidjet ćeš i mijenjati njihove podatke (npr. za unos umjesto njih). Oni će te vidjeti među članovima.`) && akcija(o.id, "udi")}>Uđi kao podrška (unos podataka)</Akc>}
              </div>

              <div className="grid grid-cols-3 gap-2">
                {([["Posuda", o.posuda], ["Litara", o.litara], ["Vina", o.vina], ["Tabli", o.parcela], ["Na karti", o.na_karti], ["Berba kg", o.berba_kg], ["Upisa", o.upisa], ["Boca", o.boca], ["Zadataka", o.zadataka]] as [string, number][]).map(([l, x]) => (
                  <div key={l} className="rounded-xl border border-line px-3 py-2"><div className="font-bold text-[18px] tabular">{n(x)}</div><div className="text-mute text-[12.5px]">{l}</div></div>
                ))}
              </div>

              {(o.podaci?.mibpg || o.podaci?.oib || o.podaci?.adresa) && (
                <div><div className="font-bold mb-1">Podaci o PG-u</div><p className="text-[14px]">{[o.podaci?.naziv_pg, o.podaci?.adresa, o.podaci?.mibpg && `MIBPG ${o.podaci.mibpg}`, o.podaci?.oib && `OIB ${o.podaci.oib}`].filter(Boolean).join(" · ")}</p></div>
              )}

              <div>
                <div className="font-bold mb-1">Ljudi ({o.clanovi.length})</div>
                <ul className="text-[14px] divide-y divide-line">
                  {o.clanovi.map((c) => <li key={c.user_id} className="py-2 flex gap-2"><span className="flex-1 min-w-0"><b>{c.ime}</b> <span className="text-mute">{c.email}</span>{c.uloga !== "clan" ? <span className="text-mute"> · {c.uloga}</span> : ""}</span><span className="text-mute whitespace-nowrap">{prije(c.zadnja_prijava)}</span></li>)}
                </ul>
              </div>

              <div>
                <div className="font-bold mb-1">Uplate i promjene</div>
                {o.dogadaji.length ? (
                  <ul className="text-[14px] divide-y divide-line">
                    {o.dogadaji.map((d, i) => <li key={i} className="py-2 flex gap-2"><span className="w-28 text-mute shrink-0">{dtv(d.kada)}</span><span className="flex-1">{d.izvor === "stripe" ? "Stripe" : "Ti"}: {d.status || ""} {d.plan || ""} {d.do ? `do ${dt(d.do)}` : ""} <span className="text-mute">{d.napomena || ""}</span></span></li>)}
                  </ul>
                ) : <p className="text-mute text-[14px]">Još ništa.</p>}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Kpi({ l, v, s, jak, ton }: { l: string; v: string; s?: string; jak?: boolean; ton?: "amber" | "red" }) {
  return (
    <div className={`rounded-2xl p-4 border ${jak ? "bg-[#7d1631] text-white border-transparent" : ton === "amber" ? "bg-amber-50 border-amber-200" : ton === "red" ? "bg-red-50 border-red-200" : "bg-white border-line"}`}>
      <div className={`text-[12.5px] font-semibold mb-1 ${jak ? "text-white/80" : "text-mute"}`}>{l}</div>
      <div className="font-cond font-bold text-[26px] leading-none tabular">{v}</div>
      {s && <div className={`text-[12px] mt-1 ${jak ? "text-white/80" : "text-mute"}`}>{s}</div>}
    </div>
  );
}
function Akc({ children, onClick, d }: { children: React.ReactNode; onClick: () => void; d?: boolean }) {
  return <button disabled={d} onClick={onClick} className="rounded-xl border border-line bg-white px-3.5 h-10 font-semibold text-[14px] hover:bg-stone-50 disabled:opacity-50">{children}</button>;
}
function Centar({ children }: { children: React.ReactNode }) {
  return <div className="min-h-dvh grid place-items-center p-6 text-center"><div>{children}</div></div>;
}

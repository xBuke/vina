"use client";
import { tr } from "@/lib/i18n";
import { useEffect, useState } from "react";
import { sb } from "@/lib/supabase";
import { useStore } from "@/lib/store";
import { num, parseNum } from "@/lib/format";
import { Btn, Field, Input, Notice, Select } from "./ui";
import QRCode from "qrcode";
import { portal } from "@/lib/pretplata";

function Box({ title, help, children }: { title: string; help?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-line p-4 mb-4">
      <h2 className="text-xl font-bold mb-1">{title}</h2>
      {help && <p className="text-mute mb-3">{help}</p>}
      {children}
    </section>
  );
}

export default function Postavke({ email, vinarije, onSwitch, onNew, onSlozi }: { email: string; vinarije: { id: string; naziv: string }[]; onSwitch: (id: string) => void; onNew: () => void; onSlozi: () => void }) {
  const { data, userId, reload, setToast, open } = useStore();
  const me = data.clanovi.find((c) => c.user_id === userId);
  const [ime, setIme] = useState(me?.ime || "");
  const [naziv, setNaziv] = useState(data.vinarija.naziv);
  const [novaP, setNovaP] = useState("");
  const [novoS, setNovoS] = useState("");
  const [copied, setCopied] = useState(false);
  const [tabla, setTabla] = useState({ oznaka: "", sorta: "", ha: "", loze: "" });

  const run = async (p: PromiseLike<{ error: any }>, ok: string) => {
    const { error } = await p;
    if (error) setToast({ text: tr("Ne mogu spremiti. Pokušaj ponovo."), error: true });
    else { await reload(); setToast({ text: ok }); }
  };
  const poruka = `Pridruži se našem podrumu: otvori ${typeof window !== "undefined" ? window.location.origin : "podrum.mangai.hr"}, prijavi se svojim e-mailom i upiši kod ${data.vinarija.kod}`;
  const copy = async () => { try { await navigator.clipboard.writeText(poruka); setCopied(true); setTimeout(() => setCopied(false), 2500); } catch { setCopied(false); } };
  const pros = data.prostorije.filter((r) => r.aktivna);
  const move = async (i: number, d: number) => {
    const a = pros[i], b = pros[i + d];
    if (!a || !b) return;
    await sb.from("podrum_prostorije").update({ redoslijed: b.redoslijed }).eq("id", a.id);
    await sb.from("podrum_prostorije").update({ redoslijed: a.redoslijed }).eq("id", b.id);
    await reload();
  };

  return (
    <div className="max-w-3xl">
      

      {data.vinarija.je_demo && !data.vinarija.kopija_od && <DemoLink />}
      <AdminLink />

      {!data.vinarija.je_demo && (
        <Box title={tr("Pretplata")}>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex-1 min-w-[200px]">
              {data.vinarija.pretplata === "besplatno" ? <p>{tr("Besplatan pristup.")}</p> : (
                <p className="text-[16px]">
                  <b>{data.vinarija.plan === "godisnje" ? tr("Godišnja, 499 €") : data.vinarija.plan === "mjesecno" ? tr("Mjesečna, 49 €") : tr("Aktivna")}</b>
                  {data.vinarija.pretplata_do ? <span className="text-mute">{" "}{tr("· sljedeća naplata oko")}{" "}{new Date(data.vinarija.pretplata_do).toLocaleDateString("hr-HR")}</span> : null}
                </p>
              )}
              <p className="text-mute text-[14px]">{tr("Kartica, računi, promjena plana i otkaz u Stripeovom portalu. Prijava je e-mailom kojim si platio.")}</p>
            </div>
            {data.vinarija.pretplata !== "besplatno" && <a href={portal(email)} target="_blank" rel="noopener" className="inline-flex items-center rounded-xl border border-line px-4 h-11 font-semibold hover:bg-stone-50">{tr("Upravljaj pretplatom")}</a>}
          </div>
        </Box>
      )}

      <Box title={tr("Pozovi ljude")} help={tr("Enolog, podrumar ili bilo tko iz vinarije: pošalji im ovaj kod. Svatko se prijavljuje svojim e-mailom.")}>
        <div className="rounded-xl bg-panel p-4 text-center mb-3">
          <div className="text-sm text-mute">{tr("Kod vinarije")}</div>
          <div className="font-cond font-bold text-[40px] tracking-[0.2em]">{data.vinarija.kod}</div>
        </div>
        <Btn className="w-full mb-4" onClick={copy}>{copied ? tr("Kopirano, zalijepi u poruku") : tr("Kopiraj poruku s uputom")}</Btn>
        <div className="font-semibold mb-1">{tr("Tko ima pristup")}</div>
        <ul className="divide-y divide-line">{data.clanovi.map((c) => <li key={c.user_id} className="py-2">{c.ime}{c.user_id === userId ? " (ti)" : ""} <span className="text-mute text-sm">{c.uloga === "vlasnik" ? "· otvorio vinariju" : ""}</span></li>)}</ul>
      </Box>

      {/* Senzori su zasad sakriveni: još nije odlučeno kako će se spajati. Kod (SenzoriBox) i funkcije u bazi ostaju. */}
      <QrSveBox />

      <Box title={tr("Moje ime")} help={`Prijavljen si kao ${email}. Ime se prikazuje uz svaki tvoj unos.`}>
        <div className="grid grid-cols-[1fr_auto] gap-2"><Input value={ime} onChange={(e) => setIme(e.target.value)} aria-label={tr("Moje ime")} />
          <Btn onClick={() => ime.trim() && run(sb.from("podrum_clanovi").update({ ime: ime.trim() }).eq("vinarija_id", data.vinarija.id).eq("user_id", userId), "Ime je spremljeno.")}>{tr("Spremi")}</Btn></div>
      </Box>

      <Box title={tr("Prostorije i posude")} help={tr("Prostorije su dijelovi podruma. Redoslijed ovdje je redoslijed na planu.")}>
        <ul className="divide-y divide-line mb-3">
          {pros.map((r, i) => {
            const n = data.posude.filter((p) => p.aktivna && p.prostorija_id === r.id);
            return (
              <li key={r.id} className="py-2 grid grid-cols-[1fr_auto] gap-2 items-center">
                <Input defaultValue={r.naziv} aria-label={tr("Naziv prostorije")} onBlur={(e) => e.target.value.trim() && e.target.value !== r.naziv && run(sb.from("podrum_prostorije").update({ naziv: e.target.value.trim() }).eq("id", r.id), "Prostorija preimenovana.")} />
                <div className="flex gap-1 items-center">
                  <span className="text-sm text-mute w-16 text-right">{n.length}{" "}{tr("posuda")}</span>
                  <button onClick={() => move(i, -1)} disabled={i === 0} aria-label={tr("Gore")} className="w-10 h-10 rounded-lg bg-stone-100 disabled:opacity-30">↑</button>
                  <button onClick={() => move(i, 1)} disabled={i === pros.length - 1} aria-label={tr("Dolje")} className="w-10 h-10 rounded-lg bg-stone-100 disabled:opacity-30">↓</button>
                  {!n.length && <button onClick={() => run(sb.from("podrum_prostorije").update({ aktivna: false }).eq("id", r.id), "Prostorija maknuta.")} aria-label={tr("Makni")} className="w-10 h-10 rounded-lg bg-stone-100">×</button>}
                </div>
              </li>
            );
          })}
        </ul>
        <div className="grid grid-cols-[1fr_auto] gap-2 mb-3"><Input value={novaP} onChange={(e) => setNovaP(e.target.value)} placeholder={tr("Nova prostorija, npr. Stari podrum")} aria-label={tr("Nova prostorija")} />
          <Btn kind="ghost" onClick={() => { if (novaP.trim()) { run(sb.from("podrum_prostorije").insert({ vinarija_id: data.vinarija.id, naziv: novaP.trim(), redoslijed: Math.max(0, ...data.prostorije.map((r) => r.redoslijed)) + 1 }), "Prostorija dodana."); setNovaP(""); } }}>{tr("Dodaj")}</Btn></div>
        <div className="grid sm:grid-cols-2 gap-2">
          <Btn onClick={() => open({ kind: "nova-posuda" })}>{tr("+ Dodaj tank ili bačvu")}</Btn>
          <Btn kind="ghost" onClick={onSlozi}>{tr("Vodič: složi podrum")}</Btn>
          <Btn kind="ghost" onClick={() => open({ kind: "uvoz" })}>{tr("Uvoz iz Excela")}</Btn>
        </div>
        <p className="text-sm text-mute mt-2">{tr("Postojeću posudu uređuješ tako da je otvoriš na planu podruma pa odabereš „Uredi posudu”.")}</p>
      </Box>

      <Box title={tr("Table (vinogradi)")} help={tr("Za berbu: svaka tabla sa sortom, površinom i brojem loza.")}>
        <ul className="divide-y divide-line mb-3 max-h-80 overflow-y-auto">
          {data.parcele.filter((p) => p.aktivna).map((p) => (
            <li key={p.id} className="py-2 flex gap-2 items-center"><b className="w-14">{p.oznaka}</b><span className="flex-1">{p.sorta || "–"}</span><span className="text-sm text-mute tabular">{p.povrsina_ha != null ? `${num(p.povrsina_ha)} ha` : ""}{p.broj_loza ? ` · ${num(p.broj_loza, 0)} loza` : ""}</span>
              <button onClick={() => run(sb.from("podrum_parcele").update({ aktivna: false }).eq("id", p.id), `Tabla ${p.oznaka} maknuta.`)} className="underline text-mute text-sm">{tr("Makni")}</button></li>
          ))}
        </ul>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <Input value={tabla.oznaka} onChange={(e) => setTabla({ ...tabla, oznaka: e.target.value })} placeholder={tr("Oznaka")} aria-label={tr("Oznaka table")} />
          <Input value={tabla.sorta} onChange={(e) => setTabla({ ...tabla, sorta: e.target.value })} placeholder={tr("Sorta")} aria-label={tr("Sorta")} />
          <Input value={tabla.ha} inputMode="decimal" onChange={(e) => setTabla({ ...tabla, ha: e.target.value })} placeholder={tr("ha")} aria-label={tr("Površina u ha")} />
          <Input value={tabla.loze} inputMode="numeric" onChange={(e) => setTabla({ ...tabla, loze: e.target.value })} placeholder={tr("Broj loza")} aria-label={tr("Broj loza")} />
        </div>
        <Btn kind="ghost" className="w-full mt-2" onClick={() => { if (tabla.oznaka.trim()) { run(sb.from("podrum_parcele").insert({ vinarija_id: data.vinarija.id, oznaka: tabla.oznaka.trim(), sorta: tabla.sorta.trim() || null, povrsina_ha: parseNum(tabla.ha), broj_loza: parseNum(tabla.loze) }), "Tabla dodana."); setTabla({ oznaka: "", sorta: "", ha: "", loze: "" }); } }}>{tr("Dodaj tablu")}</Btn>
      </Box>

      <Box title={tr("Enološka sredstva")} help={tr("Popis koji se nudi kod „Dodaj sredstvo”.")}>
        <div className="flex flex-wrap gap-2 mb-3">
          {data.sredstva.filter((s) => s.aktivno).map((s) => (
            <span key={s.id} className="inline-flex items-center gap-1 rounded-full bg-stone-100 pl-3 pr-1 h-10">{s.naziv}
              <button aria-label={`Makni ${s.naziv}`} onClick={() => run(sb.from("podrum_sredstva").update({ aktivno: false }).eq("id", s.id), `${s.naziv} maknuto s popisa.`)} className="w-8 h-8 rounded-full hover:bg-stone-200">×</button></span>
          ))}
        </div>
        <div className="grid grid-cols-[1fr_auto] gap-2"><Input value={novoS} onChange={(e) => setNovoS(e.target.value)} placeholder={tr("Novo sredstvo")} aria-label={tr("Novo sredstvo")} />
          <Btn kind="ghost" onClick={() => { if (novoS.trim()) { run(sb.from("podrum_sredstva").insert({ vinarija_id: data.vinarija.id, naziv: novoS.trim() }), "Sredstvo dodano."); setNovoS(""); } }}>{tr("Dodaj")}</Btn></div>
      </Box>

      <Box title={tr("Vinarija")}>
        <Field label={tr("Naziv vinarije")} htmlFor="nv"><div className="grid grid-cols-[1fr_auto] gap-2"><Input id="nv" value={naziv} onChange={(e) => setNaziv(e.target.value)} />
          <Btn kind="ghost" onClick={() => naziv.trim() && run(sb.from("podrum_vinarije").update({ naziv: naziv.trim() }).eq("id", data.vinarija.id), "Naziv spremljen.")}>{tr("Spremi")}</Btn></div></Field>
        {vinarije.length > 1 && (
          <Field label={tr("Prebaci na drugu vinariju")} htmlFor="sw">
            <Select id="sw" value={data.vinarija.id} onChange={(e) => onSwitch(e.target.value)}>{vinarije.map((v) => <option key={v.id} value={v.id}>{v.naziv}</option>)}</Select>
          </Field>
        )}
        <div className="grid sm:grid-cols-2 gap-2">
          <Btn kind="ghost" onClick={onNew}>{tr("Pridruži se ili otvori drugu vinariju")}</Btn>
          <Btn kind="danger" onClick={() => sb.auth.signOut()}>{tr("Odjava")}</Btn>
        </div>
      </Box>
      <Notice>{tr("Treba ti pomoć ili nova mogućnost? Javi se MangAI-ju.")}</Notice>
    </div>
  );
}

function DemoLink() {
  const { data, reload, setToast } = useStore();
  const [copied, setCopied] = useState(false);
  const url = (typeof window !== "undefined" ? window.location.origin : "https://podrum.mangai.hr") + "/?demo=" + (data.vinarija.demo_token || "");
  const copy = async () => { try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2500); } catch {} };
  const novi = async () => {
    const r = await sb.rpc("podrum_demo_novi_link", { p_vinarija: data.vinarija.id });
    if (r.error) return setToast({ text: r.error.message, error: true });
    await reload(); setToast({ text: tr("Napravljen je novi link. Stari više ne otvara demo.") });
  };
  return (
    <Box title={tr("Link za demo")} help={tr("Pošalji ovaj link ljudima kojima želiš pokazati aplikaciju. Prijave se e-mailom i dobiju vlastitu kopiju ovog podruma. Ovaj predložak i tuđe kopije nitko ne vidi.")}>
      <div className="rounded-xl bg-panel p-3 mb-3 text-[15px] break-all font-mono">{url}</div>
      <div className="grid sm:grid-cols-2 gap-2">
        <Btn onClick={copy}>{copied ? tr("Kopirano") : tr("Kopiraj link")}</Btn>
        <Btn kind="ghost" onClick={novi}>Napravi novi link (stari prestaje vrijediti)</Btn>
      </div>
    </Box>
  );
}


function SenzoriBox() {
  const { data, reload, setToast } = useStore();
  const [vidi, setVidi] = useState(false);
  const t = data.vinarija.uredaj_token || "";
  const url = "https://vobddhxkfzytnpfqcwns.supabase.co/rest/v1/rpc/podrum_uredaj_mjerenje";
  const primjer = [`curl -X POST ${url} \\`, `  -H "apikey: sb_publishable_OrIIQAJaPzwragTVc_HOhw_zENTFSjD" \\`, `  -H "Content-Type: application/json" \\`, `  -d '{"p_token":"${vidi ? t : "KLJUČ"}","p_posuda":"B4","p_vrijednost":16.5}'`].join("\n");
  const novi = async () => {
    const { error } = await sb.rpc("podrum_uredaj_novi_token", { p_vinarija: data.vinarija.id });
    if (error) return setToast({ text: tr("Ne mogu napraviti novi ključ."), error: true });
    await reload(); setToast({ text: tr("Novi ključ je spreman. Stari više ne radi.") });
  };
  const zadnje = data.mjerenja.find((m) => m.izvor === "uredaj");
  return (
    <Box title={tr("Senzori temperature")} help={tr("Ako tankovi imaju regulator ili senzor s internetom, temperatura može stizati sama. Ovo pošalji osobi koja postavlja senzore.")}>
      <div className="rounded-xl bg-panel p-3 mb-3 text-[14px]">
        <div className="font-semibold mb-1">{tr("Ključ za uređaje")}</div>
        <div className="font-mono break-all mb-2">{vidi ? t : "•".repeat(Math.min(32, t.length))}</div>
        <div className="flex flex-wrap gap-2">
          <Btn kind="ghost" className="!min-h-10 !px-3 !text-[14px]" onClick={() => setVidi(!vidi)}>{vidi ? tr("Sakrij") : tr("Prikaži")}</Btn>
          <Btn kind="ghost" className="!min-h-10 !px-3 !text-[14px]" onClick={() => { navigator.clipboard?.writeText(t); setToast({ text: tr("Ključ kopiran.") }); }}>{tr("Kopiraj")}</Btn>
          <Btn kind="ghost" className="!min-h-10 !px-3 !text-[14px]" onClick={novi}>{tr("Novi ključ")}</Btn>
        </div>
      </div>
      <details className="text-[14px]">
        <summary className="cursor-pointer font-semibold text-wine min-h-10">{tr("Upute za tehničara")}</summary>
        <p className="mt-2 mb-2">Uređaj (ili mala kutija uz regulatore) šalje svaku minutu ili svakih 5 minuta jedan zahtjev po tanku. <b>{tr("p_posuda")}</b>{" "}{tr("je oznaka posude kako piše u aplikaciji,")}{" "}<b>{tr("p_vrijednost")}</b>{" "}{tr("temperatura u °C. Može i")}{" "}<b>{tr("p_vrsta")}</b>{tr(": temp, babo ili gustoca.")}</p>
        <pre className="bg-ink text-white rounded-xl p-3 overflow-x-auto text-[12px] leading-relaxed whitespace-pre">{primjer}</pre>
        <p className="mt-2 text-mute">{tr("Odgovor")}{" "}<b>{tr("true")}</b> znači da je upisano. Za regulatore s RS485/Modbus izlazom treba mala kutija (npr. Raspberry Pi ili industrijski Modbus pretvarač) koja čita regulatore i šalje ovaj zahtjev.</p>
      </details>
      <p className="text-[13px] text-mute mt-2">{zadnje ? `Zadnje mjerenje sa senzora: ${new Date(zadnje.kada).toLocaleString("hr-HR")}` : tr("Još nije stiglo nijedno mjerenje sa senzora.")}</p>
    </Box>
  );
}

function QrSveBox() {
  const { data } = useStore();
  const [samoTankovi, setSamoTankovi] = useState(true);
  const posude = data.posude.filter((p) => p.aktivna && (!samoTankovi || p.vrsta === "tank")).sort((a, b) => a.redoslijed - b.redoslijed || a.oznaka.localeCompare(b.oznaka, "hr", { numeric: true }));
  const ispis = async () => {
    const w = window.open("", "_blank"); if (!w) return;
    const kartice = await Promise.all(posude.map(async (p) => `<div class="n"><img src="${await QRCode.toDataURL(`${location.origin}/#p=${p.id}`, { margin: 1, width: 400 })}"><div class="o">${p.oznaka}</div><div class="l">${p.litraza ? p.litraza + " L" : ""}</div></div>`));
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>QR naljepnice</title><style>body{font-family:Arial,sans-serif;margin:10mm}.g{display:grid;grid-template-columns:repeat(3,1fr);gap:4mm}.n{border:1px dashed #aaa;padding:3mm;text-align:center;break-inside:avoid}.n img{width:42mm;height:42mm}.o{font-size:24px;font-weight:700}.l{font-size:12px;color:#555}@media print{button{display:none}}</style></head><body><button onclick="print()" style="margin-bottom:8px;padding:8px 14px">Ispiši</button><div class="g">${kartice.join("")}</div></body></html>`);
    w.document.close();
  };
  return (
    <Box title={tr("QR naljepnice za posude")} help={tr("Zalijepi na tankove i bačve. Kad podrumar skenira naljepnicu mobitelom, otvori mu se kartica te posude.")}>
      <label className="flex items-center gap-3 mb-3 min-h-11"><input type="checkbox" checked={samoTankovi} onChange={(e) => setSamoTankovi(e.target.checked)} className="w-5 h-5 accent-[#7d1631]" /> Samo tankovi (bez bačava)</label>
      <Btn className="w-full" onClick={ispis}>{tr("Ispiši")}{" "}{posude.length}{" "}{tr("naljepnica")}</Btn>
    </Box>
  );
}

function AdminLink() {
  const [ok, setOk] = useState(false);
  useEffect(() => { sb.rpc("podrum_je_admin").then(({ data }) => setOk(data === true)); }, []);
  if (!ok) return null;
  return <a href="/admin" className="block rounded-2xl border border-line p-4 mb-4 hover:bg-stone-50"><b className="text-lg">{tr("Administracija")}</b><span className="block text-mute">{tr("Sve vinarije, korisnici, pretplate i uplate. Vidiš samo ti.")}</span></a>;
}

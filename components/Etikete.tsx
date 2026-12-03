"use client";
import { tr } from "@/lib/i18n";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { useStore } from "@/lib/store";
import { num, parseNum, vinoIme } from "@/lib/format";
import { zadnjaAnaliza } from "@/lib/analize";
import { etiketaUrl, nutritivno, PREDLOZAK_SASTOJAKA } from "@/lib/etiketa";
import { Btn, Field, Input, Notice, NumInput, Select, Sheet, Textarea } from "./ui";
import Icon from "./Icon";

export function QrSlika({ tekst, size = 120, className = "" }: { tekst: string; size?: number; className?: string }) {
  const [src, setSrc] = useState<string>("");
  useEffect(() => { QRCode.toDataURL(tekst, { margin: 1, width: size * 2, errorCorrectionLevel: "M" }).then(setSrc).catch(() => setSrc("")); }, [tekst, size]);
  return src ? <img src={src} width={size} height={size} alt={`QR kod: ${tekst}`} className={className} /> : <div style={{ width: size, height: size }} className="bg-stone-100 rounded" />;
}

export default function Etikete() {
  const { data, open } = useStore();
  const list = data.etikete.filter((e) => e.aktivna);
  return (
    <div>
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <p className="text-mute flex-1 min-w-[260px]">{tr("Od prosinca 2023. sastojci i nutritivne vrijednosti vina moraju biti dostupni kupcu, a smiju biti online, preko QR koda na etiketi. Ovdje napraviš tu stranicu i QR kod za tiskaru.")}</p>
        <Btn onClick={() => open({ kind: "etiketa" })}><Icon n="plus" size={18} />{tr("Nova e-etiketa")}</Btn>
      </div>
      <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
        {list.map((e) => (
          <button key={e.id} onClick={() => open({ kind: "etiketa", id: e.id })} className="text-left rounded-2xl border border-line bg-white p-4 flex gap-3 hover:border-stone-300 hover:shadow-sm">
            <QrSlika tekst={etiketaUrl(e.kod)} size={84} className="rounded-lg border border-line shrink-0" />
            <span className="min-w-0">
              <b className="block text-[16px]">{e.naziv}</b>
              <span className="block text-[13.5px] text-mute">{[e.kategorija, e.alkohol != null ? `${num(Number(e.alkohol), 1)} % vol` : null, e.volumen ? `${num(Number(e.volumen), 3)} L` : null].filter(Boolean).join(" · ")}</span>
              <span className={`inline-block mt-2 rounded-md px-1.5 py-0.5 text-[12px] font-semibold ${e.objavljeno ? "bg-emerald-100 text-emerald-900" : "bg-stone-100 text-mute"}`}>{e.objavljeno ? "objavljeno" : "skriveno"}</span>
            </span>
          </button>
        ))}
      </div>
      {!list.length && <div className="rounded-2xl border border-dashed border-stone-300 p-8 text-center text-mute">{tr("Još nema e-etiketa. Napravi prvu za vino koje puniš.")}</div>}
    </div>
  );
}

export function EtiketaSheet({ id, vino }: { id?: string; vino?: string }) {
  const { data, save, close, setToast, open } = useStore();
  const e = id ? data.etikete.find((x) => x.id === id) : undefined;
  const vina = data.vina.filter((v) => v.aktivno !== false).sort((a, b) => vinoIme(a).localeCompare(vinoIme(b), "hr"));
  const izVina = (vid: string) => {
    const v = data.vina.find((x) => x.id === vid);
    const a = v ? zadnjaAnaliza(data.analize, data.operacije, v.id) : undefined;
    return {
      vino: vid, naziv: v ? vinoIme(v) : "", alkohol: a?.alkohol != null ? String(a.alkohol).replace(".", ",") : "", secer: a?.ostatak_secera != null ? String(a.ostatak_secera).replace(".", ",") : "",
      kategorija: v?.vrsta === "baza za pjenušac" ? tr("Pjenušavo vino") : v?.vrsta === "prošek" ? tr("Desertno vino") : tr("Vino"),
    };
  };
  const [f, setF] = useState(() => e ? {
    vino: e.vino_id || "", naziv: e.naziv, alkohol: e.alkohol != null ? String(e.alkohol).replace(".", ",") : "", secer: e.ostatak_secera != null ? String(e.ostatak_secera).replace(".", ",") : "",
    kategorija: e.kategorija || tr("Vino"), volumen: String(e.volumen || 0.75), sastojci: e.sastojci || "", alergeni: e.alergeni || "", proizvodjac: e.proizvodjac || "", podrijetlo: e.podrijetlo || "", objavljeno: e.objavljeno,
  } : { ...izVina(vino || ""), volumen: "0.75", sastojci: PREDLOZAK_SASTOJAKA, alergeni: "sulfiti", proizvodjac: data.vinarija.naziv, podrijetlo: tr("Hrvatska"), objavljeno: true });
  const [err, setErr] = useState<string | null>(null);
  const n = nutritivno(parseNum(f.alkohol), parseNum(f.secer));
  const url = e ? etiketaUrl(e.kod) : "";
  const sredstva = f.vino ? [...new Set(data.dodaci.filter((d) => data.operacije.find((o) => o.id === d.operacija_id && o.vino_id === f.vino && !o.ponistena_s)).map((d) => d.sredstvo))] : [];

  const spremi = async () => {
    if (!f.naziv.trim()) return setErr("Upiši naziv vina kako piše na etiketi.");
    if (!((parseNum(f.alkohol) ?? 0) > 0)) return setErr("Upiši alkohol (% vol). Bez njega se ne može izračunati energetska vrijednost.");
    const row = {
      vino_id: f.vino || null, naziv: f.naziv.trim(), alkohol: parseNum(f.alkohol), ostatak_secera: parseNum(f.secer), kategorija: f.kategorija, volumen: parseNum(f.volumen),
      sastojci: f.sastojci.trim() || null, alergeni: f.alergeni.trim() || null, proizvodjac: f.proizvodjac.trim() || null, podrijetlo: f.podrijetlo.trim() || null, objavljeno: f.objavljeno,
    };
    const r = await save("podrum_etikete", row, e?.id, e ? tr("E-etiketa spremljena.") : tr("E-etiketa je napravljena. Ispod je QR kod za tiskaru."));
    if (r && !e) open({ kind: "etiketa", id: r.id });
  };
  const preuzmi = async (fmt: "png" | "svg") => {
    const a = document.createElement("a");
    if (fmt === "png") a.href = await QRCode.toDataURL(url, { margin: 2, width: 1200, errorCorrectionLevel: "M" });
    else a.href = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(await QRCode.toString(url, { type: "svg", margin: 2, errorCorrectionLevel: "M" }));
    a.download = `e-etiketa-${f.naziv.replace(/\s+/g, "-")}.${fmt}`; a.click();
  };

  return (
    <Sheet open onClose={close} title={e ? e.naziv : tr("Nova e-etiketa")}>
      {e && (
        <div className="rounded-2xl bg-panel p-4 mb-4 flex gap-4 items-center">
          <QrSlika tekst={url} size={120} className="rounded-lg bg-white p-1" />
          <div className="min-w-0 flex-1">
            <div className="font-semibold mb-1">{tr("QR kod za etiketu")}</div>
            <a href={url} target="_blank" rel="noreferrer" className="text-wine underline underline-offset-2 text-[14px] break-all">{url.replace(/^https?:\/\//, "")}</a>
            <div className="flex flex-wrap gap-2 mt-2">
              <Btn kind="ghost" className="!min-h-10 !px-3 !text-[14px]" onClick={() => preuzmi("svg")}><Icon n="izvoz" size={16} />SVG (tiskara)</Btn>
              <Btn kind="ghost" className="!min-h-10 !px-3 !text-[14px]" onClick={() => preuzmi("png")}>{tr("PNG")}</Btn>
              <Btn kind="ghost" className="!min-h-10 !px-3 !text-[14px]" onClick={() => { navigator.clipboard?.writeText(url); setToast({ text: tr("Poveznica kopirana.") }); }}>{tr("Kopiraj link")}</Btn>
            </div>
            <p className="text-[12px] text-mute mt-2">Uz QR kod na etiketi treba pisati riječ „Sastojci” (ili „Ingredients”).</p>
          </div>
        </div>
      )}
      <Field label={tr("Vino iz podruma (nije obavezno)")} htmlFor="ev" help={tr("Popuni alkohol i šećer iz zadnje analize.")}>
        <Select id="ev" value={f.vino} onChange={(x) => setF({ ...f, ...izVina(x.target.value) })}>
          <option value="">—</option>
          {vina.map((v) => <option key={v.id} value={v.id}>{vinoIme(v)}</option>)}
        </Select>
      </Field>
      <Field label={tr("Naziv na etiketi")} htmlFor="en"><Input id="en" value={f.naziv} onChange={(x) => setF({ ...f, naziv: x.target.value })} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label={tr("Kategorija")} htmlFor="ek">
          <Select id="ek" value={f.kategorija} onChange={(x) => setF({ ...f, kategorija: x.target.value })}>
            {["Vino", "Kvalitetno vino s ZOI", "Vrhunsko vino s ZOI", "Pjenušavo vino", "Desertno vino", "Likersko vino"].map((k) => <option key={k}>{k}</option>)}
          </Select>
        </Field>
        <Field label={tr("Volumen")} htmlFor="evo">
          <Select id="evo" value={f.volumen} onChange={(x) => setF({ ...f, volumen: x.target.value })}>
            {["0.187", "0.375", "0.5", "0.75", "1", "1.5", "3"].map((v) => <option key={v} value={v}>{num(Number(v), 3)} L</option>)}
          </Select>
        </Field>
        <Field label={tr("Alkohol")} htmlFor="ea"><NumInput id="ea" value={f.alkohol} onChange={(v) => setF({ ...f, alkohol: v })} unit="% vol" /></Field>
        <Field label={tr("Ostatak šećera")} htmlFor="es"><NumInput id="es" value={f.secer} onChange={(v) => setF({ ...f, secer: v })} unit="g/L" /></Field>
      </div>
      <Field label={tr("Sastojci")} htmlFor="esa" help={sredstva.length ? `Ovom vinu je dodano: ${sredstva.join(", ")}. Pomoćna sredstva (kvasci, bistrila, enzimi) se uglavnom ne navode, a konzervansi i regulatori kiselosti da.` : tr("Konzervansi i regulatori kiselosti se navode, pomoćna sredstva (kvasci, bistrila) uglavnom ne.")}>
        <Textarea id="esa" value={f.sastojci} onChange={(x) => setF({ ...f, sastojci: x.target.value })} />
      </Field>
      <Field label={tr("Alergeni (istaknuto)")} htmlFor="eal"><Input id="eal" value={f.alergeni} onChange={(x) => setF({ ...f, alergeni: x.target.value })} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label={tr("Proizvođač")} htmlFor="ep"><Input id="ep" value={f.proizvodjac} onChange={(x) => setF({ ...f, proizvodjac: x.target.value })} /></Field>
        <Field label={tr("Podrijetlo")} htmlFor="epo"><Input id="epo" value={f.podrijetlo} onChange={(x) => setF({ ...f, podrijetlo: x.target.value })} /></Field>
      </div>
      <div className="rounded-xl bg-panel p-3 mb-4 text-[14px]">
        <b>{tr("Na 100 mL:")}</b>{" "}{tr("energija")}{" "}{n.kj} kJ / {n.kcal} kcal · ugljikohidrati {num(n.ugljikohidrati, 1)} g, od toga šećeri {num(n.secera, 1)} g. Masti, proteini i sol: zanemarive količine.
        <div className="text-[12px] text-mute mt-1">{tr("Izračunato iz alkohola i ostatka šećera. Provjeri s nalazom laboratorija.")}</div>
      </div>
      <label className="flex items-center gap-3 mb-4 min-h-11"><input type="checkbox" checked={f.objavljeno} onChange={(x) => setF({ ...f, objavljeno: x.target.checked })} className="w-5 h-5 accent-[#7d1631]" /> Objavljeno (stranica je dostupna preko QR koda)</label>
      {err && <Notice tone="error">{err}</Notice>}
      <Btn className="w-full mb-2" onClick={spremi}>{e ? tr("Spremi promjene") : tr("Napravi e-etiketu")}</Btn>
      {e && <Btn kind="ghost" className="w-full" onClick={async () => { await save("podrum_etikete", { aktivna: false, objavljeno: false }, e.id, "E-etiketa je uklonjena."); close(); }}>{tr("Ukloni e-etiketu")}</Btn>}
    </Sheet>
  );
}

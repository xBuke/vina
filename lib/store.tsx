"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { sb } from "./supabase";
import type { Data, OpInput, Posuda, Vino } from "./types";
import { postaviValutu } from "./format";
import { znakValute } from "./trzista";
import { trzisteVinarije } from "./vinarija-trziste";
import { tr } from "./i18n";
import { jeMrezna, noviId, posaljiRed, primijeni, spremiRed, spremiSnimku, stanjePrije, ucitajRed, type Cek } from "./offline";

type Toast = { text: string; opId?: string; error?: boolean } | null;

type Ctx = {
  data: Data;
  userId: string;
  reload: () => Promise<void>;
  op: (o: OpInput) => Promise<string | null>;
  undo: (opId: string) => Promise<boolean>;
  toast: Toast;
  setToast: (t: Toast) => void;
  vino: (id: string | null | undefined) => Vino | undefined;
  posuda: (id: string | null | undefined) => Posuda | undefined;
  open: (o: Panel) => void;
  save: (table: string, row: Record<string, any>, id?: string, msg?: string) => Promise<any | null>;
  panel: Panel;
  close: () => void;
  /** veza i unosi koji čekaju slanje (rad bez interneta) */
  veza: { bezVeze: boolean; ceka: number; neuspjeli: Cek[]; salje: boolean; posalji: () => void; odbaci: (id: string) => void };
};
export type Panel =
  | null
  | { kind: "posuda"; id: string; action?: string }
  | { kind: "vino"; id: string }
  | { kind: "grupa"; vino: string }
  | { kind: "nova-posuda" }
  | { kind: "berba"; id?: string }
  | { kind: "unos" }
  | { kind: "prodaja-boca"; vino: string; format?: number }
  | { kind: "arhiva"; id: string }
  | { kind: "arhiva-nova"; vino?: string; format?: number }
  | { kind: "parcela"; id: string }
  | { kind: "zastita"; id?: string; parcela?: string }
  | { kind: "zadatak"; id?: string; posuda?: string; parcela?: string; vino?: string; rok?: string }
  | { kind: "dobavljac"; id?: string }
  | { kind: "mjerenje"; posuda: string }
  | { kind: "etiketa"; id?: string; vino?: string }
  | { kind: "analiza-grozdja"; parcela?: string }
  | { kind: "masovno-sredstvo" }
  | { kind: "boce-unos" }
  | { kind: "izjava-berba"; godina: string }
  | { kind: "serija"; id: string }
  | { kind: "materijal"; id?: string }
  | { kind: "nabava"; materijal?: string }
  | { kind: "trosak"; id?: string; vino?: string; godiste?: number; grozdje?: { kg: number; cijena: number | null; opis: string; vlastito?: boolean } }
  | { kind: "trosak-vino"; id: string }
  | { kind: "uvoz" }
  | { kind: "uvoz-analiza" };

const C = createContext<Ctx | null>(null);
export const useStore = () => {
  const c = useContext(C);
  if (!c) throw new Error("no store");
  return c;
};

async function all<T>(q: any): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await q().range(from, from + 999);
    if (error) throw error;
    out.push(...(data as T[]));
    if (!data || data.length < 1000) break;
  }
  return out;
}

/** Tablica koja je dodana kasnije: ako je baza još nema, aplikacija radi dalje s praznim popisom. */
const NEMA = new Set<string>();
async function akoPostoji<T>(ime: string, q: any): Promise<T[]> {
  try { const r = await all<T>(q); NEMA.delete(ime); return r; } catch { NEMA.add(ime); return []; }
}
/** Postoji li u bazi dio dodan kasnije (npr. "troskovi"). Dok ga nema, njegov se ekran ne nudi. */
export const imaDio = (ime: string) => !NEMA.has(ime);

export async function loadData(vid: string): Promise<Data> {
  const t = (name: string, order = "id", asc = true) => () => sb.from(name).select("*").eq("vinarija_id", vid).order(order, { ascending: asc });
  // prvo jedan kratki upit bez ponavljanja: ako nema veze, to se zna odmah, a ne nakon više pokušaja za svaku tablicu
  const v = await sb.from("podrum_vinarije").select("id,naziv,kod,je_demo,kopija_od,demo_token,uredaj_token,podaci,obrasci,pretplata,pretplata_do,plan").eq("id", vid).single().retry(false);
  if (v.error) throw v.error;
  const [clanovi, prostorije, vina, posude, operacije, stavke, analize, dodaci, sredstva, kupci, boce, prodaje, parcele, berba, promjene, arhiva, arhivaKretanja, dobavljaci, isplate, zastita, zadaci, mjerenja, etikete, serije, materijal, materijalKretanja, troskovi] =
    await Promise.all([
      all(t("podrum_clanovi", "created_at")),
      all(t("podrum_prostorije", "redoslijed")),
      all(t("podrum_vina", "naziv")),
      all(t("podrum_posude", "redoslijed")),
      all(t("podrum_operacije", "kada", false)),
      all(t("podrum_stavke")),
      all(t("podrum_analize", "datum", false)),
      all(t("podrum_dodaci")),
      all(t("podrum_sredstva", "naziv")),
      all(t("podrum_kupci", "naziv")),
      all(t("podrum_boce")),
      all(t("podrum_prodaje", "datum", false)),
      all(t("podrum_parcele", "oznaka")),
      all(t("podrum_berba", "datum", false)),
      sb.from("podrum_promjene").select("*").eq("vinarija_id", vid).order("kada", { ascending: false }).limit(500),
      all(t("podrum_arhiva", "naziv")),
      all(t("podrum_arhiva_kretanja")),
      all(t("podrum_dobavljaci", "naziv")),
      all(t("podrum_isplate", "datum", false)),
      all(t("podrum_zastita", "datum", false)),
      all(t("podrum_zadaci", "created_at", false)),
      sb.from("podrum_mjerenja").select("id,posuda_id,kada,vrsta,vrijednost,izvor,ime").eq("vinarija_id", vid).gte("kada", new Date(Date.now() - 120 * 864e5).toISOString()).order("kada", { ascending: false }).limit(8000),
      all(t("podrum_etikete", "created_at", false)),
      all(t("podrum_serije", "created_at", false)),
      all(t("podrum_materijal", "naziv")),
      all(t("podrum_materijal_kretanja", "datum", false)),
      akoPostoji("troskovi", t("podrum_troskovi", "datum", false)),
    ]);
  return {
    vinarija: v.data as any, clanovi, prostorije, vina, posude, operacije, stavke, analize, dodaci, sredstva, kupci, boce, prodaje, parcele, berba,
    promjene: (promjene as any).data || [],
    arhiva, arhivaKretanja, dobavljaci, isplate, zastita, zadaci,
    mjerenja: ((mjerenja as any).data || []).map((m: any) => ({ ...m, vrijednost: Number(m.vrijednost) })),
    etikete, serije, materijal,
    materijalKretanja: (materijalKretanja as any[]).map((k) => ({ ...k, kolicina: Number(k.kolicina) })),
    troskovi: (troskovi as any[]).map((k) => ({ ...k, iznos: Number(k.iznos), kolicina: k.kolicina == null ? null : Number(k.kolicina), cijena: k.cijena == null ? null : Number(k.cijena) })),
  } as Data;
}

export function Store({ vid, userId, initial, bezVeze: pocetnoBezVeze, children }: { vid: string; userId: string; initial: Data; bezVeze?: boolean; children: React.ReactNode }) {
  // base = zadnje stanje s poslužitelja; data = base + unosi koji još čekaju slanje
  const [base, setBase] = useState<Data>(initial);
  const [red, setRedS] = useState<Cek[]>(() => ucitajRed(vid));
  const [bezVeze, setBezVeze] = useState(!!pocetnoBezVeze);
  const [salje, setSalje] = useState(false);
  const redRef = useRef(red), radi = useRef(false);
  const setRed = useCallback((r: Cek[]) => { redRef.current = r; setRedS(r); spremiRed(vid, r); }, [vid]);
  const ime = base.clanovi.find((c) => c.user_id === userId)?.ime || "";
  const data = useMemo(() => primijeni(base, red.filter((c) => !c.greska), userId, ime), [base, red, userId, ime]);
  postaviValutu(znakValute(trzisteVinarije(data.vinarija).valuta));
  const [toast, setToast] = useState<Toast>(null);
  const [panel, setPanel] = useState<Panel>(null);

  const primi = useCallback((d: Data) => { setBase(d); setBezVeze(false); spremiSnimku({ vid, userId, data: d, kada: new Date().toISOString() }); }, [vid, userId]);
  useEffect(() => { if (!pocetnoBezVeze) spremiSnimku({ vid, userId, data: initial, kada: new Date().toISOString() }); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  /** Jedan unos na poslužitelj. Vraća [id, greška]. Starija funkcija u bazi ne poznaje p_id, pa se tada šalje bez njega. */
  const rpcOp = useCallback(async (o: OpInput, id: string): Promise<[string | null, string | null]> => {
    const arg = {
      p_vinarija: vid, p_vrsta: o.vrsta, p_opis: o.opis, p_datum: o.datum || null, p_vino: o.vino || null, p_stavke: o.stavke || [], p_dodaci: o.dodaci || [],
      p_analiza: o.analiza || null, p_boce: o.boce || [], p_prodaja: o.prodaja || null, p_arhiva: o.arhiva || [], p_materijal: o.materijal || [],
    };
    try {
      let r = await sb.rpc("podrum_operacija", { ...arg, p_id: id });
      if (r.error && (r.error.code === "PGRST202" || /p_id|could not find the function/i.test(r.error.message))) r = await sb.rpc("podrum_operacija", arg);
      return r.error ? [null, r.error.message] : [r.data as string, null];
    } catch (e: any) { return [null, String(e?.message || e || "fetch")]; }
  }, [vid]);

  const posaljiSve = useCallback(async () => {
    if (radi.current || !redRef.current.some((c) => !c.greska)) return;
    radi.current = true; setSalje(true);
    try {
      const r = await posaljiRed(redRef.current, () => loadData(vid), async (c) => { const g = (await rpcOp(c.o, c.id))[1]; return g == null ? null : jeMrezna(g) ? g : cleanErr(g); }, userId, ime, (x) => spremiRed(vid, x));
      const novih = r.red.filter((c) => c.greska).length - redRef.current.filter((c) => c.greska).length;
      setRed(r.red);
      if (r.stalo && !r.poslano) { setBezVeze(true); return; }
      try { primi(await loadData(vid)); } catch { setBezVeze(true); }
      if (novih > 0) setToast({ text: tr("Neki unosi nisu poslani jer se stanje u međuvremenu promijenilo. Pogledaj ih na vrhu ekrana."), error: true });
      else if (r.poslano) setToast({ text: tr("Poslano unosa s uređaja: {0}.", r.poslano) });
    } finally { radi.current = false; setSalje(false); }
  }, [vid, userId, ime, rpcOp, primi, setRed]);

  const reload = useCallback(async () => {
    if (redRef.current.some((c) => !c.greska)) return posaljiSve(); // prvo pošalji što čeka, pa onda osvježi
    try {
      primi(await loadData(vid));
    } catch {
      setBezVeze(true); // bez poruke: traka na vrhu već kaže da nema veze
    }
  }, [vid, primi, posaljiSve]);

  useEffect(() => {
    const f = () => document.visibilityState === "visible" && reload();
    const on = () => reload(), off = () => setBezVeze(true);
    document.addEventListener("visibilitychange", f);
    window.addEventListener("online", on); window.addEventListener("offline", off);
    const t = setInterval(reload, 60000);
    if (redRef.current.length || pocetnoBezVeze) reload();
    return () => {
      document.removeEventListener("visibilitychange", f);
      window.removeEventListener("online", on); window.removeEventListener("offline", off);
      clearInterval(t);
    };
  }, [reload]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Unos ostaje na uređaju i šalje se kad se veza vrati. */
  const uRed = useCallback((o: OpInput, id: string) => {
    setRed([...redRef.current, { id, kada: new Date().toISOString(), o, prije: stanjePrije(primijeni(base, redRef.current.filter((c) => !c.greska), userId, ime), o) }]);
    setBezVeze(true);
    setToast({ text: tr("Spremljeno na uređaju: {0}. Poslat će se kad se vrati veza.", o.opis), opId: id });
    return id;
  }, [base, userId, ime, setRed]);

  const op = useCallback(
    async (o: OpInput) => {
      const id = noviId();
      // dok nešto čeka u redu, novi unos ide iza njega, da redoslijed ostane isti
      if (redRef.current.some((c) => !c.greska) || (typeof navigator !== "undefined" && navigator.onLine === false)) {
        const r = uRed(o, id);
        if (typeof navigator === "undefined" || navigator.onLine !== false) posaljiSve();
        return r;
      }
      const [oid, greska] = await rpcOp(o, id);
      if (greska != null) {
        if (jeMrezna(greska)) return uRed(o, id);
        setToast({ text: cleanErr(greska), error: true });
        return null;
      }
      await reload();
      setToast({ text: tr("Spremljeno: ") + o.opis, opId: oid as string });
      return oid as string;
    },
    [reload, rpcOp, uRed, posaljiSve]
  );

  const odbaci = useCallback((id: string) => setRed(redRef.current.filter((c) => c.id !== id)), [setRed]);

  const undo = useCallback(
    async (opId: string) => {
      if (redRef.current.some((c) => c.id === opId)) {
        // još nije poslan: makni ga i sve unose nakon njega koji diraju iste posude, jer se oslanjaju na njegovo stanje
        const i = redRef.current.findIndex((c) => c.id === opId);
        const dirane = new Set(redRef.current[i].prije.map((p) => p.posuda));
        const ostaje = redRef.current.filter((c, j) => j < i || (j > i && !c.prije.some((p) => dirane.has(p.posuda))));
        const maknuto = redRef.current.length - ostaje.length;
        setRed(ostaje);
        setToast({ text: maknuto > 1 ? tr("Uklonjeno s uređaja: {0} unosa (kasniji su se oslanjali na ovaj).", maknuto) : tr("Unos je uklonjen s uređaja. Nije ni bio poslan.") });
        return true;
      }
      const { error } = await sb.rpc("podrum_ponisti", { p_operacija: opId });
      if (error) {
        setToast({ text: cleanErr(error.message), error: true });
        return false;
      }
      await reload();
      setToast({ text: tr("Poništeno. Stanje je vraćeno kako je bilo.") });
      return true;
    },
    [reload, setRed]
  );

  const maps = useMemo(() => {
    const v = new Map(data.vina.map((x) => [x.id, x]));
    const p = new Map(data.posude.map((x) => [x.id, x]));
    return { v, p };
  }, [data]);

  const save = useCallback(
    async (table: string, row: Record<string, any>, id?: string, msg?: string) => {
      const q = id ? sb.from(table).update(row).eq("id", id).select().single() : sb.from(table).insert({ vinarija_id: vid, ...row }).select().single();
      const { data: r, error } = await q;
      if (error) {
        setToast({ text: cleanErr(error.message), error: true });
        return null;
      }
      await reload();
      if (msg) setToast({ text: msg });
      return r;
    },
    [vid, reload]
  );

  const value: Ctx = {
    data, userId, reload, op, undo, toast, setToast, save,
    vino: (id) => (id ? maps.v.get(id) : undefined),
    posuda: (id) => (id ? maps.p.get(id) : undefined),
    panel, open: setPanel, close: () => setPanel(null),
    veza: { bezVeze, ceka: red.filter((c) => !c.greska).length, neuspjeli: red.filter((c) => c.greska), salje, posalji: posaljiSve, odbaci },
  };
  return <C.Provider value={value}>{children}</C.Provider>;
}

export function cleanErr(m: string) {
  if (/fetch|network|load failed/i.test(m)) return tr("Nema veze s internetom. Ovaj se unos ne može spremiti bez veze. Pokušaj ponovo kad se vrati.");
  return m.replace(/^.*?ERROR:\s*/, "");
}

// helpers on data
export function bocaZaliha(data: Data) {
  const m = new Map<string, number>();
  data.boce.forEach((b) => { if (b.faza !== "odlezavanje") m.set(b.vino_id, (m.get(b.vino_id) || 0) + b.kolicina); });
  return m;
}
/** Zaliha boca po vinu i formatu: ključ "vinoId|format". */
export function bocaZalihaFmt(data: Data) {
  const m = new Map<string, number>();
  data.boce.forEach((b) => { if (b.faza === "odlezavanje") return; const k = `${b.vino_id}|${Number(b.format || 0.75)}`; m.set(k, (m.get(k) || 0) + b.kolicina); });
  return m;
}
/** Serije boca: koliko ih je na odležavanju i u prodaji. */
export function serijeStanje(data: Data) {
  const m = new Map<string, { odl: number; prod: number }>();
  data.boce.forEach((b) => { if (!b.serija_id) return; const x = m.get(b.serija_id) || { odl: 0, prod: 0 }; if (b.faza === "odlezavanje") x.odl += b.kolicina; else x.prod += b.kolicina; m.set(b.serija_id, x); });
  return m;
}
export function bocaOdlezavanje(data: Data) {
  return data.boce.reduce((s, b) => s + (b.faza === "odlezavanje" ? b.kolicina : 0), 0);
}
/** Stanje ambalaže po materijalu. */
export function materijalStanje(data: Data) {
  const m = new Map<string, number>();
  data.materijalKretanja.forEach((k) => { if (!k.obrisano) m.set(k.materijal_id, (m.get(k.materijal_id) || 0) + Number(k.kolicina)); });
  return m;
}
export function arhivaStanje(data: Data) {
  const m = new Map<string, number>();
  data.arhivaKretanja.forEach((k) => m.set(k.arhiva_id, (m.get(k.arhiva_id) || 0) + k.kolicina));
  return m;
}
export function aktivneOp(data: Data) {
  return new Set(data.operacije.filter((o) => !o.ponistena_s && o.vrsta !== "ponistenje").map((o) => o.id));
}

/** Moje ime u ovoj vinariji. */
export function mojeIme(data: Data, userId: string) {
  return data.clanovi.find((c) => c.user_id === userId)?.ime || "";
}
/** Zadnje mjerenje po posudi i vrsti. */
export function zadnjeMjerenje(data: Data, posudaId: string, vrsta: "temp" | "babo" | "gustoca" = "temp") {
  return data.mjerenja.find((m) => m.posuda_id === posudaId && m.vrsta === vrsta);
}

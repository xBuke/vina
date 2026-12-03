"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { sb } from "./supabase";
import type { Data, OpInput, Posuda, Vino } from "./types";
import { postaviValutu } from "./format";
import { znakValute } from "./trzista";
import { trzisteVinarije } from "./vinarija-trziste";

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
  | { kind: "zadatak"; id?: string; posuda?: string; parcela?: string; vino?: string }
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
  | { kind: "trosak-vino"; id: string };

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
  const [v, clanovi, prostorije, vina, posude, operacije, stavke, analize, dodaci, sredstva, kupci, boce, prodaje, parcele, berba, promjene, arhiva, arhivaKretanja, dobavljaci, isplate, zastita, zadaci, mjerenja, etikete, serije, materijal, materijalKretanja, troskovi] =
    await Promise.all([
      sb.from("podrum_vinarije").select("id,naziv,kod,je_demo,kopija_od,demo_token,uredaj_token,podaci,obrasci,pretplata,pretplata_do,plan").eq("id", vid).single(),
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
  if (v.error) throw v.error;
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

export function Store({ vid, userId, initial, children }: { vid: string; userId: string; initial: Data; children: React.ReactNode }) {
  const [data, setData] = useState<Data>(initial);
  postaviValutu(znakValute(trzisteVinarije(data.vinarija).valuta));
  const [toast, setToast] = useState<Toast>(null);
  const [panel, setPanel] = useState<Panel>(null);

  const reload = useCallback(async () => {
    try {
      setData(await loadData(vid));
    } catch (e: any) {
      setToast({ text: "Ne mogu osvježiti podatke. Provjeri internet.", error: true });
    }
  }, [vid]);

  useEffect(() => {
    const f = () => document.visibilityState === "visible" && reload();
    document.addEventListener("visibilitychange", f);
    const t = setInterval(reload, 60000);
    return () => {
      document.removeEventListener("visibilitychange", f);
      clearInterval(t);
    };
  }, [reload]);

  const op = useCallback(
    async (o: OpInput) => {
      const { data: id, error } = await sb.rpc("podrum_operacija", {
        p_vinarija: vid,
        p_vrsta: o.vrsta,
        p_opis: o.opis,
        p_datum: o.datum || null,
        p_vino: o.vino || null,
        p_stavke: o.stavke || [],
        p_dodaci: o.dodaci || [],
        p_analiza: o.analiza || null,
        p_boce: o.boce || [],
        p_prodaja: o.prodaja || null,
        p_arhiva: o.arhiva || [],
        p_materijal: o.materijal || [],
      });
      if (error) {
        setToast({ text: cleanErr(error.message), error: true });
        return null;
      }
      await reload();
      setToast({ text: "Spremljeno: " + o.opis, opId: id as string });
      return id as string;
    },
    [vid, reload]
  );

  const undo = useCallback(
    async (opId: string) => {
      const { error } = await sb.rpc("podrum_ponisti", { p_operacija: opId });
      if (error) {
        setToast({ text: cleanErr(error.message), error: true });
        return false;
      }
      await reload();
      setToast({ text: "Poništeno. Stanje je vraćeno kako je bilo." });
      return true;
    },
    [reload]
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
  };
  return <C.Provider value={value}>{children}</C.Provider>;
}

export function cleanErr(m: string) {
  if (/fetch|network/i.test(m)) return "Nema veze s internetom. Pokušaj ponovo.";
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
